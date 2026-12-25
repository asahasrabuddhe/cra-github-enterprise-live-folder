import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {invoke} from "./host.mjs";
import {page, row, SERVER} from "./pages.mjs";

const DEFAULT = ["authored", "review", "teamReview"];
const ALL = [...DEFAULT, "assigned", "mentioned"];
const input = (filters = ["authored"], server = SERVER) => ({settings: {server}, filters, state: {}, groups: []});
const query = request => new URL(request.url).searchParams.get("q");
const refresh = (respond, filters, server) => invoke("refresh", input(filters, server), respond);
const always = response => () => response;

test("a pull request has its title, author, repository, address and date", async () => {
    const {result} = await refresh(always({body: page([row({number: 42})])}));
    assert.deepEqual(result, {items: [{
        id: SERVER + "/acme/rocket/pull/42", url: SERVER + "/acme/rocket/pull/42", title: "Add a launch button",
        subtitle: "mona", group: "acme/rocket", createdAt: Date.parse("2026-01-02T03:04:05Z") / 1000, details: {draft: false}
    }], actions: [], preservedGroups: []});
});

test("drafts are marked, and only drafts", async () => {
    const {result} = await refresh(always({body: page([row({number: 2, draft: true}), row({number: 1})])}));
    assert.deepEqual(Object.fromEntries(result.items.map(i => [i.url.split("/").pop(), i.details.draft])), {1: false, 2: true});
});

test("it asks for HTML, and each filter asks its own question", async () => {
    const {requests} = await refresh(always({body: page()}), ALL);
    assert.deepEqual(requests.map(query), ["author:@me", "user-review-requested:@me", "review-requested:@me", "assignee:@me", "mentions:@me"]
        .map(q => `is:pr is:open archived:false ${q} sort:updated-desc`));
    for (const r of requests) {
        assert.equal(r.headers.Accept, "text/html");
        assert.ok(r.url.startsWith(SERVER + "/pulls?q="));
    }
});

test("a filter that is off is not asked", async () => {
    const {requests} = await refresh(always({body: page()}), ["review"]);
    assert.equal(requests.length, 1);
    assert.match(query(requests[0]), /user-review-requested:@me/);
});

test("review requests join your own, newest first, and one in two lists shows once", async () => {
    const own = row({number: 1, date: "2026-01-01T00:00:00Z"});
    const direct = row({number: 2, author: "hubot", date: "2026-01-03T00:00:00Z"});
    const team = row({repo: "acme/moon", number: 3, author: "octo", date: "2026-01-02T00:00:00Z"});
    const {result} = await refresh(request => ({body: query(request).includes(" author:") ? page([own]) :
        query(request).includes("user-review") ? page([direct]) : page([direct, team])}), DEFAULT);
    assert.deepEqual(result.items.map(i => [i.subtitle, i.group]), [["hubot", "acme/rocket"], ["octo", "acme/moon"], ["mona", "acme/rocket"]]);
});

test("an empty list is an empty folder", async () => {
    assert.deepEqual((await refresh(always({body: page()}))).result.items, []);
});

test("titles lose their markup and keep their characters", async () => {
    const title = "Use <code>a &lt; b</code> &amp;amp; &quot;caf&#233;&quot; &#x1F680;";
    assert.equal((await refresh(always({body: page([row({title})])}))).result.items[0].title, 'Use a < b &amp; "café" 🚀');
});

test("a title that names the row's class doesn't split the row", async () => {
    const {result} = await refresh(always({body: page([row({title: "Rename js-issue-row"}), row({number: 2})])}));
    assert.equal(result.items.length, 2);
});

test("absolute links work, and links to another server don't", async () => {
    assert.equal((await refresh(always({body: page([row({absolute: true})])}))).result.items[0].url, SERVER + "/acme/rocket/pull/1");
    const other = page([row({absolute: true})]).replaceAll(SERVER, "https://elsewhere.example");
    assert.equal((await refresh(always({body: other}))).error, "unexpectedPage");
});

test("long lists are read page by page", async () => {
    const numbers = Array.from({length: 30}, (_, i) => i + 1);
    const {result, requests} = await refresh(request => {
        const n = Number(new URL(request.url).searchParams.get("page") ?? 1);
        return {body: page(numbers.slice((n - 1) * 25, n * 25).map(number => row({number})), {open: "30"})};
    });
    assert.equal(result.items.length, 30);
    assert.equal(requests.length, 2);
});

test("each list stops at the limit chosen for the folder, 100 at first", async () => {
    const busy = request => {
        const n = Number(new URL(request.url).searchParams.get("page") ?? 1);
        return {body: page(Array.from({length: 25}, (_, i) => row({number: n * 100 + i})), {open: "5,205"})};
    };
    for (const [limit, items] of [[undefined, 100], ["25", 25], ["50", 50], ["200", 200], ["nonsense", 100]]) {
        const {result, requests} = await invoke("refresh", {...input(), settings: {server: SERVER, limit}}, busy);
        assert.deepEqual([result.items.length, requests.length], [items, items / 25], `limit ${limit}`);
    }
});

test("the limit is the same however many lists are on", async () => {
    const busy = always({body: page(Array.from({length: 25}, (_, i) => row({number: i + 1})), {open: "5,205"})});
    assert.equal((await refresh(busy, ALL)).requests.length, 20);
});

test("an address with a path or port still finds the server", async () => {
    const {requests} = await refresh(always({body: page()}), ["authored"], SERVER + "/pulls");
    assert.ok(requests[0].url.startsWith(SERVER + "/pulls?q="));
    const port = "http://localhost:8080";
    assert.ok((await refresh(always({body: page()}), ["authored"], port)).requests[0].url.startsWith(port + "/pulls?q="));
});

for (const [name, response, code] of [
    ["the login page", {url: SERVER + "/login?return_to=%2Fpulls", body: page([], {login: ""})}, "notSignedIn"],
    ["single sign-on", {url: SERVER + "/orgs/acme/sso", body: page()}, "notSignedIn"],
    ["another site's sign-in", {url: "https://sso.example.com/start", body: ""}, "notSignedIn"],
    ["a page without a signed-in user", {body: page([], {login: ""})}, "notSignedIn"],
    ["401", {status: 401}, "notSignedIn"],
    ["429", {status: 429}, "rateLimited"],
    ["403 for the rate limit", {status: 403, body: "You have exceeded a secondary rate limit."}, "rateLimited"],
    ["406", {status: 406}, "unexpectedPage"],
    ["a server error", {status: 502}, "unexpectedPage"],
    ["no connection", {status: 0}, "network"],
    ["a page that isn't GitHub's", {body: "<html>Connect to the VPN</html>"}, "unexpectedPage"],
    ["a count with no rows it can read", {body: page([], {open: "3"})}, "unexpectedPage"],
    ["rows but no count", {body: page([row()]).replace("table-list-header-toggle", "new-header")}, "unexpectedPage"],
    ["a row whose link changed", {body: page([row()]).replace('data-hovercard-type="pull_request"', "")}, "unexpectedPage"],
    ["a refused redirect", {error: "notSignedIn"}, "notSignedIn"]
]) test(`${name} is an error, never an empty folder`, async () => {
    assert.equal((await refresh(always(response))).error, code);
});

test("one failed list fails the refresh", async () => {
    assert.equal((await refresh(r => query(r).includes("user-review") ? {status: 502} : {body: page([row()])}, ALL)).error, "unexpectedPage");
});

test("signing in goes to the server you entered", async () => {
    const {result} = await invoke("signIn", input([], SERVER + "/pulls"));
    assert.equal(result.url, SERVER + "/login?return_to=%2Fpulls");
    assert.equal(result.failureURL, SERVER + "/pulls");
    assert.equal(result.detailLabel, "github.example.com");
});

test("opening or reviewing a pull request refreshes the folder soon after", async () => {
    const changed = async (url, previousURL) => (await invoke("pageChanged", {...input(), url, previousURL})).result;
    const pull = SERVER + "/acme/rocket/pull/9";
    assert.deepEqual((await changed(pull, SERVER + "/acme/rocket/compare/main...x")).refreshAfter, [5, 45]);
    assert.deepEqual((await changed(pull + "#pullrequestreview-1", pull)).refreshAfter, [5, 45]);
    assert.deepEqual((await changed(pull, SERVER + "/pulls")).refreshAfter, []);
    assert.equal((await changed("https://github.example.com.evil.test/", pull)).checkSignIn, false);
    assert.equal((await changed(SERVER + "/", "")).checkSignIn, true);
});

test("every status code has a message, and every filter a title", async () => {
    const {result} = await invoke("describe");
    assert.deepEqual(Object.keys(result.statusMessages).sort(), ["network", "notSignedIn", "rateLimited", "unexpectedPage"]);
    assert.deepEqual(result.filters.map(f => f.id), ALL);
    assert.deepEqual(result.filters.filter(f => f.enabledByDefault).map(f => f.id), DEFAULT);
    assert.equal(result.setup.key, "server");
    const [limit] = result.optionGroups;
    assert.deepEqual(limit.choices.map(c => c.id), ["25", "50", "100", "200"]);
    assert.deepEqual(limit.choices.filter(c => c.enabledByDefault).map(c => c.id), ["100"]);
});

test("the ID stays the same, since folders are tied to it", () => {
    const manifest = JSON.parse(readFileSync(new URL("../plugin/manifest.json", import.meta.url), "utf8"));
    assert.equal(manifest.id, "com.ajitem.github-enterprise");
});

test("the manifest, package.json and package-lock.json have the same version", () => {
    const version = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")).version;
    assert.equal(version("../plugin/manifest.json"), version("../package.json"));
    assert.equal(version("../package-lock.json"), version("../package.json"));
});

test("a tag that is cut off leaves no < in a title, and an escaped one stays text", async () => {
    const titled = title => always({body: page([row({number: 1}).replace("Add a launch button", title)])});
    const {result: cut} = await refresh(titled("Launch <script"));
    assert.equal(cut.items[0].title, "Launch script");
    const {result: escaped} = await refresh(titled("Use &lt;b&gt; tags"));
    assert.equal(escaped.items[0].title, "Use <b> tags");
});
