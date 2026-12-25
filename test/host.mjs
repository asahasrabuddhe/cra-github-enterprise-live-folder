// Runs the plugin in Cra's own sandboxed helper and answers its requests from `respond`, as Cra does.
import {spawn} from "node:child_process";
import {readFileSync} from "node:fs";
import {createInterface} from "node:readline";

const executable = process.env.CRA_PLUGIN_HOST ?? "/Applications/Cra.app/Contents/MacOS/CraPluginHost";
const script = readFileSync(new URL("../dist/plugin/main.js", import.meta.url), "utf8");

export async function invoke(method, input = {}, respond = () => { throw new Error("Unexpected request"); }) {
    const child = spawn(executable, [], {stdio: ["pipe", "pipe", "inherit"]});
    const failed = new Promise((_, reject) => child.once("error", reject));
    const requests = [];
    const answer = (async () => {
        child.stdin.write(JSON.stringify({script, method, input}) + "\n");
        for await (const line of createInterface({input: child.stdout})) {
            const message = JSON.parse(line);
            if (message.type === "result") return {result: JSON.parse(message.json), requests};
            if (message.type === "error") return {error: message.message.replace(/^Error: /, ""), requests};
            const request = JSON.parse(message.request);
            requests.push(request);
            const response = respond(request);
            child.stdin.write(JSON.stringify({status: 200, url: request.url, body: "", ...response}) + "\n");
        }
        throw new Error("The plugin host stopped without an answer");
    })();
    try { return await Promise.race([answer, failed]); } finally { child.kill(); }
}
