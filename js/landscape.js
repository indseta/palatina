import { hide, portrait } from "./veil.js";

const container = ".videoPlayerContainer";
const touch = window.matchMedia("(hover: none) and (pointer: coarse)");
const wait = 500;
const patience = {
    enter: 1000,
    leave: 600
};
const state = {
    early: false,
    filled: false,
    full: false,
    open: false,
    timer: 0,
    turned: false
};

function has(nodes, selector) {
    return [...nodes].some((node) => node.nodeType === Node.ELEMENT_NODE && node.matches(selector));
}

function enter(act) {
    if (touch.matches && portrait()) {
        state.turned = true;
        hide("landscape", patience.enter, act);
    } else {
        act();
    }
    return;
}

function leave(act) {
    const { turned } = state;
    state.turned = false;
    if (turned && !portrait()) {
        hide("portrait", patience.leave, act);
    } else {
        act();
    }
    return;
}

export function turned() {
    return state.turned && !portrait();
}

function lock() {
    window.NativeShell?.enableFullscreen?.();
    screen.orientation?.lock?.("landscape").catch(() => null);
    return;
}

function grow() {
    Promise.resolve(document.documentElement.requestFullscreen({ navigationUI: "hide" })).then(() => {
        state.filled = true;
        lock();
        return;
    }).catch(() => null);
    return;
}

function shrink() {
    screen.orientation?.unlock?.();
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => null);
    }
    return;
}

function empty() {
    if (state.filled) {
        state.filled = false;
        leave(shrink);
    } else {
        screen.orientation?.unlock?.();
    }
    return;
}

export function fill() {
    if (window.ExpoAppInfo && window.NativeShell && !window.ExpoAppSettings?.isNativeVideoPlayerEnabled) {
        state.early = true;
        window.NativeShell.enableFullscreen();
        return;
    }
    if (touch.matches && !window.NativeShell && document.fullscreenEnabled && screen.orientation?.lock && !document.fullscreenElement) {
        enter(grow);
    }
    return;
}

export function drop() {
    if (state.open) {
        return;
    }
    if (state.early) {
        state.early = false;
        window.NativeShell.disableFullscreen();
    }
    empty();
    return;
}

function open() {
    clearTimeout(state.timer);
    state.early = false;
    if (!state.open) {
        state.open = true;
        lock();
    }
    return;
}

function close() {
    clearTimeout(state.timer);
    if (state.open) {
        state.open = false;
        window.NativeShell?.disableFullscreen?.();
        empty();
    }
    return;
}

function change(record) {
    if (has(record.removedNodes, container)) {
        clearTimeout(state.timer);
        state.timer = setTimeout(() => (document.querySelector("body > " + container) ? null : close()), wait);
    }
    if (has(record.addedNodes, container + "-onTop")) {
        open();
    }
    return;
}

function retry() {
    if (state.open && document.fullscreenElement) {
        lock();
    }
    return;
}

function exit(event) {
    if (event.target.id !== "videoOsdPage" && !document.querySelector(".palatina-curtain")) {
        close();
    }
    return;
}

function wrap(shell) {
    const { enableFullscreen, disableFullscreen } = shell;
    shell.enableFullscreen = () => {
        if (!state.full) {
            state.full = true;
            enter(() => enableFullscreen.call(shell));
        }
        return;
    };
    shell.disableFullscreen = () => {
        if (state.full) {
            state.full = false;
            leave(() => disableFullscreen.call(shell));
        }
        return;
    };
    return;
}

export function start() {
    if (window.ExpoAppInfo && window.NativeShell) {
        wrap(window.NativeShell);
    }
    new MutationObserver((records) => records.forEach(change)).observe(document.body, {
        childList: true
    });
    document.addEventListener("fullscreenchange", retry);
    document.addEventListener("viewbeforeshow", exit);
    return;
}
