import { onView } from "./router.js";

const settle = 600;
const pointer = matchMedia("(hover: hover) and (pointer: fine)");
const state = {
    root: null,
    active: 0,
    base: "",
    current: "",
    timer: null
};

function image(card) {
    const value = card.querySelector(".cardImageContainer")?.style.backgroundImage ?? "";
    return value.startsWith("url(") ? value : "";
}

function paint(value) {
    if (!state.root || !value || value === state.current) {
        return;
    }
    const layers = state.root.children;
    const next = 1 - state.active;
    layers[next].style.backgroundImage = value;
    layers[next].classList.add("is-active");
    layers[state.active].classList.remove("is-active");
    state.active = next;
    state.current = value;
    return;
}

function rest() {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => paint(state.base), settle);
    return;
}

function hover(event) {
    if (!pointer.matches) {
        return;
    }
    const card = event.target.closest(".card");
    const value = card ? image(card) : "";
    if (value) {
        clearTimeout(state.timer);
        paint(value);
    } else {
        rest();
    }
    return;
}

function art(event) {
    state.base = event.detail.url;
    clearTimeout(state.timer);
    paint(state.base);
    return;
}

function layer() {
    const node = document.createElement("div");
    node.className = "palatina-ambient-layer";
    return node;
}

function mount(page) {
    const tab = page.querySelector("#homeTab");
    if (!tab) {
        return;
    }
    if (!state.root?.isConnected || !tab.contains(state.root)) {
        state.root = document.createElement("div");
        state.root.className = "palatina-ambient";
        state.root.setAttribute("aria-hidden", "true");
        state.root.append(layer(), layer());
        state.active = 0;
        state.current = "";
        tab.prepend(state.root);
        tab.classList.add("palatina-ambient-home");
        tab.addEventListener("mouseover", hover);
        tab.addEventListener("mouseleave", rest);
    }
    if (!state.base) {
        setTimeout(() => {
            const card = tab.querySelector(".card:not([data-type='CollectionFolder'])");
            if (!state.base && card) {
                state.base = image(card);
                paint(state.base);
            }
            return;
        }, settle);
    }
    return;
}

export function start() {
    onView("indexPage", mount);
    document.addEventListener("palatina-art", art);
    return;
}
