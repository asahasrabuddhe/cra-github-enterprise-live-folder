// Copyright (c) 2026 Ajitem Sahasrabuddhe. MIT license.
// Parts adapted from Cra's GitHub and GitLab plugins, Copyright (c) 2026 Victor Kildahl, also MIT.
//
// Reads the pull request list a signed-in browser gets at <server>/pulls. GitHub Enterprise Server 3.20 answers 406
// to the JSON requests Cra's own GitHub folder makes, so this reads the page's HTML.
const PAGE_SIZE = 25;

const queries: Record<string, string> = {
    authored: "author:@me",
    review: "user-review-requested:@me",
    teamReview: "review-requested:@me",
    assigned: "assignee:@me",
    mentioned: "mentions:@me"
};

const presentation: Presentation & Required<Pick<Presentation, "optionGroups">> = {
    folderTitle: "Pull Requests",
    menuTitle: "Pull Requests",
    icon: "icon.svg",
    filters: [
        {id: "authored", title: "Created by Me", enabledByDefault: true},
        {id: "review", title: "Review Requests", enabledByDefault: true},
        {id: "teamReview", title: "Team Review Requests", enabledByDefault: true},
        {id: "assigned", title: "Assigned to Me", enabledByDefault: false},
        {id: "mentioned", title: "Mentions Me", enabledByDefault: false}
    ],
    optionGroups: [{
        id: "limit",
        title: "Limit per List",
        choices: [
            {id: "25", title: "25 pull requests"},
            {id: "50", title: "50 pull requests"},
            {id: "100", title: "100 pull requests", enabledByDefault: true},
            {id: "200", title: "200 pull requests"}
        ]
    }],
    groups: {title: "Repositories", description: "This list is generated based on your currently active pull requests."},
    setup: {
        key: "server",
        title: "Add a GitHub Enterprise Live Folder",
        message: "Enter the address you open GitHub Enterprise at. The folder signs in with this Space’s Profile.",
        placeholder: "https://github.example.com",
        defaultValue: "",
        invalidTitle: "That isn’t a GitHub Enterprise address",
        invalidMessage: "Use the address you open GitHub Enterprise at, like https://github.example.com."
    },
    statusMessages: {
        notSignedIn: "Not signed in to GitHub Enterprise",
        rateLimited: "GitHub Enterprise rate limit exceeded",
        unexpectedPage: "Failed to update: unexpected GitHub Enterprise response",
        network: "Failed to update: GitHub Enterprise can’t be reached"
    }
};

function fail(code: ErrorCode): never { throw new Error(code); }

// Cra keeps the address as it was typed, path included. The server always sits at the root.
function serverOf(input: FolderInput): string {
    return /^https?:\/\/[^/?#]+/.exec(input.settings.server ?? "")?.[0] ?? fail("unexpectedPage");
}

function limitOf(input: FolderInput): number {
    const choices = presentation.optionGroups.find(group => group.id === "limit")?.choices ?? [];
    const choice = choices.find(c => c.id === input.settings.limit) ?? choices.find(c => c.enabledByDefault);
    return Number(choice?.id);
}

function entities(text: string): string {
    const names: Record<string, string> = {lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", amp: "&"};
    return text.replace(/&(?:(lt|gt|quot|apos|nbsp|amp)|#(\d+)|#x([0-9a-f]+));/gi, (original: string, name?: string, decimal?: string, hex?: string) => {
        if (name) return names[name.toLowerCase()] ?? original;
        const value = decimal ? parseInt(decimal, 10) : parseInt(hex ?? "", 16);
        return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff) ? String.fromCodePoint(value) : original;
    });
}
// Removes every tag, even one that is cut off. An escaped "<" stays as text.
function plain(html: string): string {
    let text = html, before: string;
    do {
        before = text;
        text = text.replace(/<[^>]*>|</g, "");
    } while (text !== before);
    return entities(text).replace(/\s+/g, " ").trim();
}
function attribute(name: string, tag: string): string | null { return new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(tag)?.[1] ?? null; }
function links(html: string): {attributes: string; html: string}[] {
    return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(m => ({attributes: m[1] ?? "", html: m[2] ?? ""}));
}

function read(url: string, server: string): string {
    const response = cra.session.fetch(url, {headers: {Accept: "text/html"}});
    if (response.status === 0) fail("network");
    if (response.status === 401) fail("notSignedIn");
    if (response.status === 429 || (response.status === 403 && /rate limit/i.test(response.body))) fail("rateLimited");
    const path = response.url.startsWith(server + "/") ? response.url.slice(server.length).split(/[?#]/)[0] : undefined;
    if (path === undefined || path === "/login" || path.startsWith("/session") || path.endsWith("/sso")) fail("notSignedIn");
    if (response.status < 200 || response.status >= 300 || path !== "/pulls") fail("unexpectedPage");
    const viewer = /<meta\b[^>]*\bname="user-login"[^>]*>/.exec(response.body)?.[0];
    if (!viewer) fail("unexpectedPage");
    if (!attribute("content", viewer)) fail("notSignedIn");
    return response.body;
}

// "10 Open" above the list. An empty list says "0 Open", so a page without a count is one this can't read.
function openCount(html: string): number {
    const start = html.indexOf("table-list-header-toggle");
    if (start < 0) fail("unexpectedPage");
    const selected = links(html.slice(start)).find(link => (attribute("class", link.attributes) ?? "").split(/\s+/).includes("selected"));
    const count = /^(\d[\d,]*) Open$/.exec(selected ? plain(selected.html) : "");
    return count?.[1] ? Number(count[1].replace(/,/g, "")) : fail("unexpectedPage");
}

function parseRow(html: string, server: string): Item {
    for (const link of links(html)) {
        if (attribute("data-hovercard-type", link.attributes) !== "pull_request") continue;
        const href = attribute("href", link.attributes) ?? "";
        const path = href.startsWith(server + "/") ? href.slice(server.length) : href;
        const repository = /^\/([\w.-]+\/[\w.-]+)\/pull\/\d+$/.exec(path)?.[1];
        const title = plain(link.html);
        if (!repository || !title) continue;
        const openedAt = html.indexOf('class="opened-by"');
        const opened = openedAt < 0 ? "" : html.slice(openedAt);
        const author = links(opened)[0];
        const created = Date.parse(/<relative-time\b[^>]*\bdatetime="([^"]+)"/.exec(opened)?.[1] ?? "");
        return {
            id: server + path,
            url: server + path,
            title,
            subtitle: author ? plain(author.html) || null : null,
            group: repository,
            createdAt: Number.isFinite(created) ? created / 1000 : null,
            details: {draft: /\bocticon-git-pull-request-draft\b/.test(html)}
        };
    }
    return fail("unexpectedPage");
}

function parseRows(html: string, server: string): Item[] {
    const starts = [...html.matchAll(/<div\b[^>]*\bclass="[^"]*\bjs-issue-row\b[^"]*"[^>]*>/g)].map(m => m.index);
    return starts.map((start, i) => parseRow(html.slice(start, starts[i + 1]), server));
}

function search(server: string, filter: string, limit: number): Item[] {
    const url = server + "/pulls?q=" +
        encodeURIComponent("is:pr is:open archived:false " + queries[filter] + " sort:updated-desc");
    const items: Item[] = [];
    for (let page = 1; (page - 1) * PAGE_SIZE < limit; page++) {
        const html = read(page === 1 ? url : url + "&page=" + page, server);
        const count = openCount(html), rows = parseRows(html, server);
        // The page says there are pull requests here, but none could be read.
        if (!rows.length && count > (page - 1) * PAGE_SIZE) fail("unexpectedPage");
        items.push(...rows);
        if (count <= page * PAGE_SIZE) break;
    }
    return items;
}

function refresh(input: FolderInput): Snapshot {
    const server = serverOf(input), limit = limitOf(input), items = new Map<string, Item>();
    for (const {id} of presentation.filters) {
        if (!input.filters.includes(id)) continue;
        for (const item of search(server, id, limit)) if (!items.has(item.id)) items.set(item.id, item);
    }
    return {
        items: [...items.values()].sort((a, b) => (b.createdAt ?? -Infinity) - (a.createdAt ?? -Infinity) ||
            (a.url < b.url ? -1 : a.url > b.url ? 1 : 0)),
        actions: [],
        preservedGroups: []
    };
}

const plugin: Plugin = {
    describe() { return presentation; },
    refresh,
    signIn(input) {
        const server = serverOf(input), host = server.replace(/^https?:\/\//, "");
        return {
            title: "Sign In to GitHub Enterprise…",
            url: server + "/login?return_to=%2Fpulls",
            warning: "Sign back in to GitHub Enterprise.",
            emptyText: "Pull requests from you and your team will show up here automatically",
            failureText: "We’re having trouble connecting to GitHub Enterprise; click here to see your Pull Requests.",
            failureURL: server + "/pulls",
            instanceLabel: "GitHub Enterprise (" + host + ")",
            detailLabel: host
        };
    },
    pageChanged(input) {
        const server = serverOf(input), url = input.url ?? "", previous = input.previousURL ?? "";
        const repository = url.startsWith(server + "/") ? /^\/([\w.-]+\/[\w.-]+)\/pull\/\d+/.exec(url.slice(server.length))?.[1] : null;
        const created = repository && previous.startsWith(server + "/" + repository + "/compare");
        const reviewed = repository && url.includes("#pullrequestreview-") && !previous.includes("#pullrequestreview-");
        return {state: input.state ?? {}, refreshAfter: created || reviewed ? [5, 45] : [], checkSignIn: url.startsWith(server + "/")};
    }
};

export default plugin;
