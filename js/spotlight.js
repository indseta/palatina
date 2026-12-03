import { onView } from "./router.js";
import { released } from "./queries.js";
import { trimmed } from "./trim.js";

const pool = 20;
const count = 6;
const state = {
    hero: null,
    items: [],
    pool: "",
    index: 0
};

function shuffle(items) {
    return items.map((item) => ({ item: item, order: Math.random() })).sort((a, b) => a.order - b.order).map((entry) => entry.item);
}

function runtime(ticks) {
    const minutes = Math.round(ticks / 600000000);
    const hours = Math.floor(minutes / 60);
    if (!hours) {
        return minutes + "m";
    }
    return minutes % 60 ? hours + "h " + (minutes % 60) + "m" : hours + "h";
}

function facts(item) {
    const parts = [item.ProductionYear, (item.Genres ?? []).slice(0, 2).join(", "), item.Type === "Movie" && item.RunTimeTicks ? runtime(item.RunTimeTicks) : "", item.OfficialRating];
    return parts.filter(Boolean).map(String);
}

function art(client, item) {
    return {
        backdrop: client.getScaledImageUrl(item.Id, { type: "Backdrop", tag: item.BackdropImageTags[0], maxWidth: 1920, quality: 90 }),
        logo: item.ImageTags?.Logo ? client.getScaledImageUrl(item.Id, { type: "Logo", tag: item.ImageTags.Logo, maxWidth: 800, quality: 90 }) : ""
    };
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) {
        node.textContent = text;
    }
    return node;
}

function icon(name) {
    const node = element("span", "material-icons " + name);
    node.setAttribute("aria-hidden", "true");
    return node;
}

function title(entry) {
    const heading = element("h2", "palatina-spotlight-title");
    if (entry.art.logo) {
        const logo = element("img", "palatina-spotlight-logo");
        logo.alt = entry.item.Name;
        logo.style.visibility = "hidden";
        trimmed(entry.art.logo).then((result) => {
            if (result.width && result.height) {
                logo.width = result.width;
                logo.height = result.height;
            }
            logo.src = result.src;
            logo.style.visibility = "";
            return;
        });
        heading.append(logo);
    } else {
        heading.textContent = entry.item.Name;
    }
    return heading;
}

function meta(entry) {
    const line = element("div", "palatina-spotlight-meta");
    facts(entry.item).forEach((fact) => line.append(element("span", "", fact)));
    return line;
}

function play(entry) {
    const button = element("button", "palatina-spotlight-play itemAction");
    const item = entry.item;
    button.type = "button";
    Object.entries({
        action: "resume",
        id: item.Id,
        serverid: item.ServerId,
        type: item.Type,
        mediatype: item.MediaType ?? "",
        isfolder: String(Boolean(item.IsFolder)),
        positionticks: String(item.UserData?.PlaybackPositionTicks ?? 0)
    }).forEach(([key, value]) => button.setAttribute("data-" + key, value));
    button.append(icon("play_arrow"), element("span", "", "Play"));
    return button;
}

function body(entry) {
    const content = element("div", "palatina-spotlight-body");
    const actions = element("div", "palatina-spotlight-actions");
    actions.append(play(entry));
    content.append(title(entry), meta(entry));
    if (entry.item.Overview) {
        content.append(element("p", "palatina-spotlight-overview", entry.item.Overview));
    }
    content.append(actions);
    return content;
}

function show(index) {
    const hero = state.hero;
    const entry = state.items[index];
    state.index = index;
    hero.querySelectorAll(".palatina-spotlight-art").forEach((layer, position) => layer.classList.toggle("is-active", position === index));
    const dots = hero.querySelectorAll(".palatina-spotlight-pager > button");
    dots.forEach((dot) => dot.classList.remove("is-active"));
    hero.getBoundingClientRect();
    dots[index]?.classList.add("is-active");
    hero.querySelectorAll(".palatina-spotlight-body").forEach((node) => node.remove());
    hero.append(body(entry));
    return;
}

function advance(event) {
    if (event.target.matches(".palatina-spotlight-pager > .is-active .palatina-spotlight-fill") && state.items.length > 1) {
        show((state.index + 1) % state.items.length);
    }
    return;
}

function forward(button) {
    const host = document.querySelector("#indexPage .itemsContainer");
    if (!host) {
        return;
    }
    const proxy = button.cloneNode(false);
    proxy.hidden = true;
    host.append(proxy);
    proxy.click();
    proxy.remove();
    return;
}

function open(entry) {
    const link = element("a", "");
    link.href = "#/details?id=" + entry.item.Id + "&serverId=" + entry.item.ServerId;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    return;
}

function click(event) {
    const dot = event.target.closest(".palatina-spotlight-pager > button");
    if (dot) {
        show(Number(dot.dataset.index));
        return;
    }
    const button = event.target.closest(".palatina-spotlight-play");
    if (button) {
        event.preventDefault();
        forward(button);
        return;
    }
    const entry = state.items[state.index];
    if (entry && event.target.closest(".palatina-spotlight-body")) {
        open(entry);
    }
    return;
}

function build(entries) {
    const hero = element("section", "palatina-spotlight");
    const pager = element("div", "palatina-spotlight-pager");
    entries.forEach((entry, index) => {
        if (entry.art.logo) {
            trimmed(entry.art.logo);
        }
        const layer = element("div", "palatina-spotlight-art");
        layer.style.backgroundImage = "url(\"" + entry.art.backdrop + "\")";
        hero.append(layer);
        const dot = element("button", "");
        const track = element("span", "palatina-spotlight-track");
        track.append(element("span", "palatina-spotlight-fill"));
        dot.append(track);
        dot.type = "button";
        dot.dataset.index = String(index);
        dot.setAttribute("aria-label", entry.item.Name);
        pager.append(dot);
        return;
    });
    if (entries.length > 1) {
        hero.append(pager);
    }
    hero.addEventListener("click", click);
    hero.addEventListener("pointerover", hold);
    hero.addEventListener("pointerleave", hold);
    pager.addEventListener("animationend", advance);
    return hero;
}

function hold(event) {
    const over = event.type === "pointerover" && event.pointerType === "mouse" && Boolean(event.target.closest(".palatina-spotlight-body, .palatina-spotlight-pager"));
    event.currentTarget.classList.toggle("palatina-spotlight-hold", over);
    return;
}

function same(entries) {
    return entries.length === state.items.length && entries.every((entry, index) => entry.item.Id === state.items[index].item.Id);
}

function render(page, entries) {
    const tab = page.querySelector("#homeTab");
    if (!tab) {
        return;
    }
    if (!entries.length) {
        state.hero?.remove();
        state.hero = null;
        state.items = [];
        tab.classList.remove("palatina-spotlight-home");
        return;
    }
    if (state.hero?.isConnected && tab.contains(state.hero) && same(entries)) {
        show(state.index);
        return;
    }
    state.hero?.remove();
    state.items = entries;
    state.hero = build(entries);
    tab.prepend(state.hero);
    tab.classList.add("palatina-spotlight-home");
    show(0);
    return;
}

function load(page) {
    const client = window.ApiClient;
    if (!client) {
        return;
    }
    released(client, pool, { ImageTypes: "Backdrop", Fields: "Overview,Genres", EnableImageTypes: "Backdrop,Logo" }).then((result) => {
        const items = result.filter((item) => item.BackdropImageTags?.length);
        const key = items.map((item) => item.Id).join();
        if (key !== state.pool || !state.items.length) {
            state.pool = key;
            render(page, shuffle(items).slice(0, count).map((item) => ({ item: item, art: art(client, item) })));
            return;
        }
        render(page, state.items);
        return;
    }).catch(() => null);
    return;
}

export function start() {
    onView("indexPage", load);
    return;
}
