import { onShow } from "./router.js";

const state = {
    logo: null
};

function update() {
    state.logo?.style.setProperty("--palatina-scroll", window.scrollY + "px");
    return;
}

function show(page) {
    const follows = page.classList.contains("itemDetailPage") && !document.documentElement.classList.contains("layout-mobile");
    state.logo = follows ? page.querySelector(".detailLogo") : null;
    update();
    return;
}

export function start() {
    onShow(show);
    window.addEventListener("scroll", update, { passive: true });
    return;
}
