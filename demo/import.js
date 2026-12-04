import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const [source, media] = process.argv.slice(2);
const library = JSON.parse(await readFile(source, "utf8"));
const cast = 4;
const featured = {
    movies: 1,
    shows: 1
};
const subtitle = "1\n00:00:01,000 --> 00:00:05,000\nThe harbor lights are out.\n\n2\n00:00:06,000 --> 00:00:10,000\nThen we sail by the stars.\n";
const resumed = new Set(library.resume);

function escape(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safe(name) {
    return name.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
}

function tag(name, value) {
    return value === undefined || value === null || value === "" ? "" : "<" + name + ">" + escape(value) + "</" + name + ">";
}

function day(value) {
    return value ? value.slice(0, 10) : "";
}

function ids(item) {
    return Object.entries(item.ProviderIds ?? {}).map(([type, value]) => "<uniqueid type=\"" + escape(type.toLowerCase()) + "\">" + escape(value) + "</uniqueid>").join("");
}

function people(item, keep) {
    if (!keep) {
        return "";
    }
    const actors = item.People.filter((person) => person.Type === "Actor").slice(0, cast);
    const directors = item.People.filter((person) => person.Type === "Director").slice(0, 1);
    return actors.map((person, index) => "<actor>" + tag("name", person.Name) + tag("role", person.Role) + "<type>Actor</type>" + tag("sortorder", index) + "</actor>").join("") + directors.map((person) => tag("director", person.Name)).join("");
}

function common(item) {
    return tag("title", item.Name) + tag("year", item.ProductionYear) + tag("premiered", day(item.PremiereDate)) + tag("plot", item.Overview) + tag("tagline", item.Taglines?.[0]) + tag("mpaa", item.OfficialRating) + tag("rating", item.CommunityRating) + tag("criticrating", item.CriticRating) + (item.Genres ?? []).map((genre) => tag("genre", genre)).join("") + (item.Studios ?? []).map((studio) => tag("studio", studio.Name)).join("") + (item.Tags ?? []).map((name) => tag("tag", name)).join("") + ids(item);
}

async function image(id, type, path) {
    const data = library.images[id + "/" + type];
    if (!data) {
        return;
    }
    const [head, body] = data.split(",");
    const extension = head.includes("png") ? ".png" : ".jpg";
    await writeFile(path + extension, Buffer.from(body, "base64"));
    return;
}

async function art(item, folder) {
    await image(item.Id, "Primary", folder + "/poster");
    await image(item.Id, "Backdrop", folder + "/fanart");
    await image(item.Id, "Logo", folder + "/logo");
    await image(item.Id, "Thumb", folder + "/landscape");
    return;
}

async function clip(file, base) {
    await copyFile(media + "/" + file, base + ".webm");
    await writeFile(base + ".en.srt", subtitle);
    await writeFile(base + ".no.srt", subtitle);
    return;
}

async function movie(item, keep) {
    const name = safe(item.Name) + " (" + item.ProductionYear + ")";
    const folder = media + "/Movies/" + name;
    await mkdir(folder, { recursive: true });
    await clip(".clip.webm", folder + "/" + name);
    await writeFile(folder + "/movie.nfo", "<movie>" + common(item) + people(item, keep) + "</movie>\n");
    await art(item, folder);
    return;
}

function episodes(season, latest) {
    return season.Episodes.filter((episode, index) => index < (latest ? 1 : 2) || (!latest && resumed.has(episode.Id)));
}

function seasons(show) {
    const watched = show.Seasons.filter((season) => season.Episodes.some((episode) => resumed.has(episode.Id)));
    const latest = show.Seasons.at(-1);
    return [...new Set([...watched, latest])].map((season) => ({ season: season, latest: season === latest && !watched.includes(season) }));
}

async function show(item, keep) {
    const folder = media + "/Shows/" + safe(item.Name);
    await mkdir(folder, { recursive: true });
    await writeFile(folder + "/tvshow.nfo", "<tvshow>" + common(item) + tag("status", item.Status) + tag("enddate", day(item.EndDate)) + people(item, keep) + "</tvshow>\n");
    await art(item, folder);
    for (const entry of seasons(item)) {
        const season = entry.season;
        const number = String(season.IndexNumber ?? 0).padStart(2, "0");
        const path = folder + "/Season " + number;
        await mkdir(path, { recursive: true });
        await writeFile(path + "/season.nfo", "<season>" + tag("title", season.Name) + tag("seasonnumber", season.IndexNumber) + tag("plot", season.Overview) + tag("premiered", day(season.PremiereDate)) + "</season>\n");
        await image(season.Id, "Primary", path + "/poster");
        for (const episode of episodes(season, entry.latest)) {
            const base = path + "/" + safe(item.Name) + " S" + number + "E" + String(episode.IndexNumber).padStart(2, "0");
            await clip(".clip.webm", base);
            await writeFile(base + ".nfo", "<episodedetails>" + tag("title", episode.Name) + tag("season", season.IndexNumber) + tag("episode", episode.IndexNumber) + tag("aired", day(episode.PremiereDate)) + tag("plot", episode.Overview) + tag("mpaa", episode.OfficialRating) + tag("rating", episode.CommunityRating) + "</episodedetails>\n");
            await image(episode.Id, "Primary", base + "-thumb");
        }
    }
    return;
}

for (const [index, item] of library.movies.entries()) {
    await movie(item, index < featured.movies);
}
for (const [index, item] of library.shows.entries()) {
    await show(item, index < featured.shows);
}
console.log("imported", library.movies.length, "movies and", library.shows.length, "shows");
