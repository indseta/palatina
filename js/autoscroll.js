const held = new Map();

function restore() {
    held.forEach((href, link) => link.setAttribute("href", href));
    held.clear();
    document.removeEventListener("pointerup", settle, true);
    document.removeEventListener("pointercancel", settle, true);
    document.removeEventListener("pointermove", moved, true);
    return;
}

function settle() {
    setTimeout(restore, 0);
    return;
}

function moved(event) {
    if ((event.buttons & 4) === 0) {
        settle();
    }
    return;
}

function press(event) {
    if (event.button !== 1 || event.pointerType !== "mouse") {
        return;
    }
    const link = event.target.closest?.(".card a[href]");
    if (!link) {
        return;
    }
    restore();
    held.set(link, link.getAttribute("href"));
    link.removeAttribute("href");
    document.addEventListener("pointerup", settle, true);
    document.addEventListener("pointercancel", settle, true);
    document.addEventListener("pointermove", moved, true);
    return;
}

export function start() {
    document.addEventListener("pointerdown", press, true);
    return;
}
