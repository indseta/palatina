const container = ".videoPlayerContainer";
const wait = 500;
const state = {
    timer: 0
};

function has(nodes, selector) {
    return [...nodes].some((node) => node.nodeType === Node.ELEMENT_NODE && node.matches(selector));
}

function lock() {
    clearTimeout(state.timer);
    window.NativeShell?.enableFullscreen?.();
    return;
}

function release() {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
        if (!document.querySelector("body > " + container)) {
            window.NativeShell?.disableFullscreen?.();
        }
        return;
    }, wait);
    return;
}

function change(record) {
    if (has(record.removedNodes, container)) {
        release();
    }
    if (has(record.addedNodes, container + "-onTop")) {
        lock();
    }
    return;
}

export function start() {
    new MutationObserver((records) => records.forEach(change)).observe(document.body, {
        childList: true
    });
    return;
}
