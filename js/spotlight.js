import { onView } from "./router.js";
import { released } from "./queries.js";
import { trimmed } from "./trim.js";

const pool = 20;
const count = 6;
const limit = 1500;
const backdrops = new Map();
const wide = window.matchMedia("(width > 50em)");
const samples = 256;
const rows = 4;
const columns = 32;
const state = {
    hero: null,
    items: [],
    pool: "",
    index: 0,
    turn: 0,
    depth: 1,
    layer: null
};

function wait(time) {
    return new Promise((resolve) => setTimeout(resolve, time));
}

function decode(url) {
    if (!backdrops.has(url)) {
        const image = new Image();
        image.src = url;
        backdrops.set(url, image);
    }
    return backdrops.get(url).decode().catch(() => null);
}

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

function sample(context, hero, width) {
    if (!wide.matches) {
        return;
    }
    const channel = getComputedStyle(document.documentElement).getPropertyValue("--palatina-color-background-channel").trim();
    const rtl = getComputedStyle(hero).direction === "rtl";
    const gradient = context.createLinearGradient(rtl ? width : 0, 0, rtl ? 0 : width, 0);
    gradient.addColorStop(0, "rgb(" + channel + " / 85%)");
    gradient.addColorStop(0.32, "rgb(" + channel + " / 55%)");
    gradient.addColorStop(0.62, "rgb(" + channel + " / 0%)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, rows);
    return;
}

function blend(data, from, to) {
    const sum = [0, 0, 0];
    for (let row = 0; row < rows; row += 1) {
        for (let column = from; column < to; column += 1) {
            const offset = (row * samples + column) * 4;
            sum[0] += data[offset];
            sum[1] += data[offset + 1];
            sum[2] += data[offset + 2];
        }
    }
    return sum.map((value) => Math.round(value / ((to - from) * rows)));
}

function shade(image, hero) {
    const width = hero.clientWidth;
    const height = hero.clientHeight;
    if (!image?.naturalWidth || !width || !height) {
        return null;
    }
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = samples;
    canvas.height = rows;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingQuality = "high";
    context.drawImage(image, (image.naturalWidth * scale - width) / 2 / scale, (image.naturalHeight * scale - height) / 4 / scale, width / scale, 8 / scale, 0, 0, samples, rows);
    sample(context, hero, samples);
    try {
        const data = context.getImageData(0, 0, samples, rows).data;
        const strip = new ImageData(columns, 1);
        const step = samples / columns;
        for (let column = 0; column < columns; column += 1) {
            strip.data.set([...blend(data, column * step, (column + 1) * step), 255], column * 4);
        }
        canvas.width = columns;
        canvas.height = 1;
        context.putImageData(strip, 0, 0);
        return {
            color: "rgb(" + blend(data, 0, samples).join(" ") + ")",
            strip: canvas.toDataURL()
        };
    } catch {
        return null;
    }
}

function edge(hero, entry) {
    const root = document.documentElement;
    const result = shade(backdrops.get(entry.art.backdrop), hero);
    const glow = hero.querySelector(".palatina-spotlight-glow");
    if (glow) {
        glow.style.backgroundImage = result ? "url(\"" + result.strip + "\")" : "";
    }
    if (result) {
        root.style.setProperty("--palatina-spotlight-edge", result.color);
    } else {
        root.style.removeProperty("--palatina-spotlight-edge");
    }
    return;
}

function top() {
    const hero = state.hero;
    document.documentElement.classList.toggle("palatina-spotlight-top", Boolean(hero?.isConnected && hero.offsetParent && window.scrollY <= 0));
    return;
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
    state.depth += 1;
    layer.style.zIndex = String(state.depth);
    layer.classList.add("is-shown");
    state.layer = layer;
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

function swap(hero, index, node) {
    state.index = index;
    reveal(hero, index);
    edge(hero, state.items[index]);
    const dots = hero.querySelectorAll(".palatina-spotlight-pager > button");
    dots.forEach((dot) => dot.classList.remove("is-active"));
    hero.getBoundingClientRect();
    dots[index]?.classList.add("is-active");
    hero.querySelectorAll(".palatina-spotlight-body:not(.is-leaving)").forEach(leave);
    hero.append(node);
    return;
}

function show(index) {
    const hero = state.hero;
    const entry = state.items[index];
    const next = body(entry);
    state.turn += 1;
    const turn = state.turn;
    Promise.race([Promise.all([decode(entry.art.backdrop), next.ready]), wait(limit)]).then(() => {
        if (turn === state.turn && hero.isConnected) {
            swap(hero, index, next.node);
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
    const arts = element("div", "palatina-spotlight-arts");
    const pager = element("div", "palatina-spotlight-pager");
    hero.append(element("div", "palatina-spotlight-glow"), arts);
    entries.forEach((entry, index) => {
        if (entry.art.logo) {
            trimmed(entry.art.logo);
        }
        const layer = element("div", "palatina-spotlight-art");
        layer.style.backgroundImage = "url(\"" + entry.art.backdrop + "\")";
        arts.append(layer);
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
        top();
        return;
    }
    if (state.hero?.isConnected && tab.contains(state.hero) && same(entries)) {
        show(state.index);
        return;
    }
    state.hero?.remove();
    state.items = entries;
    state.layer = null;
    state.depth = 1;
    state.hero = build(entries);
    tab.prepend(state.hero);
    tab.classList.add("palatina-spotlight-home");
    top();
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
    document.addEventListener("viewshow", top);
    ["scroll", "wheel", "touchstart"].forEach((type) => window.addEventListener(type, top, { passive: true }));
    return;
}
