import { onShow } from "./router.js";

const state = {
    logo: null
};

function update() {
    state.logo?.style.setProperty("--palatina-scroll", window.scrollY + "px");
    return;
}

function show(page) {
    state.logo = page.classList.contains("itemDetailPage") ? page.querySelector(".detailLogo") : null;
    update();
    return;
}

export function start() {
    onShow(show);
    window.addEventListener("scroll", update, { passive: true });
    return;
}
