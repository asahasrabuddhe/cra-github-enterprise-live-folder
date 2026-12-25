// Checks plugin/main.ts and writes dist/plugin/main.js, the script Cra loads.
import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
execFileSync("node_modules/.bin/tsc", ["--project", "tsconfig.json"], {cwd: root, stdio: "inherit"});

// Cra runs the script as the body of a function, so it has to return the plugin instead of exporting it.
const output = root + "dist/plugin/main.js";
const parts = readFileSync(output, "utf8").split("export default ");
if (parts.length !== 2) throw new Error("plugin/main.ts needs exactly one default export");
writeFileSync(output, parts.join("return "));
