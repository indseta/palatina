const gap = 4;
const edge = 16;
const gutter = 0.033;
const rows = ".palatina-side-open .palatina-header-nav > .MuiBox-root > :is([aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu'])";

function reach(rect) {
    const range = document.createRange();
    const walker = document.createTreeWalker(document.querySelector("#app-user-menu .MuiMenu-list") ?? document.createElement("div"), NodeFilter.SHOW_TEXT);
    let most = rect.left;
    while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        most = Math.max(most, range.getBoundingClientRect().right);
    }
    return most;
}

function beside(menu, anchor) {
    const rect = anchor.getBoundingClientRect();
    const first = menu.querySelector("[role='menuitem'], .MuiMenuItem-root");
    const middle = menu.clientTop + (first ? first.offsetTop + first.offsetHeight / 2 : 0);
    const height = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
    const top = Math.max(edge, Math.min(rect.top + rect.height / 2 - middle, window.innerHeight - edge - height));
    const left = Math.min(reach(rect) + 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize), window.innerWidth - Math.max(edge, window.innerWidth * gutter) - menu.offsetWidth);
    menu.style.setProperty("--palatina-menu-left", left + "px");
    menu.style.setProperty("--palatina-menu-top", top + "px");
    menu.style.setProperty("--palatina-menu-height", window.innerHeight - edge - top + "px");
    menu.style.setProperty("--palatina-menu-origin", rect.top + rect.height / 2 - top + "px");
    menu.classList.add("palatina-placed", "palatina-beside");
    return;
}

export function place(menu, anchor) {
    if (anchor.matches(rows)) {
        beside(menu, anchor);
        return;
    }
    menu.classList.remove("palatina-beside");
    const rect = anchor.getBoundingClientRect();
    const side = Math.max(edge, window.innerWidth * gutter);
    const below = window.innerHeight - rect.bottom - gap - edge;
    const above = rect.top - gap - edge;
    const height = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
    const width = menu.offsetWidth;
    const up = height > below && above > below;
    const start = rect.left + rect.width / 2 < window.innerWidth / 2 ? rect.left : rect.right - width;
    menu.style.setProperty("--palatina-menu-left", Math.max(side, Math.min(start, window.innerWidth - side - width)) + "px");
    menu.style.setProperty("--palatina-menu-top", (up ? rect.top - gap - Math.min(height, above) : rect.bottom + gap) + "px");
    menu.style.setProperty("--palatina-menu-height", (up ? above : below) + "px");
    menu.classList.add("palatina-placed");
    return;
}
