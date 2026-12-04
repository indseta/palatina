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

function ordered(client, ids) {
    if (!ids.length) {
        return Promise.resolve([]);
    }
    return get(client, "Items", {
        ...base(client),
        Ids: ids.join(",")
    }).then((result) => ids.map((id) => result.Items.find((item) => item.Id === id)).filter(Boolean));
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

export function genres(client, count) {
    return get(client, "Genres", {
        userId: client.getCurrentUserId(),
        IncludeItemTypes: "Movie",
        Recursive: true,
        Fields: "ItemCounts",
        EnableTotalRecordCount: false
    }).then((result) => {
        const ranked = result.Items.filter((item) => item.MovieCount).sort((a, b) => b.MovieCount - a.MovieCount);
        const full = shuffle(ranked.filter((item) => item.MovieCount >= 8));
        return full.concat(ranked.filter((item) => item.MovieCount < 8)).slice(0, count);
    });
}

export function movies(client, picked, ids) {
    if (ids.length) {
        return ordered(client, ids);
    }
    return get(client, "Items", {
        ...base(client),
        IncludeItemTypes: "Movie",
        Recursive: true,
        GenreIds: picked.Id,
        SortBy: "Random",
        Limit: limit
    }).then((result) => result.Items);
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
