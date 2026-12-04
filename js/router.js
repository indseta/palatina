const views = new Map();

export function onView(id, handler) {
    views.set(id, [...(views.get(id) ?? []), handler]);
    return;
}

export function start() {
    document.addEventListener("viewshow", (event) => {
        (views.get(event.target.id) ?? []).forEach((handler) => handler(event.target));
        return;
    });
    return;
}
