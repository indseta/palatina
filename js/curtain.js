import { drop, fill } from "./landscape.js";
import { raise } from "./ring.js";

const name = "palatina-curtain";
const behind = "palatina-curtain-behind";
const leaving = "palatina-curtain-leaving";
const patience = 10000;
const quiet = {
    media: ["Audio", "Photo", "Book"],
    types: ["Audio", "MusicAlbum", "MusicArtist", "MusicGenre", "Photo", "PhotoAlbum", "Book"]
};
const state = {
    manager: null,
    curtain: null,
    timer: 0
};

function player() {
    return document.querySelector("body > .videoPlayerContainer");
}

function local() {
    const current = state.manager?._currentPlayer;
    return Boolean(state.manager) && (!current || Boolean(current.isLocalPlayer)) && !player();
}

function visual(options) {
    const item = options.items?.[options.startIndex ?? 0];
    return options.fullscreen !== false && !quiet.media.includes(item?.MediaType) && !quiet.types.includes(item?.Type);
}

function remove(curtain) {
    if (state.curtain === curtain) {
        clearTimeout(state.timer);
        state.curtain = null;
    }
    curtain.remove();
    return;
}

function lift(curtain) {
    if (!curtain?.isConnected || curtain.classList.contains(leaving)) {
        return;
    }
    if (player()) {
        remove(curtain);
        return;
    }
    drop();
    curtain.classList.add(leaving);
    Promise.allSettled(curtain.getAnimations().map((animation) => animation.finished)).then(() => remove(curtain));
    return;
}

function opened(container) {
    const curtain = state.curtain;
    if (!curtain) {
        return;
    }
    curtain.classList.add(behind);
    Promise.allSettled(container.getAnimations().map((animation) => animation.finished)).then(() => remove(curtain));
    return;
}

export function draw() {
    if (!local()) {
        return null;
    }
    if (state.curtain && !state.curtain.classList.contains(leaving)) {
        return state.curtain;
    }
    state.curtain?.remove();
    clearTimeout(state.timer);
    const curtain = document.createElement("div");
    curtain.className = name;
    curtain.setAttribute("aria-hidden", "true");
    document.body.append(curtain);
    fill();
    state.curtain = curtain;
    state.timer = setTimeout(() => lift(curtain), patience);
    raise();
    return curtain;
}

function wrap(manager) {
    const { play } = manager;
    manager.play = function (options) {
        const curtain = visual(options) ? draw() : null;
        const result = play.call(this, options);
        if (curtain) {
            clearTimeout(state.timer);
            Promise.resolve(result).catch(() => null).then(() => lift(curtain));
        }
        return result;
    };
    state.manager = manager;
    return;
}

function find(load) {
    const ids = Object.keys(load.m).filter((id) => String(load.m[id]).includes("translateItemsForPlayback") && String(load.m[id]).includes("playbackcancelled"));
    for (const id of ids) {
        const manager = Object.values(load(id)).find((value) => typeof value?.translateItemsForPlayback === "function" && typeof value.play === "function");
        if (manager) {
            wrap(manager);
            return;
        }
    }
    return;
}

function watch(records) {
    records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE && node.matches(".videoPlayerContainer")) {
            opened(node);
        }
        return;
    }));
    return;
}

export function start() {
    window.webpackChunk ??= [];
    window.webpackChunk.push([["palatina-curtain"], {}, (load) => queueMicrotask(() => find(load))]);
    new MutationObserver(watch).observe(document.body, {
        childList: true
    });
    return;
}
