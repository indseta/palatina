import { onView } from "./router.js";
import { cards, escape, placeholders } from "./cards.js";
import { fill } from "./shelf.js";
import { reveal } from "./skeleton.js";
import { added, newest, ordered, shows, watching } from "./queries.js";
import { picks, suggestions } from "./suggestions.js";
import { stamped, stamps } from "./uhd.js";

const wide = {
    shape: "overflowBackdrop",
    thumb: true,
    uhd: stamped
};
const tall = {
    shape: "overflowPortrait",
    thumb: false,
    uhd: stamped
};
const memory = "palatina-empty-rows";
const mounted = new WeakMap();

function remembered() {
    try {
        return new Set(JSON.parse(localStorage.getItem(memory) ?? "[]"));
    } catch {
        return new Set();
    }
}

function remember(index, empty) {
    const found = remembered();
    if (empty) {
        found.add(index);
    } else {
        found.delete(index);
    }
    try {
        localStorage.setItem(memory, JSON.stringify([...found]));
    } catch {
        return;
    }
    return;
}

function fixed(fetch) {
    return (client, context, title) => Promise.resolve({
        title: title,
        fetch: () => fetch(client)
    });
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

function suggested(slot) {
    return (client, context) => context.picked(slot).then((picked) => {
        if (!picked) {
            context.settle[slot]([]);
            return null;
        }
        let ids = [];
        const above = slot ? context.rows[slot - 1] : Promise.resolve([]);
        const load = (previous) => {
            if (ids.length) {
                return ordered(client, ids);
            }
            return picked.load().then((items) => spread(items, previous));
        };
        return {
            title: picked.title,
            fetch: () => above.then(load).then((items) => {
                ids = items.map((item) => item.Id);
                context.settle[slot](ids);
                return items;
            }).catch(() => {
                context.settle[slot]([]);
                return [];
            })
        };
    });
}

const rows = [
    {
        card: wide,
        title: "Continue Watching",
        open: fixed(watching)
    },
    {
        card: tall,
        title: "Latest Movies",
        open: fixed(newest)
    },
    {
        card: tall,
        title: "Latest Seasons",
        open: fixed(shows)
    },
    ...Array.from({ length: picks }, (_, slot) => ({
        card: tall,
        open: suggested(slot)
    })),
    {
        card: tall,
        title: "Recently Added Movies",
        open: fixed((client) => added(client, "Movie"))
    },
    {
        card: tall,
        title: "Recently Added Shows",
        open: fixed((client) => added(client, "Series"))
    }
];

function heading(title) {
    if (title) {
        return escape(title);
    }
    return "<span class=\"palatina-skeleton-heading\" data-palatina-frame><span class=\"palatina-skeleton palatina-skeleton-title\"></span></span>";
}

export function frame(title, card) {
    return "<div class=\"sectionTitleContainer sectionTitleContainer-cards padded-left\"><h2 class=\"sectionTitle sectionTitle-cards\">" + heading(title) + "</h2></div><div is=\"emby-scroller\" class=\"padded-top-focusscale padded-bottom-focusscale\" data-centerfocus=\"true\"><div is=\"emby-itemscontainer\" class=\"itemsContainer scrollSlider focuscontainer-x\" data-monitor=\"videoplayback,markplayed\">" + placeholders(card, card.thumb ? 8 : 12) + "</div></div>";
}

function name(section, title) {
    const holder = section.querySelector(".palatina-skeleton-heading");
    if (!holder) {
        return;
    }
    const text = document.createElement("span");
    text.textContent = title;
    holder.prepend(text);
    reveal(holder.querySelector(".palatina-skeleton-title"), null, [text], () => holder.replaceWith(title));
    return;
}

function wake(entry, client) {
    if (!entry.opened) {
        return;
    }
    const fetch = () => entry.opened.fetch().then((items) => {
        remember(entry.index, !items.length);
        stamps(client, entry.section, items);
        return items;
    });
    fill(entry.section, fetch, (items) => cards(client, items, entry.row.card));
    return;
}

function open(entry, client, context) {
    entry.row.open(client, context, entry.row.title).then((opened) => {
        if (!opened) {
            entry.section.classList.add("hide");
            remember(entry.index, true);
            return;
        }
        entry.opened = opened;
        if (!entry.row.title) {
            name(entry.section, opened.title);
        }
        wake(entry, client);
        return;
    }).catch(() => null);
    return;
}

function build(tab, client) {
    const host = document.createElement("div");
    host.className = "palatina-sections";
    const empty = remembered();
    const entries = rows.map((row, index) => {
        const section = document.createElement("div");
        section.className = "verticalSection section" + index + (empty.has(index) ? " hide" : "");
        section.innerHTML = frame(row.title, row.card);
        host.append(section);
        return {
            row: row,
            index: index,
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
    mounted.set(tab, entries);
    let pending = null;
    const settle = [];
    const context = {
        picked: (slot) => {
            pending ??= suggestions(client);
            return pending[slot];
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
