import { lookup } from "./lookup.js";
import { onShow } from "./router.js";

const shown = new WeakMap();

function facts(item) {
    return {
        type: item.Type,
        backdrop: item.BackdropImageTags?.length > 0 || (Boolean(item.ParentBackdropItemId) && item.ParentBackdropImageTags?.length > 0),
        primary: Boolean(item.ImageTags?.Primary)
    };
}

function expected(item) {
    if (document.documentElement.classList.contains("layout-mobile")) {
        return item.type !== "Person" && item.type !== "Book" && (item.backdrop || item.primary);
    }
    return window.innerWidth >= 1000 && item.backdrop;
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
    lookup(client, id).then((item) => {
        if (shown.get(page) === id) {
            apply(page, facts(item));
        }
        return;
    }).catch(() => null);
    return;
}

export function start() {
    onShow(show);
    return;
}
