export const under = 0.3;
const sharpest = 2;
const blurs = [
    {
        size: 4,
        from: 0,
        to: 0.035
    },
    {
        size: 12,
        from: 0.015,
        to: 0.1
    },
    {
        size: 32,
        from: 0.06,
        to: 0.25
    },
    {
        size: 72,
        from: 0.2,
        to: 0.55
    }
];

const columns = 16;
const spread = 18;

function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    return {
        canvas: canvas,
        context: context
    };
}

function resized(source, width, height) {
    const target = surface(width, height);
    target.context.drawImage(source, 0, 0, target.canvas.width, target.canvas.height);
    return target.canvas;
}

function covering(image, width, height) {
    return Math.max(width / image.naturalWidth, height / image.naturalHeight);
}

function tiled(image, width, height, above, scale, anchor) {
    const target = surface(width * scale, (above + height * under) * scale);
    const cover = covering(image, width, height);
    const wide = image.naturalWidth * cover;
    const tall = image.naturalHeight * cover;
    const left = (width - wide) / 2;
    const edge = above + (height - tall) * anchor;
    target.context.scale(scale, scale);
    target.context.drawImage(image, left, edge, wide, tall);
    for (let index = 1; edge - (index - 1) * tall > 0; index += 1) {
        target.context.save();
        target.context.translate(0, edge - (index - 1) * tall);
        target.context.scale(1, index % 2 ? -1 : 1);
        target.context.drawImage(image, left, index % 2 ? 0 : -tall, wide, tall);
        target.context.restore();
    }
    return target.canvas;
}

function blurred(source, steps) {
    let canvas = source;
    for (let step = 0; step < steps; step += 1) {
        canvas = resized(canvas, canvas.width / 2, canvas.height / 2);
    }
    for (let step = 0; step < Math.min(steps - 1, 3); step += 1) {
        canvas = resized(canvas, canvas.width * 2, canvas.height * 2);
    }
    return canvas;
}

function veil(canvas, from, to) {
    const context = canvas.getContext("2d");
    const fade = context.createLinearGradient(0, from * canvas.height, 0, to * canvas.height);
    fade.addColorStop(0, "rgb(0 0 0 / 0%)");
    fade.addColorStop(1, "rgb(0 0 0)");
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = fade;
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

function detail(image, width, height) {
    return Math.min(window.devicePixelRatio, sharpest, 1 / covering(image, width, height));
}

function melted(strip, scale, levels) {
    const target = surface(strip.width, strip.height);
    target.context.drawImage(strip, 0, 0);
    levels.forEach((level) => {
        const steps = Math.max(2, Math.round(Math.log2(level.size * scale)));
        target.context.drawImage(veil(blurred(strip, steps), level.from, level.to), 0, 0, strip.width, strip.height);
        return;
    });
    return target.canvas;
}

export function horizon(image, width, height, above, anchor) {
    const scale = detail(image, width, height);
    const length = above + height * under;
    const levels = blurs.map((blur) => ({
        size: blur.size,
        from: (above - blur.from * height) / length,
        to: (above - blur.to * height) / length
    }));
    const canvas = melted(tiled(image, width, height, above, scale, anchor), scale, levels);
    canvas.getContext("2d").clearRect(0, Math.ceil(above * scale) + 1, canvas.width, canvas.height);
    return canvas;
}

function softened(source) {
    const target = surface(source.width, 1);
    for (let index = 0; index <= spread * 2; index += 1) {
        target.context.globalAlpha = 1 / (index + 1);
        target.context.drawImage(source, index % 2 ? (index + 1) / 2 : index / -2, 0);
    }
    return target.canvas;
}

export function glow(image, width, height, anchor) {
    const band = tiled(image, width, height, 0, detail(image, width, height), anchor);
    let canvas = surface(band.width, band.height / 2).canvas;
    canvas.getContext("2d").drawImage(band, 0, 0);
    while (canvas.width > columns) {
        canvas = resized(canvas, canvas.width / 2, canvas.height / 2);
    }
    canvas = resized(canvas, canvas.width, 1);
    for (let step = 0; step < 4; step += 1) {
        canvas = resized(canvas, canvas.width * 2, 1);
    }
    return softened(softened(canvas));
}

export function tone(image) {
    const target = surface(1, 1);
    try {
        target.context.drawImage(image, 0, 0, image.naturalWidth, image.naturalHeight / 100, 0, 0, 1, 1);
        return "rgb(" + [...target.context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(" ") + ")";
    } catch {
        return "";
    }
}
