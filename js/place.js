const gap = 4;
const edge = 16;
const gutter = 0.033;
const rows = ".palatina-side-open .palatina-header-nav > .MuiBox-root > :is([aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu'])";

function under(menu, anchor) {
    const rect = anchor.getBoundingClientRect();
    const rows = [...document.querySelectorAll("#app-user-menu .MuiMenu-list > *")].map((element) => element.getBoundingClientRect()).filter((box) => box.height > 0 && box.top >= rect.bottom);
    const floor = Math.min(window.innerHeight - edge, ...rows.map((box) => box.top));
    menu.style.setProperty("--palatina-menu-left", "0px");
    menu.style.setProperty("--palatina-menu-top", rect.bottom + "px");
    menu.style.setProperty("--palatina-menu-height", Math.max(0, floor - rect.bottom) + "px");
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
