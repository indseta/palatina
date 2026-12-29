const solid = 128;
const small = 0.5;

function fill(data, width, height, seen, start) {
    const stack = [start];
    const part = {
        top: height,
        bottom: 0,
        ink: 0
    };
    seen[start] = 1;
    while (stack.length) {
        const at = stack.pop();
        const x = at % width;
        const y = (at - x) / width;
        part.top = Math.min(part.top, y);
        part.bottom = Math.max(part.bottom, y + 1);
        part.ink += 1;
        for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row += 1) {
            for (let column = Math.max(0, x - 1); column <= Math.min(width - 1, x + 1); column += 1) {
                const next = row * width + column;
                if (!seen[next] && data[next * 4 + 3] > solid) {
                    seen[next] = 1;
                    stack.push(next);
                }
            }
        }
    }
    return part;
}

function parts(data, width, height) {
    const seen = new Uint8Array(width * height);
    const found = [];
    for (let at = 0; at < seen.length; at += 1) {
        if (!seen[at] && data[at * 4 + 3] > solid) {
            found.push(fill(data, width, height, seen, at));
        }
    }
    return found;
}

function tall(part) {
    return part.bottom - part.top;
}

function typical(found) {
    const sorted = [...found].sort((a, b) => tall(a) - tall(b));
    const half = found.reduce((sum, part) => sum + part.ink, 0) / 2;
    let ink = 0;
    return tall(sorted.find((part) => {
        ink += part.ink;
        return ink >= half;
    }));
}

export function lettering(data, width, height) {
    const found = parts(data, width, height);
    if (!found.length) {
        return null;
    }
    const least = typical(found) * small;
    const main = found.filter((part) => tall(part) >= least);
    const top = Math.min(...main.map((part) => part.top));
    return {
        top: top,
        height: Math.max(...main.map((part) => part.bottom)) - top
    };
}
