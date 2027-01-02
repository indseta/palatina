import { turn } from "./sideways.js";

const container = ".videoPlayerContainer";
const upright = window.matchMedia("(hover: none) and (pointer: coarse) and (orientation: portrait)");
const wait = 500;
const patience = 1000;
const state = {
    open: false,
    settled: false,
    timer: 0
};

function has(nodes, selector) {
    return [...nodes].some((node) => node.nodeType === Node.ELEMENT_NODE && node.matches(selector));
}

function update() {
    turn(state.open && state.settled && upright.matches);
    return;
}

function settle() {
    state.settled = true;
    update();
    return;
}

function request() {
    if (window.NativeShell?.enableFullscreen) {
        window.NativeShell.enableFullscreen();
        setTimeout(settle, patience);
        return;
    }
    if (!screen.orientation?.lock) {
        settle();
        return;
    }
    screen.orientation.lock("landscape").catch(() => null).then(settle);
    return;
}

function open() {
    clearTimeout(state.timer);
    if (!state.open) {
        state.open = true;
        state.settled = false;
        request();
    }
    return;
}

function close() {
    clearTimeout(state.timer);
    if (state.open) {
        state.open = false;
        update();
        window.NativeShell?.disableFullscreen?.();
        screen.orientation?.unlock?.();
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

function leave(event) {
    if (event.target.id !== "videoOsdPage") {
        close();
    }
    return;
}

function retry() {
    if (state.open && document.fullscreenElement) {
        request();
    }
    return;
}

export function start() {
    new MutationObserver((records) => records.forEach(change)).observe(document.body, {
        childList: true
    });
    upright.addEventListener("change", update);
    document.addEventListener("viewbeforeshow", leave);
    document.addEventListener("fullscreenchange", retry);
    return;
}
