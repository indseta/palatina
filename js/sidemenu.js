const selector = "#app-user-menu";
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
                attributeFilter: ["class"]
            });
        }
        state.root = root;
    }
    document.documentElement.classList.toggle("palatina-side-open", Boolean(root && !root.classList.contains("MuiModal-hidden")));
    return;
}

const watch = new MutationObserver(sync);

function click(event) {
    if (!document.documentElement.classList.contains("palatina-side-open") || !event.target.closest?.(".MuiAppBar-root")) {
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
