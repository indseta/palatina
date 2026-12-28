import { number } from "./cards.js";
import { lookup } from "./lookup.js";
import { onView } from "./router.js";
import { trimmed } from "./trim.js";

const patience = 1500;
const watched = {
    childList: true,
    characterData: true,
    subtree: true
};
const state = {
    label: null,
    observer: null,
    ticket: 0,
    timer: 0
};

function piece(tag, name) {
    const element = document.createElement(tag);
    element.className = name;
    return element;
}

function address(item) {
    const own = item.Type === "Episode" ? null : item.ImageTags?.Logo;
    const tag = own ?? item.ParentLogoImageTag;
    const id = own ? item.Id : item.ParentLogoItemId;
    if (!tag || !id) {
        return "";
    }
    return window.ApiClient.getScaledImageUrl(id, {
        type: "Logo",
        tag: tag,
        maxWidth: 800,
        quality: 90
    });
}

function share(part, total) {
    return part / total * 100 + "%";
}

function framed(result, name) {
    const frame = piece("span", "palatina-title-logo");
    const image = piece("img", "");
    const core = result.core;
    frame.style.setProperty("--palatina-logo-ratio", core.width / core.height);
    image.alt = name;
    image.src = result.src;
    image.style.left = share(-core.left, core.width);
    image.style.top = share(-core.top, core.height);
    image.style.width = share(result.width, core.width);
    image.style.height = share(result.height, core.height);
    frame.append(image);
    return image.decode().then(() => frame);
}

function clear(label) {
    label.parentElement?.querySelectorAll(".palatina-title").forEach((element) => element.remove());
    label.classList.remove("palatina-title-waiting", "palatina-title-replaced");
    return;
}

function place(label, item, frame) {
    const title = piece("div", "palatina-title");
    title.append(frame);
    if (item.Type === "Episode") {
        const episode = piece("span", "palatina-title-episode");
        episode.textContent = [number(item), item.Name].filter(Boolean).join(" - ");
        title.append(episode);
    }
    clear(label);
    label.classList.add("palatina-title-replaced");
    label.after(title);
    return;
}

function dress(label, item, ticket) {
    const name = item.SeriesName ?? item.Name;
    const url = name && label.textContent.startsWith(name) ? address(item) : "";
    if (!url) {
        clear(label);
        return;
    }
    trimmed(url).then((result) => {
        if (!result.width || !result.height) {
            throw new Error("logo");
        }
        return framed(result, name);
    }).then((frame) => {
        if (ticket === state.ticket) {
            place(label, item, frame);
        }
        return;
    }).catch(() => {
        if (ticket === state.ticket) {
            clear(label);
        }
        return;
    });
    return;
}

function update() {
    const label = state.label;
    const id = document.querySelector("#videoOsdPage:not(.hide) .btnUserRating")?.getAttribute("data-id");
    const ticket = state.ticket += 1;
    clearTimeout(state.timer);
    clear(label);
    if (!label.textContent || !id || !window.ApiClient) {
        return;
    }
    label.classList.add("palatina-title-waiting");
    state.timer = setTimeout(() => label.classList.remove("palatina-title-waiting"), patience);
    lookup(window.ApiClient, id, (item) => {
        if (ticket === state.ticket) {
            dress(label, item, ticket);
        }
        return;
    });
    return;
}

function watch() {
    const label = document.querySelector(".videoOsd-appBar > .MuiTypography-root");
    if (!label || label === state.label) {
        return;
    }
    state.observer?.disconnect();
    state.label = label;
    state.observer = new MutationObserver(update);
    state.observer.observe(label, watched);
    update();
    return;
}

export function start() {
    onView("videoOsdPage", watch);
    return;
}
