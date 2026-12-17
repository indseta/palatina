import { onShow } from "./router.js";

const wide = window.matchMedia("(width > 50em)");
const samples = 256;
const rows = 4;
const columns = 32;
const state = {
    hero: null
};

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

function top() {
    const hero = state.hero;
    document.documentElement.classList.toggle("palatina-spotlight-top", Boolean(hero?.isConnected && hero.offsetParent && window.scrollY <= 0));
    return;
}

export function paint(hero, image) {
    const root = document.documentElement;
    const result = shade(image, hero);
    const glow = hero.querySelector(":scope > .palatina-spotlight-glow");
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

export function track(hero) {
    state.hero = hero;
    if (hero && !hero.querySelector(":scope > .palatina-spotlight-glow")) {
        const glow = document.createElement("div");
        glow.className = "palatina-spotlight-glow";
        hero.prepend(glow);
    }
    top();
    return;
}

export function start() {
    onShow(top);
    ["scroll", "wheel", "touchstart"].forEach((type) => window.addEventListener(type, top, {
        passive: true
    }));
    return;
}
