import { horizon, under } from "./horizon.js";

const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
const drawn = new WeakMap();
const state = {
    resize: 0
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

function layer(host, name) {
    return host.querySelector(":scope > .palatina-mirror" + (name ? " > .palatina-mirror-" + name : ""));
}

function piece(name) {
    const element = document.createElement("div");
    element.className = name;
    return element;
}

function build(host) {
    if (!layer(host)) {
        const element = piece("palatina-mirror");
        element.append(piece("palatina-mirror-art"));
        host.prepend(element);
        host.append(piece("palatina-mirror-shade"));
    }
    return layer(host);
}

function fit(host) {
    const height = host.clientHeight;
    const above = Math.round(Math.max(height * 1.6, window.innerHeight * 0.75));
    const style = build(host).style;
    style.setProperty("--palatina-mirror-above", above + "px");
    style.setProperty("--palatina-mirror-under", Math.round(height * under) + "px");
    style.setProperty("--palatina-mirror-tile", height + "px");
    return above;
}

function tile(host) {
    const cover = layer(host, "cover");
    if (!cover || !host.clientHeight) {
        return;
    }
    const count = Math.ceil(fit(host) / host.clientHeight);
    cover.replaceChildren(...Array.from({ length: count }, () => piece("palatina-skeleton")));
    return;
}

function uncover(host) {
    const cover = layer(host, "cover");
    cover?.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 400,
        easing: "cubic-bezier(0.33, 0, 0.2, 1)",
        fill: "forwards"
    }).finished.then(() => cover.remove()).catch(() => undefined);
    return;
}

function draw(host) {
    const work = drawn.get(host);
    const width = host.clientWidth;
    const height = host.clientHeight;
    const size = width + "x" + height;
    if (mouse.matches || !work?.image.naturalWidth || !width || !height || work.size === size) {
        return;
    }
    const above = fit(host);
    work.size = size;
    stack(layer(host, "art"), horizon(work.image, width, height, above, work.anchor));
    uncover(host);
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

export function cover(host) {
    if (mouse.matches || !host.clientHeight || (layer(host, "cover") && !drawn.has(host))) {
        return;
    }
    drawn.delete(host);
    host.querySelectorAll(":scope > :is(.palatina-mirror, .palatina-mirror-shade)").forEach((element) => element.remove());
    host.setAttribute("data-palatina-clock", "");
    build(host).append(piece("palatina-mirror-cover"));
    tile(host);
    return;
}

function all() {
    return Array.from(document.querySelectorAll(".palatina-mirror"));
}

function resize() {
    clearTimeout(state.resize);
    state.resize = setTimeout(() => {
        all().forEach((element) => {
            tile(element.parentElement);
            draw(element.parentElement);
            return;
        });
        return;
    }, 200);
    return;
}

function pull() {
    document.documentElement.classList.toggle("palatina-pulled", window.scrollY < 0 && all().some((element) => element.offsetParent));
    return;
}

export function start() {
    window.addEventListener("scroll", pull, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    return;
}
