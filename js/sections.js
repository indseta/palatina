import { onView } from "./router.js";
import { cards, escape } from "./cards.js";
import { added, genre, movies, newest, shows, watching } from "./queries.js";

const wide = {
    shape: "overflowBackdrop",
    thumb: true,
    parent: true
};
const tall = {
    shape: "overflowPortrait",
    thumb: false,
    parent: false
};
const season = {
    shape: "overflowPortrait",
    thumb: false,
    parent: true
};
const mounted = new WeakMap();

function fixed(title, fetch) {
    return (client) => Promise.resolve({ title: title, fetch: () => fetch(client) });
}

function random(client) {
    return genre(client).then((picked) => {
        if (!picked) {
            return null;
        }
        let ids = [];
        return {
            title: picked.Name + " Movies",
            fetch: () => movies(client, picked, ids).then((items) => {
                ids = items.map((item) => item.Id);
                return items;
            })
        };
    });
}

const rows = [
    {
        card: wide,
        open: fixed("Continue Watching", watching)
    },
    {
        card: tall,
        open: fixed("Latest Movies", newest)
    },
    {
        card: season,
        open: fixed("Latest Shows", shows)
    },
    {
        card: tall,
        open: random
    },
    {
        card: tall,
        open: fixed("Recently Added Movies", (client) => added(client, "Movie"))
    },
    {
        card: tall,
        open: fixed("Recently Added Shows", (client) => added(client, "Series"))
    }
];

function frame(title) {
    return "<div class=\"sectionTitleContainer sectionTitleContainer-cards padded-left\"><h2 class=\"sectionTitle sectionTitle-cards\">" + escape(title) + "</h2></div><div is=\"emby-scroller\" class=\"padded-top-focusscale padded-bottom-focusscale\" data-centerfocus=\"true\"><div is=\"emby-itemscontainer\" class=\"itemsContainer scrollSlider focuscontainer-x\" data-monitor=\"videoplayback,markplayed\"></div></div>";
}

function refresh(container, tries) {
    if (typeof container.resume === "function") {
        container.resume({ refresh: true });
        return;
    }
    if (tries > 0) {
        setTimeout(() => refresh(container, tries - 1), 50);
    }
    return;
}

function wake(entry, client) {
    const container = entry.section.querySelector(".itemsContainer");
    if (!container || !entry.opened) {
        return;
    }
    container.fetchData = () => entry.opened.fetch().catch(() => []);
    container.getItemsHtml = (items) => cards(client, items, entry.row.card);
    container.parentContainer = entry.section;
    refresh(container, 40);
    return;
}

function open(entry, client) {
    entry.row.open(client).then((opened) => {
        if (!opened) {
            return;
        }
        entry.opened = opened;
        entry.section.innerHTML = frame(opened.title);
        wake(entry, client);
        return;
    }).catch(() => null);
    return;
}

function build(tab, client) {
    const host = document.createElement("div");
    host.className = "palatina-sections";
    const entries = rows.map((row, index) => {
        const section = document.createElement("div");
        section.className = "verticalSection section" + index + " hide";
        host.append(section);
        return {
            row: row,
            section: section,
            opened: null
        };
    });
    const stock = tab.querySelector(":scope > .sections");
    if (stock) {
        stock.after(host);
    } else {
        tab.append(host);
    }
    tab.classList.add("palatina-sections-home");
    mounted.set(tab, entries);
    entries.forEach((entry) => open(entry, client));
    return;
}

function load(page) {
    const client = window.ApiClient;
    const tab = page.querySelector("#homeTab");
    if (!client || !tab) {
        return;
    }
    const entries = mounted.get(tab);
    if (entries?.[0].section.isConnected) {
        entries.forEach((entry) => wake(entry, client));
        return;
    }
    build(tab, client);
    return;
}

export function start() {
    onView("indexPage", load);
    return;
}
