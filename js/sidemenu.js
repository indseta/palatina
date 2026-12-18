const selector = "#app-user-menu";
const moved = "[aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu']";
const kept = `#app-user-menu .MuiMenu-list, .MuiBackdrop-root, .MuiPopover-root:not(#app-user-menu), .MuiDialog-root, ${moved}`;
const short = { "Cast to Device": "Cast" };
const state = { root: null };

function order(root) {
    const rows = [...root.querySelectorAll(".MuiMenu-list > *"), ...document.querySelectorAll(`.palatina-header-nav > .MuiBox-root > :is(${moved})`)].filter((element) => element.getClientRects().length > 0);
    rows.sort((first, second) => first.getBoundingClientRect().top - second.getBoundingClientRect().top);
    rows.forEach((element, index) => {
        if (element.style.getPropertyValue("--palatina-side-index") !== String(index)) {
            element.style.setProperty("--palatina-side-index", String(index));
        }
        return;
    });
    return;
}

function label(button) {
    const text = button.getAttribute("aria-label") ?? "";
    const value = short[text] ?? text;
    if (button.dataset.palatinaLabel !== value) {
        button.dataset.palatinaLabel = value;
    }
    return;
}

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
                childList: true,
                subtree: true
            });
        }
        state.root = root;
    }
    const mounted = Boolean(root && !root.classList.contains("MuiModal-hidden"));
    if (root && document.documentElement.classList.contains("palatina-header-pill")) {
        order(root);
    }
    const paper = root?.querySelector(".MuiPopover-paper");
    const html = document.documentElement;
    html.classList.toggle("palatina-side-mounted", mounted);
    html.classList.toggle("palatina-side-open", mounted && !/opacity: 0(;|$)/.test(paper?.getAttribute("style") ?? ""));
    const buttons = [...document.querySelectorAll(`.palatina-header-nav > .MuiBox-root > :is(${moved})`)];
    buttons.forEach(label);
    html.style.setProperty("--palatina-side-moved", String(buttons.length));
    return;
}

const watch = new MutationObserver(sync);

function click(event) {
    if (!document.documentElement.classList.contains("palatina-side-mounted") || event.target.closest?.(kept) !== null) {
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
