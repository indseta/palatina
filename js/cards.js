const aspects = {
    overflowBackdrop: 16 / 9,
    overflowPortrait: 2 / 3
};
const icons = {
    Movie: "movie",
    Episode: "tv",
    Series: "tv"
};
const button = "cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light";

export function escape(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function layout() {
    const root = document.documentElement.classList;
    if (root.contains("layout-tv")) {
        return "tv";
    }
    return root.contains("layout-mobile") ? "mobile" : "desktop";
}

function route(id, serverId) {
    return "#/details?id=" + id + "&serverId=" + serverId;
}

function share(shape) {
    const screen = Math.floor(window.innerWidth / 100) * 100;
    if (shape === "overflowBackdrop") {
        return screen * (screen >= 770 ? 0.38 : 0.72);
    }
    if (screen >= 1200) {
        return screen * 0.175;
    }
    return screen * (screen >= 760 ? 0.23 : 0.42);
}

function source(item, thumb) {
    const candidates = thumb ? [
        [item.ImageTags?.Thumb, item.Id, "Thumb"],
        [item.SeriesThumbImageTag, item.SeriesId, "Thumb"],
        [item.ParentThumbImageTag, item.ParentThumbItemId, "Thumb"],
        [item.BackdropImageTags?.[0], item.Id, "Backdrop"],
        [item.Type === "Episode" ? item.ParentBackdropImageTags?.[0] : null, item.ParentBackdropItemId, "Backdrop"],
        [item.ImageTags?.Primary, item.Id, "Primary"]
    ] : [
        [item.ImageTags?.Primary, item.Id, "Primary"],
        [item.SeriesPrimaryImageTag, item.SeriesId, "Primary"],
        [item.ParentPrimaryImageTag, item.ParentPrimaryImageItemId, "Primary"],
        [item.BackdropImageTags?.[0], item.Id, "Backdrop"],
        [item.ImageTags?.Thumb, item.Id, "Thumb"]
    ];
    const found = candidates.find(([tag, id]) => tag && id);
    if (!found) {
        return null;
    }
    return {
        tag: found[0],
        id: found[1],
        type: found[2]
    };
}

function image(client, item, options) {
    const picked = source(item, options.thumb);
    if (!picked) {
        return null;
    }
    const aspect = aspects[options.shape];
    const width = share(options.shape);
    const ratio = window.devicePixelRatio || 1;
    const url = client.getImageUrl(picked.id, { type: picked.type, fillHeight: Math.ceil(width / aspect * ratio), fillWidth: Math.ceil(width * ratio), quality: 96, tag: picked.tag });
    const shaped = item.PrimaryImageAspectRatio;
    return {
        url: url,
        blurhash: item.ImageBlurHashes?.[picked.type]?.[picked.tag],
        cover: picked.type === "Primary" && Boolean(shaped) && Math.abs(shaped - aspect) / aspect <= 0.2,
        titled: picked.type === "Thumb" && (item.Type !== "Episode" || picked.id !== item.Id)
    };
}

function tint(name) {
    const text = String(name ?? "");
    const code = String(text.slice(Math.floor(text.length / 2)).charCodeAt(0) || 0);
    const sum = [...code].reduce((total, digit) => total + Number(digit), 0);
    return "defaultCardBackground defaultCardBackground" + (Number(String(sum).slice(-1)) % 5 + 1);
}

function title(item) {
    const name = item.Name ?? "";
    if (item.Type !== "Episode") {
        return name;
    }
    if (item.ParentIndexNumber === 0) {
        return "Special - " + name;
    }
    if (typeof item.IndexNumber !== "number" || typeof item.ParentIndexNumber !== "number") {
        return name;
    }
    const number = "S" + item.ParentIndexNumber + ":E" + item.IndexNumber + (item.IndexNumberEnd ? "-" + item.IndexNumberEnd : "");
    return name ? number + " - " + name : number;
}

function year(item) {
    const start = item.ProductionYear ? String(item.ProductionYear) : "";
    if (item.Type !== "Series") {
        return start;
    }
    if (item.Status === "Continuing") {
        return start + " - Present";
    }
    if (item.EndDate && start) {
        const end = String(new Date(item.EndDate).getFullYear());
        return end === start ? start : start + " - " + end;
    }
    return start;
}

function left(item) {
    const total = item.RunTimeTicks ?? 0;
    const position = item.UserData?.PlaybackPositionTicks ?? 0;
    if (!total || !position || position >= total) {
        return "";
    }
    const minutes = Math.max(1, Math.round((total - position) / 600000000));
    const hours = Math.floor(minutes / 60);
    if (!hours) {
        return minutes + "m left";
    }
    return minutes % 60 ? hours + "h " + (minutes % 60) + "m left" : hours + "h left";
}

function link(target, text) {
    const label = escape(text);
    return "<a href=\"" + route(target.Id, target.ServerId) + "\" data-id=\"" + target.Id + "\" data-serverid=\"" + target.ServerId + "\" data-type=\"" + target.Type + "\" data-mediatype=\"undefined\" data-channelid=\"undefined\" data-isfolder=\"" + target.IsFolder + "\" class=\"itemAction textActionButton\" title=\"" + label + "\" data-action=\"link\">" + label + "</a>";
}

function caption(item) {
    const text = item.Type === "Episode" ? link({ Id: item.Id, ServerId: item.ServerId, Type: item.Type, IsFolder: item.IsFolder }, title(item)) : left(item) || year(item);
    return "<div class=\"cardText cardTextCentered cardText-secondary\"><bdi>" + text + "</bdi></div><div class=\"cardText cardTextCentered\">&nbsp;</div>";
}

function lines(item, options, titled) {
    if (titled) {
        return caption(item);
    }
    const texts = [];
    if (options.parent && (item.Type === "Episode" || item.Type === "Season") && item.SeriesName) {
        texts.push(item.SeriesId ? link({ Id: item.SeriesId, ServerId: item.ServerId, Type: "Series", IsFolder: true }, item.SeriesName) : escape(item.SeriesName));
    }
    texts.push(link({ Id: item.Id, ServerId: item.ServerId, Type: item.Type, IsFolder: item.IsFolder }, title(item)));
    texts.push(year(item));
    const shown = texts.filter(Boolean).slice(0, 2);
    const html = shown.map((text, index) => "<div class=\"cardText cardTextCentered " + (index ? "cardText-secondary" : "cardText-first") + "\"><bdi>" + text + "</bdi></div>");
    const filler = Array.from({ length: 2 - shown.length }, () => "<div class=\"cardText cardTextCentered\">&nbsp;</div>");
    return html.concat(filler).join("");
}

function markable(item) {
    return item.MediaType === "Video" || item.Type === "Series" || item.Type === "Season";
}

function indicators(item) {
    const data = item.UserData ?? {};
    const parts = [];
    if (item.Type === "Episode" && item.LocationType === "Virtual") {
        parts.push(item.PremiereDate && Date.parse(item.PremiereDate) > Date.now() ? "<div class=\"unairedIndicator\">Unaired</div>" : "<div class=\"missingIndicator\">Missing</div>");
    }
    if (markable(item) && data.UnplayedItemCount) {
        parts.push("<div class=\"countIndicator indicator\">" + (data.UnplayedItemCount >= 100 ? "99+" : data.UnplayedItemCount) + "</div>");
    } else if (markable(item) && (data.Played || data.PlayedPercentage >= 100)) {
        parts.push("<div class=\"playedIndicator indicator\"><span class=\"material-icons indicatorIcon check\" aria-hidden=\"true\"></span></div>");
    }
    return parts.length ? "<div class=\"cardIndicators\">" + parts.join("") + "</div>" : "";
}

function footer(item) {
    const percent = item.UserData?.PlayedPercentage;
    const parts = [];
    if (item.MediaType === "Video" && percent && percent < 100) {
        parts.push("<div class=\"innerCardFooter fullInnerCardFooter innerCardFooterClear\"><div class=\"itemProgressBar\"><div class=\"itemProgressBarForeground\" style=\"width:" + percent + "%;\"></div></div></div>");
    }
    if (item.MediaSourceCount > 1) {
        parts.push("<div class=\"mediaSourceIndicator\">" + item.MediaSourceCount + "</div>");
    }
    return parts.join("");
}

function hover(item) {
    const data = item.UserData ?? {};
    const play = "<button is=\"paper-icon-button-light\" class=\"" + button + " cardOverlayFab-primary\" data-action=\"resume\" title=\"Play\"><span class=\"material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover play_arrow\" aria-hidden=\"true\"></span></button>";
    const played = markable(item) ? "<button is=\"emby-playstatebutton\" type=\"button\" data-action=\"none\" class=\"" + button + "\" data-id=\"" + item.Id + "\" data-serverid=\"" + item.ServerId + "\" data-itemtype=\"" + item.Type + "\" data-played=\"" + data.Played + "\"><span class=\"material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover check\" aria-hidden=\"true\"></span></button>" : "";
    const rated = item.UserData ? "<button is=\"emby-ratingbutton\" type=\"button\" data-action=\"none\" class=\"" + button + "\" data-id=\"" + item.Id + "\" data-serverid=\"" + item.ServerId + "\" data-itemtype=\"" + item.Type + "\" data-likes=\"" + (data.Likes ?? "") + "\" data-isfavorite=\"" + data.IsFavorite + "\"><span class=\"material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover favorite\" aria-hidden=\"true\"></span></button>" : "";
    const more = "<button is=\"paper-icon-button-light\" class=\"" + button + "\" data-action=\"menu\" title=\"More\"><span class=\"material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover more_vert\" aria-hidden=\"true\"></span></button>";
    return "<div class=\"cardOverlayContainer itemAction\" data-action=\"link\">" + play + "<div class=\"cardOverlayButton-br flex\">" + played + rated + more + "</div></div>";
}

function corner(item) {
    if (item.LocationType === "Virtual" && item.MediaType) {
        return "";
    }
    return "<button is=\"paper-icon-button-light\" class=\"cardOverlayButton cardOverlayButton-br itemAction\" data-action=\"play\" title=\"Play\"><span class=\"material-icons cardOverlayButtonIcon play_arrow\" aria-hidden=\"true\"></span></button>";
}

function attributes(item, index) {
    const name = item.SortName || item.Name || "";
    const pairs = [
        ["index", index],
        ["isfolder", item.IsFolder || false],
        ["serverid", item.ServerId],
        ["id", item.Id],
        ["type", item.Type],
        ["mediatype", item.MediaType],
        ["path", item.Path ? escape(item.Path) : ""],
        ["positionticks", item.UserData?.PlaybackPositionTicks || ""],
        ["context", "home"],
        ["prefix", escape(name.slice(0, 3).toUpperCase())]
    ];
    return pairs.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([key, value]) => " data-" + key + "=\"" + value + "\"").join("");
}

function card(client, item, index, options) {
    const mode = layout();
    const art = image(client, item, options);
    const icon = "<span class=\"cardImageIcon material-icons " + (icons[item.Type] ?? "folder") + "\" aria-hidden=\"true\"></span>";
    const classes = ["card", options.shape + "Card", mode === "desktop" ? "card-hoverable" : "", mode === "tv" ? "show-focus" : "", "card-withuserdata"].filter(Boolean).join(" ");
    const label = " aria-label=\"" + escape(item.Name) + "\" role=\"img\"";
    const open = "<a href=\"" + route(item.Id, item.ServerId) + "\" data-action=\"link\" class=\"cardImageContainer" + (art?.cover ? " coveredImage" : "") + (art ? "" : " " + tint(item.Name)) + " cardContent itemAction" + (art ? " lazy\" data-src=\"" + art.url + "\"" + (art.blurhash ? " data-blurhash=\"" + art.blurhash + "\"" : "") : "\"") + label + ">";
    const inner = indicators(item) + (art ? "" : icon) + footer(item);
    const overlay = (mode === "mobile" ? corner(item) : "") + (mode === "desktop" ? hover(item) : "");
    return "<div" + attributes(item, String(index)) + " class=\"" + classes + "\"><div class=\"cardBox cardBox-bottompadded\"><div class=\"cardScalable\"><div class=\"cardPadder cardPadder-" + options.shape + "\">" + (art ? icon : "") + "</div>" + open + inner + "</a>" + overlay + "</div>" + lines(item, options, Boolean(art?.titled)) + "</div></div>";
}

export function cards(client, items, options) {
    return items.map((item, index) => card(client, item, index, options)).join("");
}
