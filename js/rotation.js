import { following, reopened } from "./backgrounds.js";
import { mirror, stack } from "./mirror.js";
import { picture } from "./picture.js";
import { onShow } from "./router.js";

const pause = 10000;
const state = {
    page: null,
    timer: 0
};

function layers(host) {
    return host.querySelector(":scope > .palatina-rotation");
}

function resting(host) {
    return host?.classList.contains("palatina-shown") && !document.hidden && window.scrollY >= 0 && host.getBoundingClientRect().bottom > 0;
}

function turn(host, image, url) {
    const layer = document.createElement("div");
    image.alt = "";
    layer.setAttribute("data-url", url);
    layer.append(image);
    layer.addEventListener("animationend", () => {
        host.style.backgroundImage = "url(\"" + url + "\")";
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
    const before = picture(host);
    if (!url) {
        return;
    }
    const image = new Image();
    image.src = url;
    image.decode().then(() => {
        if (state.page === page && resting(host) && picture(host) === before) {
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
        change(host, following(picture(host)));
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
    if (host.classList.contains("palatina-shown") && picture(host)) {
        change(host, reopened(picture(host)));
    }
    return;
}

export function start() {
    onShow(show);
    return;
}
