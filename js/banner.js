import { tight, tighten } from "./logo.js";
import { lookup } from "./lookup.js";
import { onShow } from "./router.js";
import { cancel, kept, reveal, sweep } from "./skeleton.js";

const state = {
    page: null,
    pending: null
};
const joins = new WeakMap();

function shown() {
    return document.querySelector(".backdropContainer .displayingBackdropImage");
}

function displayed() {
    return shown()?.getAttribute("data-url") ?? "";
}

function tags(item) {
    return item.BackdropImageTags?.length ? item.BackdropImageTags : item.ParentBackdropImageTags ?? [];
}

function matches(url, list) {
    return list.some((tag) => url.includes("tag=" + tag));
}

function ready(element) {
    return element.classList.contains("lazy-image-fadein") || element.classList.contains("lazy-image-fadein-fast");
}

function settled(element) {
    return element.classList.contains("palatina-shown") || element.classList.contains("palatina-handing") || element.classList.contains("palatina-incoming");
}

function covered(backdrop) {
    return Boolean(backdrop) && !settled(backdrop) && !joins.has(backdrop) && !backdrop.closest(".palatina-bare") && backdrop.getClientRects().length > 0;
}

function hide(backdrop) {
    joins.delete(backdrop);
    cancel(backdrop);
    return;
}

function uncover(backdrop) {
    if (!covered(backdrop)) {
        return;
    }
    const logo = backdrop.closest(".itemDetailPage")?.querySelector(".detailLogo");
    const contents = logo && ready(logo) && tight(logo) && !settled(logo) ? [logo] : [];
    joins.set(backdrop, contents);
    reveal(backdrop, "::before", contents, () => {
        joins.delete(backdrop);
        backdrop.classList.add("palatina-shown");
        contents.filter(ready).forEach((element) => element.classList.add("palatina-shown"));
        return;
    });
    return;
}

function arrived(logo) {
    if (!ready(logo) || settled(logo)) {
        return;
    }
    const backdrop = logo.closest(".itemDetailPage")?.querySelector(".itemBackdrop");
    const contents = backdrop ? joins.get(backdrop) : null;
    if (contents && !backdrop.classList.contains("palatina-handing")) {
        logo.classList.add("palatina-incoming");
        contents.push(logo);
        return;
    }
    if (covered(backdrop)) {
        return;
    }
    sweep(logo, () => logo.classList.add("palatina-shown"));
    return;
}

function landed(image) {
    const pending = state.pending;
    if (!pending?.backdrop.isConnected || !matches(image.getAttribute("data-url") ?? "", pending.list)) {
        return;
    }
    state.pending = null;
    image.getAnimations().forEach((animation) => animation.finish());
    uncover(pending.backdrop);
    return;
}

function started(event) {
    const target = event.target;
    if (event.animationName === "backdrop-fadein") {
        if (target.classList.contains("backdropImage")) {
            landed(target);
        }
        return;
    }
    if (!target.matches?.(".itemBackdrop, .detailLogo")) {
        return;
    }
    if (event.animationName === "palatina-wait" && !kept(target)) {
        if (target.classList.contains("detailLogo")) {
            cancel(target);
            return;
        }
        hide(target);
        return;
    }
    if (event.animationName === "palatina-ready") {
        if (target.classList.contains("detailLogo")) {
            tighten(target).then(() => arrived(target));
            return;
        }
        uncover(target);
    }
    return;
}

function show(page, params) {
    state.page = page;
    state.pending = null;
    const backdrop = page.classList.contains("itemDetailPage") ? page.querySelector(".itemBackdrop") : null;
    const id = params.id;
    const client = window.ApiClient;
    if (!backdrop || !id || !client || document.documentElement.classList.contains("layout-mobile")) {
        return;
    }
    const before = displayed();
    if (before.includes("/Items/" + id + "/")) {
        backdrop.classList.add("palatina-shown");
        return;
    }
    const had = backdrop.classList.contains("palatina-shown");
    hide(backdrop);
    lookup(client, id, (item) => {
        if (state.page !== page || settled(backdrop)) {
            return;
        }
        const list = tags(item);
        if (had && displayed() === before && matches(before, list)) {
            backdrop.classList.add("palatina-shown");
            return;
        }
        if (matches(displayed(), list)) {
            shown()?.getAnimations().forEach((animation) => animation.finish());
            uncover(backdrop);
            return;
        }
        state.pending = {
            backdrop: backdrop,
            list: list
        };
        return;
    });
    return;
}

export function start() {
    document.addEventListener("animationstart", started, true);
    onShow(show);
    return;
}
