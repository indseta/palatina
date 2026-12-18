const selector = "#app-user-menu";
const moved = "[aria-controls='app-sync-play-menu'], [aria-controls='app-remote-play-menu']";
const kept = `#app-user-menu .MuiMenu-list, .MuiBackdrop-root, .MuiPopover-root:not(#app-user-menu), .MuiDialog-root, ${moved}`;
const subs = ["app-sync-play-menu", "app-remote-play-menu"];
const short = { "Cast to Device": "Cast" };
const state = {
    root: null,
    subs: []
};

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

function expanded(id) {
    const paper = document.querySelector(`#${id} .MuiPopover-paper`);
    return paper && !/opacity: 0(;|$)/.test(paper.getAttribute("style") ?? "") ? paper : null;
}

function push() {
    const html = document.documentElement;
    subs.forEach((id) => {
        const button = document.querySelector(`.palatina-header-nav > .MuiBox-root > [aria-controls='${id}']`);
        const open = Boolean(expanded(id));
        if (button && button.hasAttribute("data-palatina-open") !== open) {
            button.toggleAttribute("data-palatina-open", open);
        }
        return;
    });
    const value = (expanded(subs[0])?.getBoundingClientRect().height ?? 0) + "px";
    if (html.style.getPropertyValue("--palatina-side-push") !== value) {
        html.style.setProperty("--palatina-side-push", value);
    }
    return;
}

const lift = new MutationObserver(push);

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
    const nested = subs.map((id) => document.querySelector(`#${id} .MuiPopover-paper`)).filter(Boolean);
    if (nested.length !== state.subs.length || nested.some((paper, index) => paper !== state.subs[index])) {
        lift.disconnect();
        nested.forEach((paper) => {
            lift.observe(paper, {
                attributes: true,
                attributeFilter: ["style"]
            });
            return;
        });
        state.subs = nested;
    }
    push();
    return;
}

const watch = new MutationObserver(sync);

function unfolded() {
    return [...document.querySelectorAll("[data-palatina-under]")].find((root) => !root.classList.contains("MuiModal-hidden") && root.querySelector(".MuiPopover-paper:not([style*='opacity: 0'])"));
}

function collapse(event) {
    const nested = unfolded();
    if (!nested || nested.contains(event.target)) {
        return;
    }
    if (event.target.closest?.(`[aria-controls='${nested.id}']`)) {
        event.preventDefault();
        event.stopPropagation();
    }
    nested.querySelector(".MuiBackdrop-root")?.click();
    return;
}

function key(event) {
    const nested = event.key === "Escape" ? unfolded() : null;
    if (!nested) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    nested.querySelector(".MuiBackdrop-root")?.click();
    return;
}

function click(event) {
    collapse(event);
    if (event.cancelBubble) {
        return;
    }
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
    window.addEventListener("keydown", key, true);
    return;
}
