import { expected } from "./backdrop.js";
import { following } from "./backgrounds.js";
import { lookup } from "./lookup.js";
import { onShow } from "./router.js";

const wide = 1000;
const pause = 10000;
const layers = "#backdropImage0, #backdropImage1";
const state = {
    page: null,
    url: "",
    slot: 0,
    timer: 0
};

function shown() {
    return document.querySelector(".displayingBackdropImage");
}

function entry() {
    return location.hash.startsWith("#/details") || Boolean(state.page?.getClientRects().length);
}

function put(url, fade) {
    const images = [...document.querySelectorAll(layers)];
    const image = images[state.slot];
    if (!image) {
        return;
    }
    image.style.backgroundImage = "url(\"" + url + "\")";
    image.setAttribute("data-url", url);
    image.classList.add("displayingBackdropImage");
    image.classList.toggle("backdropImageFadeIn", fade);
    images[1 - state.slot]?.classList.remove("displayingBackdropImage", "backdropImageFadeIn");
    document.querySelector(".backgroundContainer")?.classList.add("withBackdrop");
    state.url = url;
    state.slot = 1 - state.slot;
    return;
}

function restore() {
    if (state.url && !shown() && entry()) {
        put(state.url, false);
    }
    return;
}

function clear() {
    state.url = "";
    document.querySelectorAll(layers).forEach((image) => {
        image.classList.remove("displayingBackdropImage", "backdropImageFadeIn");
        image.style.backgroundImage = "none";
        image.removeAttribute("data-url");
        return;
    });
    document.querySelector(".backgroundContainer")?.classList.remove("withBackdrop");
    return;
}

function wait() {
    clearTimeout(state.timer);
    state.timer = setTimeout(advance, pause);
    return;
}

function load(url) {
    const page = state.page;
    const image = new Image();
    image.src = url;
    image.decode().then(() => {
        if (state.page === page && page.getClientRects().length) {
            put(url, true);
        }
        return;
    }).catch(() => null);
    return;
}

function advance() {
    const url = document.hidden ? "" : following(state.url);
    wait();
    if (url) {
        load(url);
    }
    return;
}

function address(client, item) {
    const own = item.BackdropImageTags?.length > 0;
    const tags = own ? item.BackdropImageTags : item.ParentBackdropImageTags;
    return client.getScaledImageUrl(own ? item.Id : item.ParentBackdropItemId, {
        type: "Backdrop",
        tag: tags[0],
        index: 0,
        maxWidth: Math.max(window.innerWidth, Math.round(window.innerHeight * 16 / 9))
    });
}

function paint(client, item) {
    if (!expected(item)) {
        clear();
        return;
    }
    const url = address(client, item);
    if (url !== state.url || !shown()) {
        load(url);
    }
    wait();
    return;
}

function show(page, params) {
    const client = window.ApiClient;
    clearTimeout(state.timer);
    state.page = page;
    if (!page.classList.contains("itemDetailPage") || !params.id || !client || window.innerWidth >= wide || !document.documentElement.classList.contains("layout-desktop")) {
        state.url = "";
        return;
    }
    lookup(client, params.id, (item) => {
        if (state.page === page) {
            paint(client, item);
        }
        return;
    });
    return;
}

export function start() {
    new MutationObserver(restore).observe(document.body, {
        attributes: true,
        attributeFilter: ["data-url"],
        subtree: true
    });
    onShow(show);
    return;
}
