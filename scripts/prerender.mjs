// Injects the server-rendered homepage into dist/index.html after `vite build`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { render } = await import(pathToFileURL(path.join(root, "dist-ssr/entry-server.js")).href);
const file = path.join(root, "dist/index.html");
const template = fs.readFileSync(file, "utf8");
const marker = '<div id="root"></div>';
if (!template.includes(marker)) throw new Error("dist/index.html has no empty #root to fill");
fs.writeFileSync(file, template.replace(marker, `<div id="root">${render()}</div>`));
fs.rmSync(path.join(root, "dist-ssr"), { recursive: true, force: true });
console.log("prerendered dist/index.html");
