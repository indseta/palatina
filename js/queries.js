import { shuffle } from "./shuffle.js";

const limit = 16;
const day = 86400000;

function get(client, path, query) {
    return client.getJSON(client.getUrl(path, query));
}

function base(client) {
    return {
        userId: client.getCurrentUserId(),
        Fields: "PrimaryImageAspectRatio,Path,MediaSourceCount",
        ImageTypeLimit: 1,
        EnableImageTypes: "Primary,Backdrop,Thumb",
        EnableTotalRecordCount: false
    };
}

function aired(item) {
    return !item.PremiereDate || Date.parse(item.PremiereDate) <= Date.now();
}

function time(value) {
    return value ? Date.parse(value) : 0;
}

export function ordered(client, ids) {
    if (!ids.length) {
        return Promise.resolve([]);
    }
    return get(client, "Items", {
        ...base(client),
        Ids: ids.join(",")
    }).then((result) => ids.map((id) => result.Items.find((item) => item.Id === id)).filter(Boolean));
}

export function sharp(client, ids) {
    return get(client, "Items", {
        userId: client.getCurrentUserId(),
        Ids: ids.join(","),
        is4K: true,
        EnableImages: false,
        EnableUserData: false,
        EnableTotalRecordCount: false
    }).then((result) => new Set(result.Items.map((item) => item.Id)));
}

function latest(entries) {
    const seen = new Set();
    return entries.sort((a, b) => b.at - a.at).filter((entry) => {
        const key = entry.item.SeriesId ?? entry.item.Id;
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    }).slice(0, limit).map((entry) => entry.item);
}

export function watching(client) {
    const cutoff = new Date(Date.now() - 365 * day).toISOString().slice(0, 10);
    const requests = [
        get(client, "UserItems/Resume", {
            ...base(client),
            Limit: 12,
            MediaTypes: "Video"
        }),
        get(client, "Shows/NextUp", {
            ...base(client),
            Limit: 24,
            NextUpDateCutoff: cutoff,
            EnableResumable: false,
            EnableRewatching: false
        }),
        get(client, "Items", {
            userId: client.getCurrentUserId(),
            IncludeItemTypes: "Episode",
            Recursive: true,
            Filters: "IsPlayed",
            SortBy: "DatePlayed",
            SortOrder: "Descending",
            Limit: 100,
            EnableImages: false,
            EnableTotalRecordCount: false
        })
    ];
    return Promise.all(requests).then(([resume, next, played]) => {
        const last = new Map();
        played.Items.forEach((episode) => {
            if (!last.has(episode.SeriesId)) {
                last.set(episode.SeriesId, time(episode.UserData?.LastPlayedDate));
            }
            return;
        });
        const started = resume.Items.map((item) => ({
            item: item,
            at: time(item.UserData?.LastPlayedDate)
        }));
        const upcoming = next.Items.map((item) => ({
            item: item,
            at: last.get(item.SeriesId) ?? 0
        }));
        return latest(started.concat(upcoming));
    });
}

export function released(client, count, extra) {
    return get(client, "Items", {
        ...base(client),
        IncludeItemTypes: "Movie",
        Recursive: true,
        SortBy: "PremiereDate,SortName",
        SortOrder: "Descending",
        Limit: count + 8,
        ...extra
    }).then((result) => result.Items.filter(aired).slice(0, count));
}

export function newest(client) {
    return released(client, limit, {});
}

export function shows(client) {
    return get(client, "Items", {
        userId: client.getCurrentUserId(),
        IncludeItemTypes: "Episode",
        Recursive: true,
        IsMissing: false,
        SortBy: "PremiereDate",
        SortOrder: "Descending",
        Limit: 300,
        EnableImages: false,
        EnableUserData: false,
        EnableTotalRecordCount: false
    }).then((result) => {
        const shown = new Set();
        const ids = result.Items.filter((episode) => aired(episode) && episode.SeriesId && episode.SeasonId).filter((episode) => {
            if (shown.has(episode.SeriesId)) {
                return false;
            }
            shown.add(episode.SeriesId);
            return true;
        }).map((episode) => episode.SeasonId).slice(0, limit);
        return ordered(client, ids);
    });
}

export function added(client, type) {
    const sort = type === "Series" ? "DateLastContentAdded,SortName" : "DateCreated,SortName";
    return get(client, "Items", {
        ...base(client),
        IncludeItemTypes: type,
        Recursive: true,
        SortBy: sort,
        SortOrder: "Descending",
        Limit: limit
    }).then((result) => result.Items);
}

export function genres(client, type, plenty) {
    const total = (item) => item[type + "Count"] ?? 0;
    return get(client, "Genres", {
        userId: client.getCurrentUserId(),
        IncludeItemTypes: type,
        Recursive: true,
        Fields: "ItemCounts",
        EnableTotalRecordCount: false
    }).then((result) => {
        const ranked = result.Items.filter(total).sort((a, b) => total(b) - total(a));
        return shuffle(ranked.filter((item) => total(item) >= plenty)).concat(ranked.filter((item) => total(item) < plenty));
    });
}

export function genre(client, type, picked) {
    return get(client, "Items", {
        ...base(client),
        IncludeItemTypes: type,
        Recursive: true,
        GenreIds: picked.Id,
        SortBy: "Random",
        Limit: limit
    }).then((result) => result.Items);
}

export function rated(client, type) {
    return get(client, "Items", {
        ...base(client),
        IncludeItemTypes: type,
        Recursive: true,
        Filters: "IsUnplayed",
        MinCommunityRating: 7,
        SortBy: "CommunityRating,SortName",
        SortOrder: "Descending",
        Limit: 40
    }).then((result) => shuffle(result.Items).slice(0, limit));
}

export function recent(client) {
    return get(client, "Items", {
        userId: client.getCurrentUserId(),
        IncludeItemTypes: "Movie,Episode",
        Recursive: true,
        Filters: "IsPlayed",
        SortBy: "DatePlayed",
        SortOrder: "Descending",
        Limit: 100,
        EnableImages: false,
        EnableTotalRecordCount: false
    }).then((result) => {
        const sources = new Map();
        result.Items.forEach((item) => {
            const id = item.SeriesId ?? item.Id;
            if (!sources.has(id)) {
                sources.set(id, {
                    id: id,
                    name: item.SeriesName ?? item.Name
                });
            }
            return;
        });
        return [...sources.values()].slice(0, 10);
    });
}

export function alike(client, id) {
    return get(client, "Items/" + id + "/Similar", {
        ...base(client),
        Limit: limit
    }).then((result) => result.Items.filter((item) => ["Movie", "Series"].includes(item.Type)));
}

export function seasons(client, series) {
    return get(client, "Shows/" + series + "/Seasons", {
        ...base(client),
        Fields: "ItemCounts,PrimaryImageAspectRatio,MediaSourceCount"
    }).then((result) => result.Items);
}

export function episodes(client, series, season) {
    return get(client, "Shows/" + series + "/Episodes", {
        ...base(client),
        seasonId: season
    }).then((result) => result.Items);
}
