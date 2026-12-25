// Writes the plugin's answers for test/cra-check. Usage: node test/answers.mjs <directory>
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {invoke} from "./host.mjs";
import {page, row, SERVER} from "./pages.mjs";

const directory = process.argv[2];
const respond = () => ({body: page([row({number: 1}), row({number: 2, draft: true})])});
const answers = {
    describe: await invoke("describe"),
    refresh: await invoke("refresh", {settings: {server: SERVER}, filters: ["authored"], state: {}, groups: []}, respond)
};
for (const [name, {result, error}] of Object.entries(answers)) {
    if (error) throw new Error(`${name}: ${error}`);
    writeFileSync(join(directory, name + ".json"), JSON.stringify(result));
}
