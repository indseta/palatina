import { onView } from "./router.js";
import { frame } from "./sections.js";
import { reveal } from "./skeleton.js";

const kinds = ["Movie", "Series", "Season", "Episode", "Video", "MusicVideo", "BoxSet", "Playlist", "MusicAlbum", "Audio", "Book", "LiveTVChannel", "PhotoAlbum", "Photo"];
const lists = [
    ["Persons", { Filters: "IsFavorite" }],
    ["Artists", { Filters: "IsFavorite" }],
    ["Studios", { isFavorite: true }]
];
const shelf = {
    shape: "overflowPortrait",
    thumb: false,
    parent: false
};
const rows = 2;
const patience = 4000;
const copy = {
    title: "No favorites yet",
    text: "Press the heart on any movie or show to keep it here."
};
const active = new WeakMap();
const checks = new WeakMap();

function count(client, path, query) {
    const url = client.getUrl(path, {
        userId: client.getCurrentUserId(),
        Recursive: true,
        ExcludeLocationTypes: "Virtual",
        EnableImages: false,
        EnableUserData: false,
        Limit: 1,
        ...query
    });
    return client.getJSON(url).then((result) => result?.TotalRecordCount ?? result?.Items?.length ?? 1).catch(() => 1);
}

function tally(client) {
    const items = kinds.map((kind) => count(client, "Items", {
        Filters: "IsFavorite",
        IncludeItemTypes: kind,
        CollapseBoxSetItems: false
    }));
    const others = lists.map(([path, query]) => count(client, path, query));
    return Promise.all([...items, ...others]).then((counts) => counts.filter((value) => value > 0).length);
}

function message() {
    const box = document.createElement("div");
    const title = document.createElement("h2");
    const text = document.createElement("p");
    box.className = "palatina-empty";
    title.className = "palatina-empty-title";
    title.textContent = copy.title;
    text.className = "palatina-empty-text";
    text.textContent = copy.text;
    box.append(title, text);
    return box;
}

function skeleton() {
    const box = document.createElement("div");
    box.className = "palatina-favorites-skeleton";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = ("<div class=\"verticalSection\">" + frame(null, shelf) + "</div>").repeat(rows);
    return box;
}

function english() {
    const lang = document.documentElement.lang.toLowerCase();
    return !lang || lang.startsWith("en");
}

function shown(tab) {
    return tab.querySelectorAll(":scope > .sections > .verticalSection:not(.hide)").length;
}

function hold(tab) {
    if (tab.querySelector(":scope > .palatina-favorites-skeleton")) {
        return;
    }
    tab.classList.add("palatina-favorites-loading");
    tab.prepend(skeleton());
    return;
}

function release(tab, contents) {
    const box = tab.querySelector(":scope > .palatina-favorites-skeleton");
    if (!box) {
        return;
    }
    reveal(box, null, contents, () => {
        box.remove();
        tab.classList.remove("palatina-favorites-loading");
        return;
    });
    return;
}

function arrive(tab, want, done) {
    const host = tab.querySelector(":scope > .sections");
    if (!host || shown(tab) >= want) {
        done();
        return;
    }
    const finish = () => {
        observer.disconnect();
        clearTimeout(timer);
        done();
        return;
    };
    const observer = new MutationObserver(() => {
        if (shown(tab) >= want) {
            finish();
        }
        return;
    });
    const timer = setTimeout(finish, patience);
    observer.observe(host, {
        attributes: true,
        attributeFilter: ["class"],
        childList: true,
        subtree: true
    });
    return;
}

function settle(tab, want, token) {
    const existing = tab.querySelector(":scope > .palatina-empty");
    if (want === 0) {
        if (english() && !existing) {
            tab.append(message());
        }
        release(tab, []);
        return;
    }
    existing?.remove();
    arrive(tab, want, () => {
        if (checks.get(tab) === token) {
            release(tab, [tab.querySelector(":scope > .sections")].filter(Boolean));
        }
        return;
    });
    return;
}

function check(tab) {
    const visible = tab.classList.contains("is-active");
    if (active.get(tab) === visible) {
        return;
    }
    active.set(tab, visible);
    if (!visible || !window.ApiClient) {
        return;
    }
    const token = {};
    checks.set(tab, token);
    if (!shown(tab) && !tab.querySelector(":scope > .palatina-empty")) {
        hold(tab);
    }
    tally(window.ApiClient).then((want) => {
        if (checks.get(tab) === token) {
            settle(tab, want, token);
        }
        return;
    });
    return;
}

function watch(page) {
    const tab = page.querySelector("#favoritesTab");
    if (!tab) {
        return;
    }
    if (!active.has(tab)) {
        new MutationObserver(() => check(tab)).observe(tab, {
            attributes: true,
            attributeFilter: ["class"]
        });
    }
    active.delete(tab);
    check(tab);
    return;
}

export function start() {
    onView("indexPage", watch);
    return;
}
