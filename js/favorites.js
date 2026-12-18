import { onView } from "./router.js";

const types = "Movie,Series,Season,Episode,Video,MusicVideo,BoxSet,Playlist,MusicAlbum,Audio,Book,LiveTVChannel,PhotoAlbum,Photo";
const copy = {
    title: "No favorites yet",
    text: "Press the heart on any movie or show to keep it here."
};
const active = new WeakMap();
const checks = new WeakMap();

function count(client, path, query) {
    const url = client.getUrl(path, {
        userId: client.getCurrentUserId(),
        Limit: 1,
        ...query
    });
    return client.getJSON(url).then((result) => result?.TotalRecordCount ?? result?.Items?.length ?? 1).catch(() => 1);
}

function total(client) {
    const items = count(client, "Items", {
        Recursive: true,
        Filters: "IsFavorite",
        IncludeItemTypes: types,
        ExcludeLocationTypes: "Virtual"
    });
    const others = ["Persons", "Artists", "Studios"].map((path) => count(client, path, { isFavorite: true }));
    return Promise.all([items, ...others]).then((counts) => counts.reduce((sum, value) => sum + value, 0));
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

function english() {
    const lang = document.documentElement.lang.toLowerCase();
    return !lang || lang.startsWith("en");
}

function check(tab) {
    const shown = tab.classList.contains("is-active");
    if (active.get(tab) === shown) {
        return;
    }
    active.set(tab, shown);
    if (!shown || !english() || !window.ApiClient) {
        return;
    }
    const token = {};
    checks.set(tab, token);
    total(window.ApiClient).then((sum) => {
        const existing = tab.querySelector(":scope > .palatina-empty");
        if (checks.get(tab) !== token) {
            return;
        }
        if (sum === 0 && !existing) {
            tab.append(message());
        }
        if (sum > 0) {
            existing?.remove();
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
