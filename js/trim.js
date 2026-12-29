import { lettering } from "./lettering.js";
import { stamp } from "./stamp.js";

const threshold = 10;
const solid = 128;
const cache = new Map();

function bounds(data, width, height, least) {
    let top = height;
    let bottom = -1;
    let left = width;
    let right = -1;
    for (let y = 0; y < height; y += 1) {
        const row = y * width * 4;
        for (let x = 0; x < width; x += 1) {
            if (data[row + x * 4 + 3] > least) {
                top = Math.min(top, y);
                bottom = y;
                left = Math.min(left, x);
                right = Math.max(right, x);
            }
        }
    }
    if (right < 0) {
        return null;
    }
    return {
        left: left,
        top: top,
        width: right - left + 1,
        height: bottom - top + 1
    };
}

function balance(data, width, box) {
    let sum = 0;
    let moment = 0;
    for (let y = 0; y < box.height; y += 1) {
        const row = (box.top + y) * width + box.left;
        for (let x = 0; x < box.width; x += 1) {
            const alpha = data[(row + x) * 4 + 3];
            sum += alpha;
            moment += alpha * (y + 0.5);
        }
    }
    return sum ? moment / sum / box.height : 0.5;
}

function whole(src, width, height) {
    return {
        src: src,
        width: width,
        height: height,
        core: {
            left: 0,
            top: 0,
            width: width,
            height: height
        },
        main: {
            top: 0,
            height: height,
            balance: 0.5
        }
    };
}

function cut(image, color) {
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, width, height);
    const data = pixels.data;
    if (color) {
        stamp(data, color);
        context.putImageData(pixels, 0, 0);
    }
    const box = bounds(data, width, height, threshold);
    if (!box) {
        return Promise.resolve(whole(image.src, width, height));
    }
    const core = bounds(data, width, height, solid) ?? box;
    const rows = (color ? lettering(data, width, height) : null) ?? core;
    const main = {
        ...core,
        top: rows.top,
        height: rows.height
    };
    const out = document.createElement("canvas");
    out.width = box.width;
    out.height = box.height;
    out.getContext("2d").drawImage(canvas, box.left, box.top, box.width, box.height, 0, 0, box.width, box.height);
    return new Promise((resolve) => out.toBlob((blob) => {
        resolve(blob ? {
            src: URL.createObjectURL(blob),
            width: box.width,
            height: box.height,
            stamped: Boolean(color),
            core: {
                left: core.left - box.left,
                top: core.top - box.top,
                width: core.width,
                height: core.height
            },
            main: {
                top: main.top - box.top,
                height: main.height,
                balance: balance(data, width, main)
            }
        } : whole(image.src, width, height));
        return;
    }));
}

function load(url, color) {
    return new Promise((resolve) => {
        const image = new Image();
        image.onload = () => {
            try {
                resolve(cut(image, color));
            } catch {
                resolve(whole(url, image.naturalWidth, image.naturalHeight));
            }
            return;
        };
        image.onerror = () => {
            resolve(whole(url, 0, 0));
            return;
        };
        image.src = url;
        return;
    });
}

export function trimmed(url, color = "") {
    const key = color + url;
    if (!cache.has(key)) {
        cache.set(key, load(url, color));
    }
    return cache.get(key);
}
