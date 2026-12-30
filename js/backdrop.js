import { lookup } from "./lookup.js";
import { onShow } from "./router.js";

const shown = new WeakMap();

function setting(name) {
    try {
        return localStorage.getItem(window.ApiClient?.getCurrentUserId() + "-" + name);
    } catch {
        return null;
    }
}

export function expected(item) {
    const type = item.Type;
    const backdrop = item.BackdropImageTags?.length > 0 || (Boolean(item.ParentBackdropItemId) && item.ParentBackdropImageTags?.length > 0);
    const banner = setting("detailsBanner") !== "false";
    if (document.documentElement.classList.contains("layout-mobile")) {
        return banner && type !== "Person" && type !== "Book" && (backdrop || Boolean(item.ImageTags?.Primary));
    }
    return (banner || setting("enableBackdrops") === "true") && backdrop;
}

function apply(page, item) {
    page.classList.toggle("palatina-bare", !expected(item));
    return;
}

function show(page, params) {
    if (!page.classList.contains("itemDetailPage")) {
        return;
    }
    const id = params.id;
    const client = window.ApiClient;
    shown.set(page, id);
    page.classList.remove("palatina-bare");
    if (!id || !client) {
        return;
    }
    lookup(client, id, (item) => {
        if (shown.get(page) === id) {
            apply(page, item);
        }
        return;
    });
    return;
}

export function start() {
    onShow(show);
    return;
}
