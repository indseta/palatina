import { element } from "./element.js";
import { onShow } from "./router.js";

const bar = ".MuiAppBar-root > .MuiToolbar-root:first-child";
const links = ".MuiDrawer-modal:has(a[href='#/home?tab=1']) .MuiDrawer-paper a[href^='#/']:not(:has(img))";
const libraries = new Map();
const state = {
    nav: null,
    key: "",
    hash: "",
    page: null,
    params: {}
};

function mark(href) {
    [...state.nav?.children ?? []].forEach((link) => {
        const active = Boolean(href) && link.getAttribute("href") === href;
        if (active === link.hasAttribute("aria-current")) {
            return;
        }
        if (active) {
            link.setAttribute("aria-current", "page");
            state.nav.scrollLeft = link.offsetLeft - (state.nav.clientWidth - link.offsetWidth) / 2;
        } else {
            link.removeAttribute("aria-current");
        }
        return;
    });
    return;
}

function owning(id) {
    return id ? [...state.nav?.children ?? []].map((link) => link.getAttribute("href")).find((href) => href.includes(id)) : "";
}

function library(id) {
    if (!libraries.has(id)) {
        const client = window.ApiClient;
        libraries.set(id, client.getAncestorItems(id, client.getCurrentUserId()).then((items) => items.find((item) => item.Type === "CollectionFolder")?.Id ?? "").catch(() => {
            libraries.delete(id);
            return "";
        }));
    }
    return libraries.get(id);
}

function update() {
    const { page, params } = state;
    if (page?.id === "indexPage") {
        mark(params.tab === "1" ? "#/home?tab=1" : "#/home");
        return;
    }
    if (page?.id === "itemDetailPage" && params.id && window.ApiClient) {
        library(params.id).then((folder) => {
            if (state.params === params) {
                mark(owning(folder));
            }
            return;
        });
        return;
    }
    mark(owning(params.topParentId ?? params.parentId));
    return;
}

function show(page, params) {
    state.page = page;
    state.params = params;
    update();
    return;
}

function switched() {
    const hash = location.hash;
    if (hash !== state.hash && state.page?.id === "indexPage" && hash.startsWith("#/home")) {
        show(state.page, Object.fromEntries(new URLSearchParams(hash.split("?")[1])));
    }
    state.hash = hash;
    return;
}

function item(source) {
    const link = element("a", "", source.textContent.trim());
    link.href = source.getAttribute("href");
    return link;
}

function sync() {
    switched();
    const toolbar = document.querySelector(bar);
    const sources = toolbar ? [...document.querySelectorAll(links)] : [];
    const key = sources.map((source) => source.getAttribute("href") + source.textContent).join("|");
    if (key === state.key && (!key || state.nav.parentElement === toolbar)) {
        return;
    }
    if (key !== state.key) {
        state.nav?.remove();
        state.nav = key ? element("nav", "palatina-nav") : null;
        state.nav?.append(...sources.map(item));
        state.key = key;
    }
    if (state.nav) {
        toolbar.append(state.nav);
    }
    update();
    return;
}

export function start() {
    sync();
    new MutationObserver(sync).observe(document.body, {
        childList: true,
        subtree: true
    });
    onShow(show);
    window.addEventListener("hashchange", switched);
    return;
}
