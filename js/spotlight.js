import { draw } from "./curtain.js";
import { deal } from "./deck.js";
import { element } from "./element.js";
import { onView } from "./router.js";
import { released } from "./queries.js";
import { shuffle } from "./shuffle.js";
import { trimmed } from "./trim.js";
import { cover as shroud } from "./mirror.js";
import { paint, track } from "./overscroll.js";
import { reveal as unveil, seen } from "./skeleton.js";

const pool = 20;
const count = 6;
const patience = 10000;
const backdrops = new Map();
const state = {
    hero: null,
    items: [],
    pool: "",
    index: 0,
    turn: 0,
    depth: 1,
    layer: null,
    missed: 0,
    retry: 0,
    starting: false
};

function decode(url) {
    if (!backdrops.has(url)) {
        const image = new Image();
        image.alt = "";
        image.src = url;
        backdrops.set(url, image);
    }
    return backdrops.get(url).decode().catch((error) => {
        backdrops.delete(url);
        throw error;
    });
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
    const parts = [item.ProductionYear, (item.Genres ?? []).slice(0, 2).join(", "), item.Type === "Movie" && item.RunTimeTicks ? runtime(item.RunTimeTicks) : ""];
    return parts.filter(Boolean).map(String);
}

function scene(client, item, index) {
    return client.getScaledImageUrl(item.Id, {
        type: "Backdrop",
        index: index,
        tag: item.BackdropImageTags[index],
        maxWidth: 1920,
        quality: 90
    });
}

function art(client, item) {
    const order = deal(item.BackdropImageTags.length);
    return {
        order: order,
        backdrop: scene(client, item, order[0]),
        logo: item.ImageTags?.Logo ? client.getScaledImageUrl(item.Id, {
            type: "Logo",
            tag: item.ImageTags.Logo,
            maxWidth: 800,
            quality: 90
        }) : ""
    };
}

function renew(entry) {
    const art = entry.art;
    if (art.order.length < 2) {
        return;
    }
    backdrops.delete(art.backdrop);
    art.order.push(art.order.shift());
    art.backdrop = scene(window.ApiClient, entry.item, art.order[0]);
    return;
}

function icon(name) {
    const node = element("span", "material-icons " + name);
    node.setAttribute("aria-hidden", "true");
    return node;
}

function title(entry) {
    const heading = element("h2", "palatina-spotlight-title");
    if (!entry.art.logo) {
        heading.textContent = entry.item.Name;
        return {
            node: heading,
            ready: Promise.resolve()
        };
    }
    const logo = element("img", "palatina-spotlight-logo");
    logo.alt = entry.item.Name;
    heading.append(logo);
    const ready = trimmed(entry.art.logo).then((result) => {
        if (result.width && result.height) {
            logo.width = result.width;
            logo.height = result.height;
        }
        logo.src = result.src;
        return logo.decode().catch(() => null);
    });
    return {
        node: heading,
        ready: ready
    };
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
    const heading = title(entry);
    actions.append(play(entry));
    content.append(heading.node, meta(entry));
    if (entry.item.Overview) {
        content.append(element("p", "palatina-spotlight-overview", entry.item.Overview));
    }
    content.append(actions);
    return {
        node: content,
        ready: heading.ready
    };
}

function reveal(hero, index) {
    const layer = hero.querySelectorAll(".palatina-spotlight-art")[index];
    if (!layer || layer === state.layer) {
        return;
    }
    if (layer.classList.contains("is-shown")) {
        layer.classList.remove("is-shown");
        getComputedStyle(layer).opacity;
    }
    const url = state.items[index].art.backdrop;
    layer.setAttribute("data-url", url);
    layer.replaceChildren(backdrops.get(url));
    state.depth += 1;
    layer.style.zIndex = String(state.depth);
    layer.classList.add("is-shown");
    state.layer = layer;
    return;
}

function ahead(entry) {
    decode(entry.art.backdrop).catch(() => null);
    if (entry.art.logo) {
        trimmed(entry.art.logo);
    }
    return;
}

function leave(node) {
    node.classList.add("is-leaving");
    node.addEventListener("animationend", (event) => {
        if (event.target === node) {
            node.remove();
        }
        return;
    });
    return;
}

function lift(hero, node) {
    const veil = hero.querySelector(":scope > .palatina-spotlight-veil:not([data-leaving])");
    if (!veil) {
        return;
    }
    veil.dataset.leaving = "true";
    node.classList.add("is-instant");
    getComputedStyle(state.layer).opacity;
    hero.classList.remove("palatina-spotlight-cold");
    unveil(veil, null, [], () => veil.remove());
    return;
}

function swap(hero, index, node) {
    if (state.layer && state.index !== index) {
        renew(state.items[state.index]);
    }
    state.index = index;
    const cold = Boolean(hero.querySelector(":scope > .palatina-spotlight-veil:not([data-leaving])"));
    hero.classList.toggle("palatina-spotlight-cold", cold);
    paint(backdrops.get(state.items[index].art.backdrop));
    reveal(hero, index);
    const dots = hero.querySelectorAll(".palatina-spotlight-pager > button");
    dots.forEach((dot) => dot.classList.remove("is-active"));
    hero.getBoundingClientRect();
    dots[index]?.classList.add("is-active");
    hero.querySelectorAll(".palatina-spotlight-body:not(.is-leaving)").forEach(leave);
    hero.append(node);
    if (cold) {
        lift(hero, node);
    }
    ahead(state.items[(index + 1) % state.items.length]);
    return;
}

function skip(index) {
    state.missed += 1;
    const pause = state.missed % state.items.length ? 0 : patience;
    state.retry = setTimeout(show, pause, (index + 1) % state.items.length);
    return;
}

function show(index) {
    const hero = state.hero;
    const entry = state.items[index];
    const next = body(entry);
    clearTimeout(state.retry);
    state.turn += 1;
    const turn = state.turn;
    Promise.all([decode(entry.art.backdrop), next.ready]).then(() => {
        if (turn === state.turn && hero.isConnected) {
            state.missed = 0;
            swap(hero, index, next.node);
        }
        return;
    }).catch(() => {
        if (turn === state.turn && hero.isConnected) {
            skip(index);
        }
        return;
    });
    return;
}

function settle(event) {
    if (event.target !== state.layer || event.propertyName !== "opacity") {
        return;
    }
    event.currentTarget.querySelectorAll(".palatina-spotlight-art").forEach((layer) => {
        if (layer !== state.layer) {
            layer.classList.remove("is-shown");
            layer.style.zIndex = "";
        }
        return;
    });
    state.layer.style.zIndex = "1";
    state.depth = 1;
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

function resume(button) {
    const client = window.ApiClient;
    if (state.starting) {
        return;
    }
    state.starting = true;
    draw();
    client.getItem(client.getCurrentUserId(), button.dataset.id).then((item) => {
        button.dataset.positionticks = String(item.UserData?.PlaybackPositionTicks ?? 0);
        return;
    }).catch(() => null).finally(() => {
        state.starting = false;
        forward(button);
        return;
    });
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
        resume(button);
        return;
    }
    const entry = state.items[state.index];
    if (entry && event.target.closest(".palatina-spotlight-body")) {
        open(entry);
    }
    return;
}

function veil() {
    const cover = element("div", "palatina-spotlight-veil");
    const lines = element("div", "palatina-spotlight-lines");
    cover.setAttribute("data-palatina-frame", "");
    ["is-logo", "is-meta", "", "", "is-short", "is-play"].forEach((kind) => lines.append(element("span", "palatina-skeleton palatina-spotlight-bar " + kind)));
    cover.append(element("div", "palatina-skeleton palatina-spotlight-surface"), lines);
    return cover;
}

function waiting(tab) {
    return Boolean(state.hero?.isConnected && tab.contains(state.hero) && state.hero.classList.contains("is-waiting"));
}

function placeholder(page) {
    const tab = page.querySelector("#homeTab");
    if (!tab || (state.hero?.isConnected && tab.contains(state.hero))) {
        return;
    }
    const hero = element("section", "palatina-spotlight is-waiting");
    hero.setAttribute("data-palatina-clock", "");
    const cover = veil();
    hero.append(cover);
    seen(cover);
    tab.prepend(hero);
    tab.classList.add("palatina-spotlight-home");
    state.hero = hero;
    track(hero);
    shroud(hero);
    return;
}

function build(entries, host) {
    const hero = host ?? element("section", "palatina-spotlight");
    const arts = element("div", "palatina-spotlight-arts");
    const pager = element("div", "palatina-spotlight-pager");
    hero.classList.remove("is-waiting");
    hero.prepend(arts);
    entries.forEach((entry, index) => {
        arts.append(element("div", "palatina-spotlight-art"));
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
    hero.addEventListener("transitionend", settle);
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
        track(null);
        return;
    }
    const host = waiting(tab) ? state.hero : null;
    if (!host && state.hero?.isConnected && tab.contains(state.hero) && same(entries)) {
        show(state.index);
        return;
    }
    if (!host) {
        state.hero?.remove();
    }
    state.items = entries;
    state.layer = null;
    state.depth = 1;
    state.hero = build(entries, host);
    if (!host) {
        tab.prepend(state.hero);
    }
    tab.classList.add("palatina-spotlight-home");
    track(state.hero);
    show(0);
    return;
}

function load(page) {
    const client = window.ApiClient;
    if (!client) {
        return;
    }
    placeholder(page);
    released(client, pool, {
        ImageTypes: "Backdrop",
        Fields: "Overview,Genres",
        EnableImageTypes: "Backdrop,Logo",
        ImageTypeLimit: 20
    }).then((result) => {
        const items = result.filter((item) => item.BackdropImageTags?.length);
        const key = items.map((item) => item.Id).join();
        if (key !== state.pool || !state.items.length) {
            state.pool = key;
            render(page, shuffle(items).slice(0, count).map((item) => ({
                item: item,
                art: art(client, item)
            })));
            return;
        }
        render(page, state.items);
        return;
    }).catch(() => render(page, []));
    return;
}

export function start() {
    onView("indexPage", load);
    return;
}
