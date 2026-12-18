import { escape } from "./cards.js";
import { english } from "./language.js";
import { close, intercept, popup } from "./popup.js";

const links = "a[href^='#/search']";
const pause = 300;
const limit = 100;
const suggestions = 10;
const copy = {
    search: "Search",
    close: "Close",
    suggestions: "Suggestions",
    empty: "Sorry! No results found for \"{0}\""
};
const titles = {
    Movie: "Movies",
    Series: "Shows",
    Episode: "Episodes",
    Person: "People",
    Playlist: "Playlists",
    MusicAlbum: "Albums",
    Audio: "Songs",
    TvChannel: "Channels",
    PhotoAlbum: "Photo Albums",
    Photo: "Photos",
    AudioBook: "Audiobooks",
    Book: "Books",
    BoxSet: "Collections"
};
const order = ["Movie", "Series", "Episode", "Person", "Playlist", "MusicAlbum", "Audio", "TvChannel", "PhotoAlbum", "Photo", "AudioBook", "Book", "BoxSet"];
const kinds = {
    movies: ["Movie"],
    tvshows: ["Series", "Episode"],
    music: ["Playlist", "MusicAlbum", "Audio"]
};
const state = {
    ticket: 0,
    timer: 0,
    user: null
};

function get(client, path, query) {
    return client.getJSON(client.getUrl(path, query)).then((result) => result?.Items ?? []);
}

function viewer(client) {
    state.user ??= client.getCurrentUser().catch(() => null);
    return state.user;
}

function scope(link) {
    const query = new URLSearchParams(link.getAttribute("href").split("?")[1] ?? "");
    return {
        parentId: query.get("parentId") || query.get("topParentId") || undefined,
        collectionType: query.get("collectionType") || undefined
    };
}

function shared(client, area) {
    const query = {
        userId: client.getCurrentUserId(),
        Fields: "PrimaryImageAspectRatio",
        ImageTypeLimit: 1,
        EnableImageTypes: "Primary",
        EnableTotalRecordCount: false
    };
    if (area.parentId) {
        query.ParentId = area.parentId;
    }
    return query;
}

function items(client, term, area) {
    const types = kinds[area.collectionType] ?? order.filter((type) => type !== "Person");
    return viewer(client).then((user) => {
        const query = {
            ...shared(client, area),
            SearchTerm: term,
            IncludeItemTypes: types.join(","),
            Recursive: true,
            Limit: limit
        };
        if (types.includes("Episode") && !user?.Configuration?.DisplayMissingEpisodes) {
            query.IsMissing = false;
        }
        return get(client, "Items", query);
    });
}

function people(client, term, area) {
    if (area.collectionType && !["movies", "tvshows"].includes(area.collectionType)) {
        return Promise.resolve([]);
    }
    const query = {
        ...shared(client, {}),
        SearchTerm: term,
        ExcludePersonTypes: "Artist,AlbumArtist",
        Limit: limit
    };
    return get(client, "Persons", query).then((list) => list.map((entry) => ({
        ...entry,
        Type: "Person"
    })));
}

function suggest(client, area) {
    const query = {
        ...shared(client, area),
        SortBy: "IsFavoriteOrLiked,Random",
        IncludeItemTypes: "Movie,Series,MusicArtist",
        Recursive: true,
        Limit: suggestions
    };
    return get(client, "Items", query);
}

function picture(client, item) {
    const own = item.ImageTags?.Primary;
    const id = own ? item.Id : item.SeriesId;
    const tag = own ?? item.SeriesPrimaryImageTag;
    if (!id || !tag) {
        return "";
    }
    const ratio = window.devicePixelRatio || 1;
    return client.getImageUrl(id, {
        type: "Primary",
        fillHeight: Math.ceil(60 * ratio),
        fillWidth: Math.ceil(40 * ratio),
        quality: 96,
        tag: tag
    });
}

function names(item) {
    if (item.Type !== "Episode") {
        return {
            title: item.Name ?? "",
            subtitle: item.ProductionYear ? String(item.ProductionYear) : ""
        };
    }
    const numbered = typeof item.ParentIndexNumber === "number" && typeof item.IndexNumber === "number";
    const prefix = numbered ? "S" + item.ParentIndexNumber + ":E" + item.IndexNumber : "";
    return {
        title: item.SeriesName ?? item.Name ?? "",
        subtitle: [prefix, item.Name].filter(Boolean).join(" · ")
    };
}

function row(client, item) {
    const url = picture(client, item);
    const { title, subtitle } = names(item);
    const image = url ? "<img src=\"" + escape(url) + "\" alt=\"\" loading=\"lazy\" decoding=\"async\">" : "";
    const second = subtitle ? "<span class=\"palatina-search-subtitle\">" + escape(subtitle) + "</span>" : "";
    return "<a class=\"palatina-search-row\" href=\"#/details?id=" + escape(item.Id) + "&amp;serverId=" + escape(item.ServerId ?? client.serverId?.() ?? "") + "\"><span class=\"palatina-search-image\">" + image + "</span><span class=\"palatina-search-names\"><span class=\"palatina-search-title\">" + escape(title) + "</span>" + second + "</span></a>";
}

function section(client, heading, list) {
    return "<section class=\"palatina-search-section\"><h3 class=\"palatina-search-heading\">" + escape(heading) + "</h3>" + list.map((item) => row(client, item)).join("") + "</section>";
}

function results(client, list) {
    return order.map((type) => [type, list.filter((item) => item.Type === type)]).filter(([, found]) => found.length).map(([type, found]) => section(client, titles[type], found)).join("");
}

function fill(area, html) {
    area.innerHTML = html;
    area.scrollTop = 0;
    area.querySelectorAll("img").forEach((image) => {
        const shown = () => {
            image.classList.add("palatina-search-loaded");
            return;
        };
        if (image.complete && image.naturalWidth) {
            shown();
            return;
        }
        image.addEventListener("load", shown, { once: true });
        return;
    });
    return;
}

function run(dialog, area) {
    const client = window.ApiClient;
    const field = dialog.querySelector(".palatina-search-field");
    const term = field.value.trim();
    const ticket = ++state.ticket;
    const box = dialog.querySelector(".palatina-search-results");
    const lists = term ? Promise.all([items(client, term, area), people(client, term, area)]).then(([found, persons]) => [...found, ...persons]) : suggest(client, area);
    lists.catch(() => []).then((list) => {
        if (ticket !== state.ticket || !box.isConnected) {
            return;
        }
        if (!term) {
            fill(box, list.length ? section(client, copy.suggestions, list) : "");
            return;
        }
        fill(box, list.length ? results(client, list) : "<p class=\"palatina-search-empty\">" + escape(copy.empty.replace("{0}", term)) + "</p>");
        return;
    });
    return;
}

function markup() {
    return "<div class=\"palatina-search-bar\"><div class=\"searchFieldsInner palatina-search-input\"><span class=\"searchfields-icon material-icons search\" aria-hidden=\"true\"></span><input class=\"searchfields-txtSearch emby-input palatina-search-field\" type=\"text\" placeholder=\"" + copy.search + "\" aria-label=\"" + copy.search + "\" autocomplete=\"off\" spellcheck=\"false\" maxlength=\"40\"></div>"
        + "<button type=\"button\" class=\"paper-icon-button-light palatina-popup-close\" title=\"" + copy.close + "\" aria-label=\"" + copy.close + "\"><span class=\"material-icons close\" aria-hidden=\"true\"></span></button></div>"
        + "<div class=\"palatina-search-results palatina-popup-scroll\"></div>";
}

function open(link) {
    const area = scope(link);
    const dialog = popup("search", copy.search, markup());
    const field = dialog.querySelector(".palatina-search-field");
    field.addEventListener("input", () => {
        clearTimeout(state.timer);
        state.timer = setTimeout(() => run(dialog, area), pause);
        return;
    });
    dialog.querySelector(".palatina-search-results").addEventListener("click", (event) => {
        if (event.target.closest(".palatina-search-row")) {
            close();
        }
        return;
    });
    field.focus({ preventScroll: true });
    run(dialog, area);
    return;
}

function click(event) {
    if (!english()) {
        return;
    }
    const link = intercept(event, links);
    if (link) {
        open(link);
    }
    return;
}

export function start() {
    window.addEventListener("click", click, true);
    return;
}
