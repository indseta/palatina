import { horizon, under } from "./horizon.js";

const clear = 64;
const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
const drawn = new WeakMap();
const state = {
    resize: 0,
    pulled: false
};

export function stack(host, node) {
    node.addEventListener("animationend", () => {
        while (node.previousSibling) {
            node.previousSibling.remove();
        }
        return;
    });
    host.append(node);
    return;
}

function layer(host) {
    return host.querySelector(":scope > .palatina-mirror");
}

function draw(host) {
    const work = drawn.get(host);
    const width = host.clientWidth;
    const height = host.clientHeight;
    const size = width + "x" + height;
    if (mouse.matches || !work?.image.naturalWidth || !width || !height || work.size === size) {
        return;
    }
    if (!layer(host)) {
        const element = document.createElement("div");
        element.className = "palatina-mirror";
        host.prepend(element);
    }
    const above = Math.round(Math.max(height * 1.6, window.innerHeight * 0.75));
    work.size = size;
    layer(host).style.setProperty("--palatina-mirror-above", above + "px");
    layer(host).style.setProperty("--palatina-mirror-under", Math.round(height * under) + "px");
    stack(layer(host), horizon(work.image, width, height, above, work.anchor));
    return;
}

export function mirror(host, image, anchor) {
    drawn.set(host, {
        image: image,
        anchor: anchor,
        size: ""
    });
    draw(host);
    return;
}

export function unmirror(host) {
    drawn.delete(host);
    layer(host)?.remove();
    return;
}

function all() {
    return Array.from(document.querySelectorAll(".palatina-mirror"));
}

function resize() {
    clearTimeout(state.resize);
    state.resize = setTimeout(() => {
        all().forEach((element) => draw(element.parentElement));
        return;
    }, 200);
    return;
}

function shade() {
    const offset = window.scrollY;
    if (offset >= 0 && !state.pulled) {
        return;
    }
    const shown = all().some((element) => element.offsetParent && getComputedStyle(element).visibility === "visible");
    state.pulled = offset < 0;
    document.documentElement.style.setProperty("--palatina-header-shade", shown ? Math.min(1, Math.max(0, 1 + offset / clear)) : 1);
    return;
}

export function start() {
    window.addEventListener("scroll", shade, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    return;
}
