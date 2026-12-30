import { glow, tone } from "./horizon.js";
import { mirror, stack } from "./mirror.js";
import { onShow } from "./router.js";

const bounce = "palatina-spotlight-bounce";
const settled = 600;
const anchor = 0.25;
const state = {
    hero: null,
    image: null,
    size: "",
    resize: 0,
    wheeled: 0
};

function active() {
    return Boolean(state.hero?.isConnected && state.hero.offsetParent);
}

function layer(name) {
    return state.hero?.querySelector(":scope > .palatina-spotlight-" + name);
}

function align() {
    const backing = layer("backing");
    if (backing) {
        backing.style.top = state.hero.getBoundingClientRect().top + window.scrollY + "px";
    }
    return;
}

function update() {
    const shown = active();
    const offset = window.scrollY;
    const root = document.documentElement.classList;
    const rests = shown && offset <= 0;
    if (rests && !root.contains("palatina-spotlight-rest")) {
        align();
    }
    root.toggle("palatina-spotlight-rest", rests);
    if (!rests) {
        root.remove(bounce);
    }
    root.toggle("palatina-spotlight-top", shown && offset < state.hero.clientHeight / 4);
    return;
}

function wheel(event) {
    const root = document.documentElement.classList;
    const precise = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(event.deltaY) < 50;
    if (precise && event.deltaY < 0 && root.contains("palatina-spotlight-rest")) {
        root.add(bounce);
    }
    state.wheeled = event.timeStamp;
    return;
}

function settle(event) {
    if (event.timeStamp - state.wheeled > settled) {
        document.documentElement.classList.remove(bounce);
    }
    return;
}

function draw() {
    const hero = state.hero;
    const width = hero?.clientWidth;
    const height = hero?.clientHeight;
    if (!layer("backing") || !state.image?.naturalWidth || !width || !height) {
        return;
    }
    state.size = width + "x" + height;
    stack(layer("backing"), glow(state.image, width, height, anchor));
    return;
}

function resize() {
    clearTimeout(state.resize);
    state.resize = setTimeout(() => {
        if (!active()) {
            return;
        }
        align();
        if (state.size !== state.hero.clientWidth + "x" + state.hero.clientHeight) {
            draw();
        }
        return;
    }, 200);
    return;
}

export function paint(image) {
    const color = tone(image);
    state.image = image;
    if (color) {
        document.documentElement.style.setProperty("--palatina-spotlight-edge", color);
    } else {
        document.documentElement.style.removeProperty("--palatina-spotlight-edge");
    }
    align();
    draw();
    if (state.hero) {
        mirror(state.hero, image, anchor);
    }
    return;
}

export function track(hero) {
    if (state.hero !== hero) {
        state.hero = hero;
        state.image = null;
    }
    if (hero && !layer("backing")) {
        const host = document.createElement("div");
        host.className = "palatina-spotlight-backing";
        hero.prepend(host);
    }
    update();
    return;
}

export function start() {
    onShow(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("pointermove", settle, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    return;
}
