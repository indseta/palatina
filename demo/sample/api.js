import { backdropTag } from "./backdrop.js";

const art = new Map();
const posters = new Map();
const thumbs = new Map();
let catalog = null;

function params(hash) {
    return Object.fromEntries(new URLSearchParams(hash.split("?")[1] ?? ""));
}

function text(value) {
    return (value ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

function match(html, pattern) {
    return html.match(pattern)?.[1] ?? "";
}

function ticks(value) {
    const hours = Number(match(value, /(\d+)h/) || 0);
    const minutes = Number(match(value, /(\d+)m/) || 0);
    return (hours * 60 + minutes) * 600000000;
}

function item(screens, id) {
    catalog ??= build(screens);
    const screen = Object.values(screens).find((entry) => params(entry.hash).id === id);
    const backdrop = match(screen?.html ?? "", /class="backdropImage displayingBackdropImage" style="background-image: url\(&quot;([^&]+)&quot;\)/);
    if (backdrop && !art.has(id)) {
        art.set(id, { Backdrop: backdrop });
    }
    const primary = /<div[^>]*itemBackdrop[^>]*url\(/.test(screen?.html ?? "");
    return {
        Id: id,
        Name: catalog.all.get(id)?.Name,
        Type: screen?.kind,
        SeriesId: match(screen?.html ?? "", /class="parentName[^"]*"><bdi><a [^>]*data-id="([^"]+)"/) || undefined,
        BackdropImageTags: backdrop ? [backdropTag(backdrop)] : [],
        ImageTags: {
            ...(primary ? { Primary: "sample" } : {}),
            ...(art.get(id)?.Logo ? { Logo: "sample" } : {})
        }
    };
}

function details(screen, id, serverId) {
    const html = screen.html;
    const backdrop = match(html, /class="backdropImage displayingBackdropImage" style="background-image: url\(&quot;([^&]+)&quot;\)/) || match(html, /id="itemBackdrop" class="itemBackdrop[^"]*" style="background-image: url\(&quot;([^&]+)&quot;\)/);
    const logo = match(html, /class="detailLogo[^"]*" style="[^"]*background-image: url\(&quot;([^&]+)&quot;\)/);
    const info = [...html.matchAll(/<div class="mediaInfoItem">([^<]+)<\/div>/g)].map((entry) => entry[1]);
    const length = info.find((entry) => /^\d+[hm]/.test(entry));
    const ended = match(info[0] ?? "", /^\d{4} - (\d{4})$/);
    art.set(id, { Backdrop: backdrop, Logo: logo });
    return {
        Id: id,
        ServerId: serverId,
        Name: text(match(html, /<h1 class="itemName[^"]*"><bdi>([\s\S]*?)<\/bdi>/)),
        Type: screen.kind,
        MediaType: screen.kind === "Movie" ? "Video" : "Unknown",
        IsFolder: screen.kind === "Series",
        ProductionYear: Number(match(info[0] ?? "", /^(\d{4})/)) || null,
        Status: /Present/.test(info[0] ?? "") ? "Continuing" : "Ended",
        EndDate: ended ? new Date(Date.UTC(Number(ended), 6, 1)).toISOString() : null,
        RunTimeTicks: length ? ticks(length) : null,
        OfficialRating: match(html, /mediaInfoOfficialRating">([^<]+)</),
        Overview: text(match(html, /<p class="overview[^"]*"><bdi>([\s\S]*?)<\/bdi><\/p>/)),
        Genres: [...html.matchAll(/href="#\/list\?genreId=[^"]*"[^>]*>([^<]+)<\/a>/g)].map((entry) => text(entry[1])),
        BackdropImageTags: backdrop ? [backdropTag(backdrop)] : [],
        ImageTags: logo ? { Logo: "sample" } : {},
        UserData: {
            Played: false,
            IsFavorite: false,
            PlaybackPositionTicks: 0
        }
    };
}

function parse(html) {
    return new DOMParser().parseFromString(html ?? "", "text/html");
}

function image(card) {
    return match(card.querySelector(".cardImageContainer")?.getAttribute("style") ?? "", /url\("?([^")]+)"?\)/);
}

function section(home, title) {
    const heading = [...home.querySelectorAll(".sectionTitle")].find((node) => node.textContent.trim() === title);
    return [...(heading?.closest(".verticalSection")?.querySelectorAll(".card[data-id]") ?? [])];
}

function collect(documents) {
    documents.forEach((page) => page.querySelectorAll(".card[data-id]").forEach((card) => {
        const url = image(card);
        const store = card.classList.contains("overflowPortraitCard") || card.classList.contains("portraitCard") ? posters : thumbs;
        if (url && !store.has(card.dataset.id)) {
            store.set(card.dataset.id, url);
        }
        return;
    }));
    return;
}

function progress(card) {
    return Number(match(card.querySelector(".itemProgressBarForeground")?.getAttribute("style") ?? "", /width:\s*([\d.]+)%/)) || 0;
}

function started(card, index, found, serverId) {
    const user = {
        Played: false,
        IsFavorite: false,
        PlayedPercentage: progress(card),
        PlaybackPositionTicks: Number(card.dataset.positionticks ?? 0),
        LastPlayedDate: new Date(Date.UTC(2026, 10, 6, 20, 0) - index * 60000).toISOString()
    };
    const known = found.get(card.dataset.id);
    if (known) {
        const tags = thumbs.has(known.Id) ? { ...known.ImageTags, Thumb: "sample" } : known.ImageTags;
        return { ...known, ImageTags: tags, UserData: user };
    }
    const lines = [...card.querySelectorAll(".cardText a")];
    if (lines[0]?.dataset.id && thumbs.has(card.dataset.id) && !thumbs.has(lines[0].dataset.id)) {
        thumbs.set(lines[0].dataset.id, thumbs.get(card.dataset.id));
    }
    const episode = (lines[1]?.textContent ?? "").match(/^S(\d+):E(\d+) - (.*)$/);
    return {
        Id: card.dataset.id,
        ServerId: card.dataset.serverid ?? serverId,
        Name: episode?.[3] ?? card.querySelector(".cardImageContainer")?.getAttribute("aria-label") ?? "",
        Type: card.dataset.type,
        MediaType: card.dataset.mediatype,
        IsFolder: false,
        Path: card.dataset.path,
        SeriesName: lines[0]?.textContent ?? "",
        SeriesId: lines[0]?.dataset.id,
        ParentIndexNumber: episode ? Number(episode[1]) : undefined,
        IndexNumber: episode ? Number(episode[2]) : undefined,
        ImageTags: lines[0]?.dataset.id ? {} : { Thumb: "sample" },
        SeriesThumbImageTag: lines[0]?.dataset.id ? "sample" : undefined,
        UserData: user
    };
}

function seasons(screens, found, serverId) {
    return Object.values(screens).filter((screen) => screen.kind === "Series").flatMap((screen) => {
        const show = found.get(params(screen.hash).id);
        return [...parse(screen.html).querySelectorAll(".card[data-type='Season']")].map((card) => {
            const name = card.querySelector(".cardText-first")?.textContent.trim() ?? "";
            const entry = {
                Id: card.dataset.id,
                ServerId: card.dataset.serverid ?? serverId,
                Name: name,
                Type: "Season",
                MediaType: "Unknown",
                IsFolder: true,
                IndexNumber: Number(match(name, /(\d+)/)) || 0,
                SeriesId: show?.Id,
                SeriesName: show?.Name,
                ProductionYear: show?.ProductionYear,
                ImageTags: {},
                UserData: {
                    Played: false,
                    IsFavorite: false
                }
            };
            const url = image(card);
            if (url) {
                posters.set(entry.Id, url);
                entry.ImageTags.Primary = "sample";
                entry.PrimaryImageAspectRatio = 2 / 3;
            }
            return entry;
        });
    });
}

function episodes(screens, seasonId) {
    const screen = Object.values(screens).find((entry) => params(entry.hash).id === seasonId);
    const page = parse(screen?.html);
    const series = page.querySelector(".parentName a[data-id]");
    const season = Number(match(page.querySelector(".itemName")?.textContent ?? "", /(\d+)/)) || 0;
    return [...page.querySelectorAll("#listChildrenCollapsible .listItem[data-id]")].map((row) => {
        const name = row.querySelector(".listItemBodyText bdi")?.textContent.trim() ?? "";
        const parts = name.match(/^(\d+)\. (.*)$/);
        const url = match(row.querySelector(".listItemImage")?.getAttribute("style") ?? "", /url\("?([^")]+)"?\)/);
        if (url) {
            posters.set(row.dataset.id, url);
        }
        return {
            Id: row.dataset.id,
            ServerId: row.dataset.serverid,
            Name: parts?.[2] ?? name,
            Type: "Episode",
            MediaType: "Video",
            IsFolder: false,
            IndexNumber: parts ? Number(parts[1]) : undefined,
            ParentIndexNumber: season,
            SeasonId: seasonId,
            SeriesId: series?.dataset.id,
            SeriesName: series?.textContent.trim(),
            ImageTags: url ? { Primary: "sample" } : {},
            PrimaryImageAspectRatio: url ? 16 / 9 : undefined,
            UserData: {
                Played: row.querySelector("[data-played]")?.dataset.played === "true",
                IsFavorite: row.querySelector("[data-isfavorite]")?.dataset.isfavorite === "true",
                PlayedPercentage: progress(row),
                PlaybackPositionTicks: Number(row.dataset.positionticks ?? 0)
            }
        };
    });
}

function children(path, query, screens) {
    const [, id, kind] = path.match(/^Shows\/([^/]+)\/(Seasons|Episodes)$/) ?? [];
    if (kind === "Seasons") {
        return catalog.seasons.filter((entry) => entry.SeriesId === id);
    }
    if (kind === "Episodes") {
        return episodes(screens, query.seasonId);
    }
    const [, source] = path.match(/^Items\/([^/]+)\/Similar$/) ?? [];
    return source ? similar(source) : null;
}

function build(screens) {
    const home = parse(screens.home?.html);
    const serverId = home.querySelector(".card[data-serverid]")?.dataset.serverid ?? "";
    collect([home, parse(screens.movies?.html), parse(screens.tvshows?.html)]);
    const titles = Object.values(screens).filter((screen) => screen.kind === "Movie" || screen.kind === "Series").map((screen) => details(screen, params(screen.hash).id, serverId));
    titles.forEach((entry) => {
        if (posters.has(entry.Id)) {
            entry.ImageTags.Primary = "sample";
            entry.PrimaryImageAspectRatio = 2 / 3;
        }
        return;
    });
    const found = new Map(titles.map((entry) => [entry.Id, entry]));
    const resume = section(home, "Continue Watching").map((card, index) => started(card, index, found, serverId));
    resume.filter((entry) => found.has(entry.Id)).forEach((entry) => found.set(entry.Id, entry));
    const movies = titles.filter((entry) => entry.Type === "Movie").map((entry) => found.get(entry.Id));
    const series = titles.filter((entry) => entry.Type === "Series");
    const parts = seasons(screens, found, serverId);
    const shows = new Map(series.map((entry) => [entry.Id, entry]));
    const listed = parts.flatMap((part) => episodes(screens, part.Id)).map((entry) => ({
        ...entry,
        ProductionYear: shows.get(entry.SeriesId)?.ProductionYear,
        SeriesPrimaryImageTag: posters.has(entry.SeriesId) ? "sample" : undefined
    }));
    const persons = Object.values(screens).filter((screen) => screen.kind === "Person").map((screen) => {
        const entry = details(screen, params(screen.hash).id, serverId);
        const url = match(screen.html, /class="cardImageContainer coveredImage[^"]*" style="[^"]*background-image: url\(&quot;([^&]+)&quot;\)/);
        if (url) {
            posters.set(entry.Id, url);
            entry.ImageTags.Primary = "sample";
        }
        return entry;
    });
    const order = (cards, list) => {
        const ids = cards.map((card) => card.dataset.id);
        return [...list].sort((a, b) => (ids.includes(a.Id) ? ids.indexOf(a.Id) : ids.length) - (ids.includes(b.Id) ? ids.indexOf(b.Id) : ids.length));
    };
    return {
        resume: resume,
        movies: movies,
        series: series,
        seasons: parts,
        added: order(section(home, "Recently Added in Movies"), movies),
        shows: order(section(home, "Recently Added in Shows"), series),
        episodes: listed,
        persons: persons,
        all: new Map([...listed, ...resume, ...movies, ...series, ...parts].map((entry) => [entry.Id, entry]))
    };
}

function shuffle(list) {
    return list.map((entry) => ({ entry: entry, order: Math.random() })).sort((a, b) => a.order - b.order).map((pair) => pair.entry);
}

function newest(list) {
    return [...list].sort((a, b) => (b.ProductionYear ?? 0) - (a.ProductionYear ?? 0));
}

function searched(list, query) {
    const term = String(query.SearchTerm ?? "").toLowerCase();
    return list.filter((entry) => (entry.Name ?? "").toLowerCase().includes(term));
}

function items(query) {
    const types = (query.IncludeItemTypes ?? "Movie,Series").split(",");
    const sort = query.SortBy ?? "";
    if (query.Filters === "IsFavorite") {
        return [];
    }
    if (query.SearchTerm) {
        return searched([...catalog.movies, ...catalog.series, ...catalog.episodes], query).filter((entry) => types.includes(entry.Type));
    }
    if (sort.endsWith("Random") && types.includes("Series") && types.includes("Movie")) {
        return shuffle([...catalog.movies, ...catalog.series]);
    }
    if (query.Ids) {
        const found = query.Ids.split(",").map((id) => catalog.all.get(id)).filter(Boolean);
        return query.is4K ? found.filter((entry) => parseInt(entry.Id.slice(-1), 16) % 2 === 0) : found;
    }
    if (query.Filters === "IsPlayed" && types.includes("Movie")) {
        return shuffle([...catalog.movies, ...catalog.series]);
    }
    if (types.includes("Episode")) {
        const latest = [...catalog.seasons].sort((a, b) => (b.ProductionYear ?? 0) - (a.ProductionYear ?? 0) || b.IndexNumber - a.IndexNumber);
        return query.Filters === "IsPlayed" ? [] : latest.map((entry) => ({ Id: "episode-" + entry.Id, SeriesId: entry.SeriesId, SeasonId: entry.Id, Type: "Episode" }));
    }
    if (types.includes("Series") && !types.includes("Movie")) {
        const series = query.GenreIds ? catalog.series.filter((entry) => entry.Genres.includes(query.GenreIds)) : catalog.series;
        return sort.startsWith("DateLastContentAdded") ? catalog.shows : series;
    }
    const movies = query.GenreIds ? catalog.movies.filter((entry) => entry.Genres.includes(query.GenreIds)) : catalog.movies;
    const backdrop = query.ImageTypes === "Backdrop" ? movies.filter((entry) => entry.BackdropImageTags.length) : movies;
    if (sort.startsWith("PremiereDate")) {
        return newest(backdrop);
    }
    if (sort.startsWith("DateCreated")) {
        return catalog.added;
    }
    return sort === "Random" ? shuffle(backdrop) : backdrop;
}

function genres(query) {
    const shows = query.IncludeItemTypes === "Series";
    const counts = new Map();
    (shows ? catalog.series : catalog.movies).forEach((entry) => entry.Genres.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1)));
    return [...counts].map(([name, count]) => ({ Id: name, Name: name, Type: "Genre", [shows ? "SeriesCount" : "MovieCount"]: count }));
}

function similar(id) {
    const source = catalog.all.get(id);
    const list = source?.Type === "Series" ? catalog.series : catalog.movies;
    const shared = (entry) => entry.Genres.filter((name) => source?.Genres?.includes(name)).length;
    return shuffle(list).filter((entry) => entry.Id !== id && shared(entry)).sort((a, b) => shared(b) - shared(a));
}

function answer(path, query, screens) {
    catalog ??= build(screens);
    const routes = {
        "UserItems/Resume": () => catalog.resume,
        "Shows/NextUp": () => [],
        "Items": () => items(query),
        "Persons": () => (query.Filters === "IsFavorite" ? [] : searched(catalog.persons, query)),
        "Genres": () => genres(query)
    };
    const found = children(path, query, screens) ?? (routes[path] ?? (() => []))();
    const limited = query.Limit ? found.slice(0, Number(query.Limit)) : found;
    return {
        Items: structuredClone(limited),
        TotalRecordCount: found.length
    };
}

export function nextEpisode(screens) {
    catalog ??= build(screens);
    const resumed = catalog.resume.find((entry) => entry.Type === "Episode" && entry.SeriesName);
    const episode = catalog.episodes.find((entry) => entry.Id === resumed?.Id) ?? catalog.episodes.find((entry) => entry.SeriesId === resumed?.SeriesId && entry.ImageTags.Primary) ?? resumed;
    if (!episode) {
        return null;
    }
    return {
        ...episode,
        ParentLogoItemId: episode.SeriesId,
        ParentLogoImageTag: art.get(episode.SeriesId)?.Logo ? "sample" : undefined
    };
}

export function viewParams(screen) {
    return params(screen.hash);
}

function later(answer) {
    return new Promise((resolve) => setTimeout(() => resolve(answer()), 80 + Math.random() * 220));
}

function accounts(screens) {
    const html = screens.quickconnect?.html ?? "";
    const found = [...html.matchAll(/<option value="([^"]+)"[^>]*>\s*([^<]+?)\s*<\/option>/g)].map(([, id, name]) => ({
        Id: id,
        Name: name,
        Policy: {
            IsAdministrator: true,
            IsDisabled: false
        }
    }));
    return found.length ? found : [{
        Id: "sample",
        Name: "demo",
        Policy: {
            IsAdministrator: true,
            IsDisabled: false
        }
    }];
}

function authorize(url) {
    const code = new URLSearchParams(url.split("?")[1] ?? "").get("code") ?? "";
    return later(() => /^[0-9]{6,}$/.test(code)).then((valid) => (valid ? true : Promise.reject(new Error("Unknown Quick Connect code"))));
}

function scaled(url, tag) {
    return url && tag ? url + "#tag=" + tag : url;
}

function ancestors(screens, id) {
    const screen = item(screens, id)?.Type === "Movie" ? screens.movies : screens.tvshows;
    return [{
        Id: params(screen?.hash ?? "").topParentId ?? "",
        Type: "CollectionFolder"
    }];
}

export function serveItems(screens) {
    const users = accounts(screens);
    window.ApiClient = {
        getCurrentUserId: () => "sample",
        getCurrentUser: () => Promise.resolve(structuredClone(users[0])),
        getUsers: () => later(() => structuredClone(users)),
        ajax: (request) => (request.url.startsWith("QuickConnect/Authorize") ? authorize(request.url) : later(() => ({}))),
        getItem: (user, id) => Promise.resolve(id === nextEpisode(screens)?.Id ? { ...item(screens, id), ...structuredClone(nextEpisode(screens)) } : item(screens, id)),
        getAncestorItems: (id) => Promise.resolve(ancestors(screens, id)),
        getItems: (user, options) => later(() => answer("Items", options ?? {}, screens)),
        getUrl: (path, query) => path + "?" + new URLSearchParams(Object.entries(query ?? {}).map(([key, value]) => [key, String(value)])).toString(),
        getJSON: (url) => later(() => answer(url.split("?")[0], params(url), screens)),
        getImageUrl: (id, options) => (options.type === "Primary" ? posters.get(id) : thumbs.get(id) ?? art.get(id)?.Backdrop) ?? "",
        getScaledImageUrl: (id, options) => scaled(art.get(id)?.[options.type] ?? "", options.tag)
    };
    return;
}
