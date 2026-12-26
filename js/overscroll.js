import { horizon } from "./horizon.js";
import { onShow } from "./router.js";

const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");
const bounces = navigator.platform.startsWith("Mac");
const line = 16;
const reach = 220;
const travel = 400;
const release = 180;
const ease = 60;
const state = {
    hero: null,
    tab: null,
    image: null,
    size: "",
    push: 0,
    shown: 0,
    frame: 0,
    time: 0,
    resize: 0
};

function active() {
    return Boolean(state.hero?.isConnected && state.hero.offsetParent);
}

function pull(distance) {
    const host = mouse.matches ? state.tab : state.hero;
    const ratio = window.devicePixelRatio;
    state.hero.classList.toggle("is-pulled", distance > 0);
    state.tab?.classList.toggle("palatina-spotlight-moving", distance > 0 && mouse.matches);
    host?.style.setProperty("--palatina-spotlight-pull", Math.round(distance * ratio) / ratio + "px");
    return;
}

function settle() {
    cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.push = 0;
    state.shown = 0;
    if (state.hero) {
        pull(0);
    }
    return;
}

function update() {
    const shown = active();
    const offset = window.scrollY;
    const root = document.documentElement.classList;
    root.toggle("palatina-spotlight-near", shown && offset < window.innerHeight);
    root.toggle("palatina-spotlight-top", shown && offset < state.hero.clientHeight / 4);
    if (shown && !mouse.matches && (offset < 0 || state.hero.classList.contains("is-pulled"))) {
        pull(Math.max(0, -offset));
    }
    return;
}

function step(now) {
    const elapsed = Math.min(now - state.time, 50);
    state.time = now;
    state.push *= Math.exp(-elapsed / release);
    state.shown += (state.push - state.shown) * (1 - Math.exp(-elapsed / ease));
    if (!active() || (state.push < 0.5 && state.shown < 0.5)) {
        settle();
        return;
    }
    pull(reach * (1 - Math.exp(-state.shown / travel)));
    state.frame = requestAnimationFrame(step);
    return;
}

function wheel(event) {
    if (event.deltaY > 0) {
        state.push = 0;
        return;
    }
    const upward = event.deltaY < 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (!upward || event.ctrlKey || !bounces || !mouse.matches || still.matches || window.scrollY > 0 || !active() || !state.hero.closest(".page")?.contains(event.target)) {
        return;
    }
    state.push -= event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * line;
    if (!state.frame) {
        state.time = performance.now();
        state.frame = requestAnimationFrame(step);
    }
    return;
}

function draw() {
    const hero = state.hero;
    const layer = hero?.querySelector(":scope > .palatina-spotlight-horizon");
    const width = hero?.clientWidth;
    const height = hero?.clientHeight;
    if (!layer || !state.image?.naturalWidth || !width || !height) {
        return;
    }
    const above = Math.round(mouse.matches ? reach : Math.max(height * 1.6, window.innerHeight * 0.75));
    const canvas = horizon(state.image, width, height, above);
    canvas.addEventListener("animationend", () => {
        while (canvas.previousSibling) {
            canvas.previousSibling.remove();
        }
        return;
    });
    state.size = width + "x" + height;
    layer.style.height = above + "px";
    hero.style.setProperty("--palatina-spotlight-above", above + "px");
    layer.append(canvas);
    return;
}

function resize() {
    clearTimeout(state.resize);
    state.resize = setTimeout(() => {
        if (active() && state.size !== state.hero.clientWidth + "x" + state.hero.clientHeight) {
            draw();
        }
        return;
    }, 200);
    return;
}

export function paint(hero, image) {
    const backing = hero.querySelector(":scope > .palatina-spotlight-backing");
    if (backing) {
        backing.style.backgroundImage = "url(\"" + image.src + "\")";
    }
    state.image = image;
    draw();
    return;
}

export function track(hero) {
    if (state.hero !== hero) {
        settle();
        state.hero = hero;
        state.tab = hero?.parentElement ?? null;
        state.image = null;
    }
    if (hero && !hero.querySelector(":scope > .palatina-spotlight-backing")) {
        ["palatina-spotlight-horizon", "palatina-spotlight-backing"].forEach((name) => {
            const layer = document.createElement("div");
            layer.className = name;
            hero.prepend(layer);
            return;
        });
    }
    update();
    return;
}

export function start() {
    onShow(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    return;
}
