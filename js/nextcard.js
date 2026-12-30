import { number, source } from "./cards.js";
import { onView } from "./router.js";
import { reveal } from "./skeleton.js";

const width = 160;
const kept = 10;
const watched = new WeakSet();
const recent = [];

function remember(client) {
    if (!client || watched.has(client)) {
        return;
    }
    watched.add(client);
    const ask = client.getItem;
    client.getItem = function (...details) {
        const answer = ask.apply(this, details);
        answer.then((item) => {
            recent.unshift(item);
            recent.length = Math.min(recent.length, kept);
            return;
        }).catch(() => null);
        return answer;
    };
    return;
}

function named(title) {
    return recent.find((item) => item?.Name && title.endsWith(item.Name) && title.startsWith(item.SeriesName ?? item.Name));
}

function piece(tag, name) {
    const element = document.createElement(tag);
    element.className = name;
    return element;
}

function picture(item) {
    const still = item.Type === "Episode" && item.ImageTags?.Primary;
    return still ? source(item, false) : source(item, true);
}

function thumb(item) {
    const client = window.ApiClient;
    const picked = picture(item);
    if (!picked) {
        return null;
    }
    const ratio = window.devicePixelRatio || 1;
    const frame = piece("div", "palatina-next-thumb");
    const cover = piece("div", "palatina-skeleton");
    const image = piece("img", "palatina-incoming");
    image.alt = "";
    image.src = client.getImageUrl(picked.id, {
        type: picked.type,
        fillHeight: Math.ceil(width * 9 / 16 * ratio),
        fillWidth: Math.ceil(width * ratio),
        quality: 96,
        tag: picked.tag
    });
    frame.append(image, cover);
    image.decode().then(() => reveal(cover, null, [image], () => cover.remove())).catch(() => frame.remove());
    return frame;
}

function arrange(panel) {
    const title = panel.querySelector(".upNextDialog-title");
    const info = panel.querySelector(".upNextDialog-mediainfo");
    const item = title && info && !panel.querySelector(".palatina-next") ? named(title.textContent) : null;
    if (!item) {
        return;
    }
    const card = piece("div", "palatina-next");
    const text = piece("div", "palatina-next-text");
    title.before(card);
    text.append(title, info);
    if (item.Type === "Episode" && item.SeriesName) {
        const episode = piece("div", "palatina-next-episode");
        title.textContent = item.SeriesName;
        episode.textContent = [number(item), item.Name].filter(Boolean).join(" - ");
        title.after(episode);
    }
    card.append(...[thumb(item), text].filter(Boolean));
    return;
}

function watch(view) {
    remember(window.ApiClient);
    const panel = view.querySelector(".upNextContainer");
    if (!panel || watched.has(panel)) {
        return;
    }
    watched.add(panel);
    new MutationObserver(() => arrange(panel)).observe(panel, { childList: true });
    return;
}

export function start() {
    onView("videoOsdPage", watch);
    return;
}
