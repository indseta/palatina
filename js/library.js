import { placeholders } from "./cards.js";
import { active, onRing } from "./ring.js";
import { frame } from "./sections.js";

const paths = /^#\/(movies|tv|homevideos|boxsets|books)(\?|$)/;
const name = "palatina-library-skeleton";
const contents = ".itemsContainer:not(." + name + ", ." + name + " *), .noItemsMessage";
const wide = {
    tv: ["4", "5"]
};
const tall = {
    shape: "overflowPortrait",
    thumb: false
};
const broad = {
    shape: "overflowBackdrop",
    thumb: true
};
const suggestions = "1";
const count = 48;
const rows = 3;

function page() {
    return [...document.querySelectorAll(".page.libraryPage:not(.hide)")].find((element) => element.getClientRects().length > 0) ?? null;
}

function view() {
    const [path, query] = location.hash.slice(2).split("?");
    return {
        path: path,
        tab: new URLSearchParams(query ?? "").get("tab")
    };
}

function shape() {
    const { path, tab } = view();
    return wide[path]?.includes(tab) ? "backdrop" : "portrait";
}

function grid() {
    const box = document.createElement("div");
    box.className = "itemsContainer padded-left padded-right vertical-wrap " + name;
    box.innerHTML = placeholders({ shape: shape() }, count);
    return box;
}

function shelves() {
    const box = document.createElement("div");
    box.className = name;
    box.innerHTML = Array.from({ length: rows }, (_, index) => "<div class=\"verticalSection\">" + frame(null, index === 0 && view().tab === suggestions ? broad : tall) + "</div>").join("");
    return box;
}

function fit(box) {
    const below = parseFloat(getComputedStyle(box.parentNode).paddingBottom) || 0;
    const top = box.getBoundingClientRect().top + window.scrollY;
    box.style.height = Math.max(0, window.innerHeight - top) + "px";
    box.style.marginBottom = -below + "px";
    return;
}

function cover(host) {
    const list = host.querySelector(":scope > .padded-bottom-page");
    const box = list ? grid() : shelves();
    box.setAttribute("aria-hidden", "true");
    host.setAttribute("data-palatina-clock", "");
    (list ?? host).append(box);
    const sizer = new ResizeObserver(() => fit(box));
    [document.body, host.closest("main")].filter(Boolean).forEach((element) => sizer.observe(element));
    fit(box);
    const observer = new MutationObserver(() => {
        if (!box.isConnected || host.querySelector(contents)) {
            observer.disconnect();
            sizer.disconnect();
            box.remove();
        }
        return;
    });
    observer.observe(host, {
        childList: true,
        subtree: true
    });
    return;
}

function check() {
    const host = paths.test(location.hash) ? page() : null;
    const box = document.querySelector("." + name);
    if (!active()) {
        box?.remove();
        return;
    }
    if (host && !box && !host.querySelector(contents)) {
        cover(host);
    }
    return;
}

export function start() {
    onRing(check);
    return;
}
