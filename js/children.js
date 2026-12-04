import { cards } from "./cards.js";
import { lookup } from "./lookup.js";
import { episodes, seasons } from "./queries.js";
import { fill } from "./shelf.js";

const kinds = {
    Series: {
        card: {
            shape: "overflowPortrait",
            thumb: false,
            parent: false,
            brief: true
        },
        fetch: (client, item) => seasons(client, item.Id)
    },
    Season: {
        card: {
            shape: "overflowBackdrop",
            thumb: false,
            parent: false,
            brief: true
        },
        fetch: (client, item) => episodes(client, item.SeriesId, item.Id)
    }
};
const shown = new WeakMap();
const frame = "<h2 class=\"sectionTitle sectionTitle-cards padded-right\"></h2><div is=\"emby-scroller\" class=\"padded-top-focusscale padded-bottom-focusscale no-padding\" data-centerfocus=\"true\"><div is=\"emby-itemscontainer\" class=\"scrollSlider focuscontainer-x itemsContainer\" data-monitor=\"videoplayback,markplayed\"></div></div>";

function name(page, section) {
    const text = page.querySelector("#listChildrenCollapsible .sectionTitle > span")?.textContent.trim() ?? "";
    const heading = section.querySelector(".sectionTitle");
    if (heading && text && heading.textContent !== text) {
        heading.textContent = text;
    }
    return;
}

function mount(page, item) {
    const stock = page.querySelector("#listChildrenCollapsible");
    const kind = kinds[item.Type];
    const client = window.ApiClient;
    let section = page.querySelector(".palatina-children-row");
    if (section?.dataset.id !== item.Id) {
        section?.remove();
        section = null;
    }
    page.classList.toggle("palatina-children", Boolean(kind && stock));
    if (!kind || !stock || !client) {
        return;
    }
    if (!section) {
        section = document.createElement("div");
        section.className = "verticalSection detailVerticalSection palatina-children-row hide";
        section.dataset.id = item.Id;
        section.innerHTML = frame;
        stock.before(section);
    }
    fill(section, () => kind.fetch(client, item), (items) => {
        name(page, section);
        return cards(client, items, kind.card);
    });
    return;
}

function show(event) {
    const page = event.target;
    if (!page.classList.contains("itemDetailPage")) {
        return;
    }
    const id = event.detail?.params?.id;
    const client = window.ApiClient;
    shown.set(page, id);
    if (!id || !client) {
        return;
    }
    lookup(client, id).then((item) => {
        if (shown.get(page) === id) {
            mount(page, item);
        }
        return;
    }).catch(() => null);
    return;
}

export function start() {
    document.addEventListener("viewshow", show);
    return;
}
