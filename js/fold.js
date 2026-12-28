import { onView } from "./router.js";

const state = {
    observer: null
};

function write(name, value) {
    document.documentElement.style.setProperty(name, value + "px");
    return;
}

function measure(section) {
    const host = section.parentElement;
    const tab = host?.parentElement;
    if (!tab?.getClientRects().length) {
        return;
    }
    const box = section.querySelector(".cardBox")?.getBoundingClientRect();
    tab.classList.toggle("palatina-spotlight-alone", !box?.height);
    if (!box?.height) {
        return;
    }
    write("--palatina-fold-row", box.bottom - host.getBoundingClientRect().top);
    write("--palatina-fold-rest", section.getBoundingClientRect().bottom - box.bottom);
    return;
}

function watch(page) {
    const section = page.querySelector("#homeTab > .palatina-sections > .section0");
    state.observer?.disconnect();
    state.observer = null;
    if (!section) {
        return;
    }
    state.observer = new ResizeObserver(() => measure(section));
    state.observer.observe(section);
    return;
}

export function start() {
    onView("indexPage", watch);
    return;
}
