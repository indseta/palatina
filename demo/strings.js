import { readFile } from "node:fs/promises";

const source = ".cache/jellyfin-web/src/strings/en-us.json";

function runtime(stock) {
    const loaded = {};
    const modules = { strings: stock };
    function load(id) {
        if (!loaded[id]) {
            loaded[id] = { exports: {} };
            modules[id](loaded[id]);
        }
        return loaded[id].exports;
    }
    window.webpackChunk = [[["strings"], modules]];
    window.webpackChunk.push = (chunk) => {
        chunk[2]?.(load);
        return;
    };
    return;
}

export async function strings() {
    const text = JSON.stringify(JSON.parse(await readFile(source, "utf8")));
    return "(" + runtime + ")(function (module) { module.exports = " + text + "; });\n";
}
