const solid = 128;
const dark = 64;
const faint = 0.35;
const full = 0.7;

function value(data, at) {
    return Math.max(data[at], data[at + 1], data[at + 2]);
}

function brightest(data) {
    const counts = new Array(256).fill(0);
    let total = 0;
    for (let at = 0; at < data.length; at += 4) {
        if (data[at + 3] >= solid) {
            counts[value(data, at)] += 1;
            total += 1;
        }
    }
    let left = total * 0.1;
    let level = 255;
    while (level > 0 && left > counts[level]) {
        left -= counts[level];
        level -= 1;
    }
    return level;
}

function strength(level, peak) {
    const step = Math.min(1, Math.max(0, (level / peak - faint) / (full - faint)));
    return step * step * (3 - 2 * step);
}

export function stamp(data, color) {
    const [red, green, blue] = color.match(/[\d.]+/g).map(Number);
    const peak = brightest(data);
    for (let at = 0; at < data.length; at += 4) {
        if (peak >= dark) {
            data[at + 3] *= strength(value(data, at), peak);
        }
        data[at] = red;
        data[at + 1] = green;
        data[at + 2] = blue;
    }
    return;
}
