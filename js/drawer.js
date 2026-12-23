const drawers = ".MuiDrawer-modal:has(a[href='#/home?tab=1'])";
const entries = "#app-user-menu [role='menuitem']:not([href='#/metadata'])";
const buttons = ".MuiAppBar-root [aria-controls='app-sync-play-menu'], .MuiAppBar-root [aria-controls='app-remote-play-menu']";
const state = {
    root: null,
    footer: null,
    sources: []
};

function rank(source) {
    if (source.matches("[href^='#/userprofile']")) {
        return 0;
    }
    if (source.matches(buttons)) {
        return 1;
    }
    return source.matches("[href='#/dashboard']") ? 2 : 3;
}

function press(source) {
    source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    source.click();
    return;
}

function row(source) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const icon = document.createElement("div");
    const label = document.createElement("span");
    item.className = "MuiListItem-root";
    button.className = "MuiListItemButton-root";
    button.type = "button";
    icon.className = "MuiListItemIcon-root";
    icon.append(source.querySelector("svg").cloneNode(true));
    label.className = "MuiListItemText-root";
    label.textContent = source.textContent.trim() || source.getAttribute("aria-label");
    button.append(icon, label);
    button.addEventListener("click", () => setTimeout(press, 0, source));
    item.append(button);
    return item;
}

function fill(root) {
    const sources = [...document.querySelectorAll(entries), ...document.querySelectorAll(buttons)].filter((source) => source.querySelector("svg"));
    sources.sort((first, second) => rank(first) - rank(second));
    const present = root.querySelector(".palatina-drawer-list");
    const same = sources.length === state.sources.length && sources.every((source, index) => source === state.sources[index]);
    if (present && same) {
        return;
    }
    const list = document.createElement("ul");
    list.className = "MuiList-root palatina-drawer-list";
    list.append(...sources.map(row));
    present?.remove();
    root.querySelector(".MuiDrawer-paper > [role='presentation']")?.append(list);
    state.sources = sources;
    return;
}

function change() {
    const root = state.root;
    const html = document.documentElement;
    const mounted = Boolean(root?.isConnected && !root.classList.contains("MuiModal-hidden"));
    if (root) {
        fill(root);
    }
    const pane = root?.querySelector(".MuiDrawer-paper > [role='presentation']");
    html.classList.toggle("palatina-drawer-mounted", mounted);
    html.classList.toggle("palatina-drawer-fits", mounted && Boolean(pane) && pane.scrollHeight <= pane.clientHeight);
    html.classList.toggle("palatina-drawer-open", mounted && root.querySelector(".MuiDrawer-paper")?.style.transform === "none");
    return;
}

const watch = new MutationObserver(change);
const resize = new ResizeObserver((entries) => {
    document.documentElement.style.setProperty("--palatina-footer-height", entries.at(-1).contentRect.height + "px");
    change();
    return;
});

function sync() {
    const root = document.querySelector(drawers);
    if (root !== state.root) {
        watch.disconnect();
        if (root) {
            watch.observe(root, {
                attributes: true,
                attributeFilter: ["class", "style"],
                subtree: true
            });
        }
        state.root = root;
    }
    const footer = document.querySelector("body > .appfooter");
    if (footer !== state.footer) {
        resize.disconnect();
        if (footer) {
            resize.observe(footer);
        }
        state.footer = footer;
    }
    document.documentElement.classList.toggle("palatina-drawer", Boolean(root));
    change();
    return;
}

export function start() {
    sync();
    new MutationObserver(sync).observe(document.body, { childList: true });
    window.addEventListener("resize", change);
    return;
}
