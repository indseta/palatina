const art = new Map();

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
    const screen = Object.values(screens).find((entry) => params(entry.hash).id === id);
    const backdrop = screen?.html.includes("class=\"backgroundContainer withBackdrop\"") ?? false;
    const primary = /<div[^>]*itemBackdrop[^>]*url\(/.test(screen?.html ?? "");
    return {
        Id: id,
        Type: screen?.kind,
        BackdropImageTags: backdrop ? ["sample"] : [],
        ImageTags: primary ? { Primary: "sample" } : {}
    };
}

function details(screen, id, serverId) {
    const html = screen.html;
    const backdrop = match(html, /class="backdropImage displayingBackdropImage" style="background-image: url\(&quot;([^&]+)&quot;\)/) || match(html, /id="itemBackdrop" class="itemBackdrop[^"]*" style="background-image: url\(&quot;([^&]+)&quot;\)/);
    const logo = match(html, /class="detailLogo[^"]*" style="[^"]*background-image: url\(&quot;([^&]+)&quot;\)/);
    const info = [...html.matchAll(/<div class="mediaInfoItem">([^<]+)<\/div>/g)].map((entry) => entry[1]);
    const length = info.find((entry) => /^\d+[hm]/.test(entry));
    art.set(id, { Backdrop: backdrop, Logo: logo });
    return {
        Id: id,
        ServerId: serverId,
        Name: text(match(html, /<h1 class="itemName[^"]*"><bdi>([\s\S]*?)<\/bdi>/)),
        Type: screen.kind,
        MediaType: screen.kind === "Movie" ? "Video" : "Unknown",
        IsFolder: screen.kind === "Series",
        ProductionYear: Number(match(info[0] ?? "", /^(\d{4})/)) || null,
        RunTimeTicks: length ? ticks(length) : null,
        OfficialRating: match(html, /mediaInfoOfficialRating">([^<]+)</),
        Overview: text(match(html, /<p class="overview[^"]*"><bdi>([\s\S]*?)<\/bdi><\/p>/)),
        Genres: [...html.matchAll(/href="#\/list\?genreId=[^"]*"[^>]*>([^<]+)<\/a>/g)].map((entry) => text(entry[1])),
        BackdropImageTags: backdrop ? ["sample"] : [],
        ImageTags: logo ? { Logo: "sample" } : {}
    };
}

function latest(screens, options) {
    const home = screens.home?.html ?? "";
    const serverId = match(home, /data-serverid="([^"]+)"/);
    const types = (options.IncludeItemTypes ?? "Movie,Series").split(",");
    const ids = [...new Set([...home.matchAll(/data-id="([^"]+)"/g)].map((entry) => entry[1]))];
    const found = ids.map((id) => ({ id: id, screen: screens["item-" + id] })).filter((entry) => entry.screen && types.includes(entry.screen.kind)).map((entry) => details(entry.screen, entry.id, serverId));
    const movies = found.filter((entry) => entry.Type === "Movie");
    const shows = found.filter((entry) => entry.Type !== "Movie");
    const mixed = [];
    for (let index = 0; index < Math.max(movies.length, shows.length); index += 1) {
        mixed.push(...[movies[index], shows[index]].filter(Boolean));
    }
    const dated = (options.SortBy ?? "").startsWith("PremiereDate") ? [...mixed].sort((a, b) => (b.ProductionYear ?? 0) - (a.ProductionYear ?? 0)) : mixed;
    const usable = dated.filter((entry) => entry.BackdropImageTags.length);
    return { Items: usable.slice(0, options.Limit ?? usable.length), TotalRecordCount: usable.length };
}

export function viewParams(screen) {
    return params(screen.hash);
}

export function serveItems(screens) {
    window.ApiClient = {
        getCurrentUserId: () => "sample",
        getItem: (user, id) => Promise.resolve(item(screens, id)),
        getItems: (user, options) => Promise.resolve(latest(screens, options ?? {})),
        getScaledImageUrl: (id, options) => art.get(id)?.[options.type] ?? ""
    };
    return;
}
