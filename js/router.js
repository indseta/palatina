const views = new Map();
const shows = [];

export function onView(id, handler) {
    views.set(id, [...(views.get(id) ?? []), handler]);
    return;
}

export function onShow(handler) {
    shows.push(handler);
    return;
}

function run(page, params) {
    shows.forEach((handler) => handler(page, params));
    (views.get(page.id) ?? []).forEach((handler) => handler(page, params));
    return;
}

function query() {
    const hash = location.hash;
    return Object.fromEntries(new URLSearchParams(hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : ""));
}

function current() {
    return Array.from(document.querySelectorAll("[data-role='page']")).find((page) => !page.classList.contains("hide") && page.getClientRects().length > 0) ?? null;
}

export function replay() {
    const page = current();
    if (page) {
        run(page, query());
    }
    return;
}

export function start() {
    document.addEventListener("viewshow", (event) => {
        run(event.target, event.detail?.params ?? query());
        return;
    });
    return;
}
