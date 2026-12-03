import { onView } from "./router.js";
import { cards, escape } from "./cards.js";
import { added, genres, movies, newest, shows, watching } from "./queries.js";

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
const picks = 3;
const mounted = new WeakMap();

function fixed(title, fetch) {
    return (client) => Promise.resolve({ title: title, fetch: () => fetch(client) });
}

function near(above, index) {
    return new Set(above.slice(Math.max(0, index - 1), index + 2));
}

function spread(items, above) {
    const left = [...items];
    const placed = [];
    while (left.length) {
        const index = placed.length;
        const pick = left.findIndex((item) => !near(above, index).has(item.Id));
        if (pick >= 0) {
            placed.push(left.splice(pick, 1)[0]);
            continue;
        }
        const swap = placed.findIndex((item, position) => !near(above, index).has(item.Id) && !near(above, position).has(left[0].Id));
        const item = left.shift();
        if (swap >= 0) {
            placed.push(placed[swap]);
            placed[swap] = item;
        }
    }
    return placed;
}

function random(slot) {
    return (client, context) => context.genres().then((found) => {
        const picked = found[slot];
        if (!picked) {
            context.settle[slot]([]);
            return null;
        }
        let ids = [];
        const above = slot ? context.rows[slot - 1] : Promise.resolve([]);
        return {
            title: picked.Name + " Movies",
            fetch: () => above.then((previous) => movies(client, picked, ids).then((items) => {
                const placed = spread(items, previous);
                ids = placed.map((item) => item.Id);
                context.settle[slot](ids);
                return placed;
            })).catch(() => {
                context.settle[slot]([]);
                return [];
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
        open: fixed("Latest Seasons", shows)
    },
    {
        card: tall,
        open: random(0)
    },
    {
        card: tall,
        open: random(1)
    },
    {
        card: tall,
        open: random(2)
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

function open(entry, client, context) {
    entry.row.open(client, context).then((opened) => {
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
    let pending = null;
    const settle = [];
    const context = {
        genres: () => {
            pending ??= genres(client, picks);
            return pending;
        },
        rows: Array.from({ length: picks }, () => new Promise((resolve) => settle.push(resolve))),
        settle: settle
    };
    entries.forEach((entry) => open(entry, client, context));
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
