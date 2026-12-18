const selector = "#app-user-menu";
const moved = "[aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu']";
const state = { root: null };

function close() {
    state.root?.querySelector(".MuiBackdrop-root")?.click();
    return;
}

function sync() {
    const root = document.querySelector(selector);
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
    const mounted = Boolean(root && !root.classList.contains("MuiModal-hidden"));
    const paper = root?.querySelector(".MuiPopover-paper");
    const html = document.documentElement;
    html.classList.toggle("palatina-side-mounted", mounted);
    html.classList.toggle("palatina-side-open", mounted && !/opacity: 0(;|$)/.test(paper?.getAttribute("style") ?? ""));
    html.style.setProperty("--palatina-side-moved", String(document.querySelectorAll(`.palatina-header-nav > .MuiBox-root > :is(${moved})`).length));
    return;
}

const watch = new MutationObserver(sync);

function click(event) {
    if (!document.documentElement.classList.contains("palatina-side-mounted") || !event.target.closest?.(".MuiAppBar-root") || event.target.closest(moved)) {
        return;
    }
    if (event.target.closest("[aria-controls='app-user-menu']")) {
        event.preventDefault();
        event.stopPropagation();
    }
    close();
    return;
}

export function start() {
    sync();
    new MutationObserver(sync).observe(document.body, { childList: true });
    window.addEventListener("click", click, true);
    return;
}
