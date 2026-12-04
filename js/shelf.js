function refresh(container, tries) {
    if (typeof container.resume === "function") {
        container.resume({ refresh: true });
        return;
    }
    if (tries > 0) {
        setTimeout(() => refresh(container, tries - 1), 50);
    }
    return;
}

export function fill(section, fetch, render) {
    const container = section.querySelector(".itemsContainer");
    if (!container) {
        return;
    }
    container.fetchData = () => fetch().catch(() => []);
    container.getItemsHtml = render;
    container.parentContainer = section;
    refresh(container, 40);
    return;
}
