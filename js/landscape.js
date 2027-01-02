const container = ".videoPlayerContainer";
const wait = 500;
const state = {
    open: false,
    timer: 0
};

function has(nodes, selector) {
    return [...nodes].some((node) => node.nodeType === Node.ELEMENT_NODE && node.matches(selector));
}

function lock() {
    window.NativeShell?.enableFullscreen?.();
    screen.orientation?.lock?.("landscape").catch(() => null);
    return;
}

function open() {
    clearTimeout(state.timer);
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

function retry() {
    if (state.open && document.fullscreenElement) {
        lock();
    }
    return;
}

export function start() {
    new MutationObserver((records) => records.forEach(change)).observe(document.body, {
        childList: true
    });
    document.addEventListener("fullscreenchange", retry);
    return;
}
