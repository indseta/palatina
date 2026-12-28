import { following, reopened } from "./backgrounds.js";
import { mirror, stack } from "./mirror.js";
import { onShow } from "./router.js";

const pause = 10000;
const state = {
    page: null,
    timer: 0
};

function source(host) {
    return host.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "";
}

function layers(host) {
    return host.querySelector(":scope > .palatina-rotation");
}

function resting(host) {
    return host?.classList.contains("palatina-shown") && !document.hidden && window.scrollY >= 0 && host.getBoundingClientRect().bottom > 0;
}

function turn(host, image, url) {
    const layer = document.createElement("div");
    layer.style.backgroundImage = "url(\"" + url + "\")";
    layer.addEventListener("animationend", () => {
        host.style.backgroundImage = layer.style.backgroundImage;
        return;
    });
    if (!layers(host)) {
        const stage = document.createElement("div");
        stage.className = "palatina-rotation";
        host.prepend(stage);
    }
    stack(layers(host), layer);
    mirror(host, image, 0);
    return;
}

function wait() {
    clearTimeout(state.timer);
    state.timer = setTimeout(advance, pause);
    return;
}

function change(host, url) {
    const page = state.page;
    const before = source(host);
    if (!url) {
        return;
    }
    const image = new Image();
    image.src = url;
    image.decode().then(() => {
        if (state.page === page && resting(host) && source(host) === before) {
            turn(host, image, url);
        }
        return;
    }).catch(() => null);
    return;
}

function advance() {
    const host = state.page.querySelector(".itemBackdrop");
    wait();
    if (resting(host)) {
        change(host, following(source(host)));
    }
    return;
}

function show(page) {
    clearTimeout(state.timer);
    state.page = null;
    if (!page.classList.contains("itemDetailPage") || !document.documentElement.classList.contains("layout-mobile")) {
        return;
    }
    const host = page.querySelector(".itemBackdrop");
    if (!host) {
        return;
    }
    layers(host)?.remove();
    state.page = page;
    wait();
    if (host.classList.contains("palatina-shown") && source(host)) {
        change(host, reopened(source(host)));
    }
    return;
}

export function start() {
    onShow(show);
    return;
}
