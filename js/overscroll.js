import { onShow } from "./router.js";

const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");
const line = 16;
const reach = 0.12;
const travel = 400;
const release = 180;
const ease = 60;
const state = {
    hero: null,
    push: 0,
    shown: 0,
    frame: 0,
    time: 0
};

function visible() {
    return Boolean(state.hero?.isConnected && state.hero.offsetParent);
}

function stretch(amount) {
    state.hero.classList.toggle("is-stretched", amount > 0);
    state.hero.style.setProperty("--palatina-spotlight-stretch", String(1 + amount));
    return;
}

function settle() {
    cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.push = 0;
    state.shown = 0;
    if (state.hero) {
        stretch(0);
    }
    return;
}

function update() {
    const active = visible();
    const offset = window.scrollY;
    const root = document.documentElement.classList;
    root.toggle("palatina-spotlight-near", active && offset < window.innerHeight);
    root.toggle("palatina-spotlight-top", active && offset < state.hero.clientHeight / 4);
    if (!active || mouse.matches) {
        state.hero?.classList.remove("is-pulled");
        return;
    }
    const pulled = offset < 0;
    if (pulled || state.hero.classList.contains("is-pulled")) {
        state.hero.classList.toggle("is-pulled", pulled);
        stretch(pulled ? -offset / state.hero.clientHeight : 0);
    }
    return;
}

function step(now) {
    const elapsed = Math.min(now - state.time, 50);
    state.time = now;
    state.push *= Math.exp(-elapsed / release);
    state.shown += (state.push - state.shown) * (1 - Math.exp(-elapsed / ease));
    if (!visible() || window.scrollY > 0 || (state.push < 0.5 && state.shown < 0.5)) {
        settle();
        return;
    }
    stretch(reach * (1 - Math.exp(-state.shown / travel)));
    state.frame = requestAnimationFrame(step);
    return;
}

function wheel(event) {
    const upward = event.deltaY < 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (!upward || event.ctrlKey || !mouse.matches || still.matches || window.scrollY > 0 || !visible() || !state.hero.closest(".page")?.contains(event.target)) {
        return;
    }
    state.push -= event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * line;
    if (!state.frame) {
        state.time = performance.now();
        state.frame = requestAnimationFrame(step);
    }
    return;
}

export function paint(hero, url) {
    const backing = hero.querySelector(":scope > .palatina-spotlight-backing");
    if (backing) {
        backing.style.backgroundImage = "url(\"" + url + "\")";
    }
    return;
}

export function track(hero) {
    if (state.hero !== hero) {
        settle();
        state.hero = hero;
    }
    if (hero && !hero.querySelector(":scope > .palatina-spotlight-backing")) {
        const backing = document.createElement("div");
        backing.className = "palatina-spotlight-backing";
        hero.prepend(backing);
    }
    update();
    return;
}

export function start() {
    onShow(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    return;
}
