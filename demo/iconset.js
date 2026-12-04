import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const folder = root + "icons/fluent/";

function encode(svg) {
    const compact = svg.trim().replace(/\s+/g, " ").replace(/"/g, "'");
    return "data:image/svg+xml," + compact.replace(/[%#()<>?[\\\]^`{|}]/g, encodeURIComponent);
}

function property(file) {
    return "--palatina-svg-" + file.replace(/\.svg$/, "").replace(/_/g, "-");
}

const files = (await readdir(folder)).filter((file) => file.endsWith(".svg")).sort();
const lines = await Promise.all(files.map(async (file) => "    " + property(file) + ": url(\"" + encode(await readFile(folder + file, "utf8")) + "\");"));
await writeFile(root + "css/iconset.css", ":root {\n" + lines.join("\n") + "\n}\n");
console.log("css/iconset.css: " + files.length + " icons");
