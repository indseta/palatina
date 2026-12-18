const gap = 4;
const edge = 16;
const gutter = 0.033;
const rows = ".palatina-side-open .palatina-header-nav > .MuiBox-root > :is([aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu'])";

function inset(menu) {
    const item = menu.querySelector(".MuiMenuItem-root");
    const icon = item?.querySelector(".MuiListItemIcon-root");
    const column = document.querySelector("#app-user-menu .MuiListItemIcon-root")?.offsetWidth ?? 0;
    if (!item) {
        return 0;
    }
    if (icon) {
        return menu.clientLeft + item.offsetLeft + icon.offsetLeft;
    }
    const text = item.querySelector(".MuiListItemText-root")?.offsetLeft ?? parseFloat(getComputedStyle(item).paddingLeft);
    return menu.clientLeft + item.offsetLeft + text - column;
}

function under(menu, anchor) {
    const rect = anchor.getBoundingClientRect();
    const glyph = anchor.querySelector(".MuiSvgIcon-root")?.getBoundingClientRect().left ?? rect.left;
    const first = menu.querySelector(".MuiMenuItem-root");
    const middle = menu.clientTop + (first ? first.offsetTop + first.offsetHeight / 2 : 0);
    const top = Math.max(edge, rect.top + rect.height * 1.5 - middle);
    menu.style.setProperty("--palatina-menu-left", Math.max(0, glyph - inset(menu)) + "px");
    menu.style.setProperty("--palatina-menu-top", top + "px");
    menu.style.setProperty("--palatina-menu-height", window.innerHeight - edge - top + "px");
    menu.classList.add("palatina-placed", "palatina-under");
    return;
}

export function place(menu, anchor) {
    if (anchor.matches(rows)) {
        under(menu, anchor);
        return;
    }
    menu.classList.remove("palatina-under");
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
