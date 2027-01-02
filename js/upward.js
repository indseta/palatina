import { lookup } from "./lookup.js";
import { onShow } from "./router.js";
import { visit } from "./visit.js";

const block = ".detailLogo, .nameContainer, .itemMiscInfo, .overview";
const controls = "a, button, select";
const linked = new WeakMap();
const shown = new WeakMap();

function click(event) {
    const item = linked.get(event.currentTarget);
    if (!item || !event.target.closest(block) || event.target.closest(controls) || String(window.getSelection())) {
        return;
    }
    visit(item.SeriesId, item.ServerId);
    return;
}

function link(page, item) {
    const ribbon = page.querySelector(".detailRibbon");
    const child = ["Season", "Episode"].includes(item?.Type) && Boolean(item.SeriesId);
    if (!ribbon) {
        return;
    }
    linked.set(ribbon, child ? item : null);
    ribbon.classList.toggle("palatina-upward", child);
    ribbon.addEventListener("click", click);
    return;
}

function show(page, params) {
    const client = window.ApiClient;
    if (!page.classList.contains("itemDetailPage")) {
        return;
    }
    shown.set(page, params.id);
    link(page, null);
    if (!params.id || !client) {
        return;
    }
    lookup(client, params.id, (item) => {
        if (shown.get(page) === params.id) {
            link(page, item);
        }
        return;
    });
    return;
}

export function start() {
    onShow(show);
    return;
}
