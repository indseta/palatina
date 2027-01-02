const brand = "Jellyfin";
const tint = "#000000";
const size = 512;
const plain = ["image/png", "image/jpeg"];
const stock = {
    icon: /\/favicon\.[\da-f]+\.ico$/,
    touch: /\/touchicon\.[\da-f]+\.png$/
};
const state = {
    name: brand,
    source: null,
    touch: null,
    art: null,
    manifest: null
};

function element(selector, tag, attributes) {
    const found = document.head.querySelector(selector);
    if (found) {
        return found;
    }
    const made = document.createElement(tag);
    Object.entries(attributes).forEach(([key, value]) => made.setAttribute(key, value));
    document.head.append(made);
    return made;
}

function meta(name) {
    return element("meta[name='" + name + "']", "meta", { name });
}

function own(link, pattern) {
    return Boolean(link.href) && link.href !== state.touch && !pattern.test(new URL(link.href).pathname);
}

function width(link) {
    return Math.max(0, ...[...link.sizes].map((value) => (value === "any" ? Infinity : parseInt(value, 10) || 0)));
}

function source() {
    const touches = [...document.head.querySelectorAll("link[rel~='apple-touch-icon']")].filter((link) => own(link, stock.touch));
    const icons = [...document.head.querySelectorAll("link[rel~='icon']")].filter((link) => own(link, stock.icon));
    const best = (links) => links.toSorted((first, second) => width(second) - width(first))[0]?.href;
    return best(touches) ?? best(icons) ?? null;
}

async function draw(blob) {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.src = url;
    await image.decode().finally(() => URL.revokeObjectURL(url));
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const scale = size / Math.max(image.naturalWidth || size, image.naturalHeight || size);
    const wide = (image.naturalWidth || size) * scale;
    const high = (image.naturalHeight || size) * scale;
    context.fillStyle = tint;
    context.fillRect(0, 0, size, size);
    context.drawImage(image, (size - wide) / 2, (size - high) / 2, wide, high);
    return canvas.toDataURL("image/png");
}

async function render(href) {
    const response = await fetch(href);
    if (!response.ok) {
        throw new Error("icon " + response.status);
    }
    const blob = await response.blob();
    const art = await draw(blob);
    return {
        art,
        touch: plain.includes(blob.type) ? href : art
    };
}

async function manifest() {
    const link = element("link[rel='manifest']", "link", { rel: "manifest" });
    state.manifest ??= link.href ? { base: link.href, content: await fetch(link.href).then((response) => response.json()) } : null;
    if (!state.manifest || (state.name === brand && !state.art)) {
        return;
    }
    const { base, content } = state.manifest;
    const absolute = (path) => new URL(path, base).href;
    const icons = state.art ? [{ src: state.art, sizes: size + "x" + size, type: "image/png" }] : content.icons.map((icon) => ({ ...icon, src: absolute(icon.src) }));
    const body = {
        ...content,
        name: state.name,
        short_name: state.name,
        start_url: absolute(content.start_url),
        scope: absolute("./"),
        theme_color: tint,
        background_color: tint,
        icons
    };
    const before = link.href;
    link.href = URL.createObjectURL(new Blob([JSON.stringify(body)], { type: "application/manifest+json" }));
    if (before.startsWith("blob:")) {
        URL.revokeObjectURL(before);
    }
    return;
}

async function dress() {
    const href = source();
    if (!href || href === state.source) {
        return;
    }
    state.source = href;
    const made = await render(href).catch(() => ({ art: null, touch: href }));
    if (state.source !== href) {
        return;
    }
    state.art = made.art;
    state.touch = made.touch;
    const link = element("link[rel~='apple-touch-icon']", "link", { rel: "apple-touch-icon" });
    link.removeAttribute("sizes");
    link.href = made.touch;
    await manifest();
    return;
}

async function title() {
    const given = document.head.querySelector("meta[name='application-name']")?.content;
    const named = given && given !== brand ? given : await fetch(new URL("../System/Info/Public", location.href)).then((response) => response.json()).then((info) => info.ServerName);
    state.name = named || brand;
    meta("application-name").content = state.name;
    meta("apple-mobile-web-app-title").content = state.name;
    await manifest();
    return;
}

function paint() {
    const color = meta("theme-color");
    if (color.content !== tint) {
        color.content = tint;
    }
    return;
}

function refresh() {
    paint();
    dress().catch(() => null);
    return;
}

export function start() {
    title().catch(() => null);
    refresh();
    new MutationObserver(refresh).observe(document.head, {
        attributeFilter: ["href", "content"],
        childList: true,
        subtree: true
    });
    return;
}
