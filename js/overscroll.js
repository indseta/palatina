import { onShow } from "./router.js";

const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
const state = {
    hero: null
};

function update() {
    const hero = state.hero;
    const active = Boolean(hero?.isConnected && hero.offsetParent);
    const offset = window.scrollY;
    const root = document.documentElement.classList;
    root.toggle("palatina-spotlight-near", active && offset < window.innerHeight);
    root.toggle("palatina-spotlight-top", active && offset < hero.clientHeight / 4);
    hero?.classList.toggle("is-pulled", active && offset < 0 && !mouse.matches);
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
    state.hero = hero;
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
    return;
}
