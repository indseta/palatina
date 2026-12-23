const duration = 225;
const without = ["player", "login"];

function style(root, open) {
    const paper = root.querySelector(".MuiPaper-root");
    root.classList.toggle("MuiModal-hidden", !open);
    root.style.visibility = open ? "" : "hidden";
    if (root.id !== "app-user-menu") {
        root.querySelector(".MuiBackdrop-root").style.opacity = open ? "1" : "0";
        paper.style.transform = open ? "none" : "translateX(-100%)";
        document.body.style.overflow = open ? "hidden" : "";
    } else {
        paper.style.opacity = "0";
    }
    return;
}

export function createPanel(overlays, parse) {
    const drawer = overlays.find((overlay) => overlay.name === "drawer");
    const menu = overlays.find((overlay) => overlay.name === "user-menu");
    const state = {
        root: null,
        open: false,
        timer: null
    };
    const close = () => {
        const root = state.root;
        if (!state.open) {
            return;
        }
        state.open = false;
        root.querySelector(".MuiBackdrop-root").style.opacity = "0";
        root.querySelector(".MuiPaper-root").style.transform = "translateX(-100%)";
        state.timer = setTimeout(style, duration, root, false);
        return;
    };
    const open = () => {
        clearTimeout(state.timer);
        state.root.classList.remove("MuiModal-hidden");
        state.root.style.visibility = "";
        state.root.getBoundingClientRect();
        style(state.root, true);
        state.open = true;
        return;
    };
    const park = (kind, selected) => {
        clearTimeout(state.timer);
        document.body.style.overflow = "";
        state.root = null;
        state.open = false;
        if (!drawer || !menu || without.includes(kind)) {
            return;
        }
        const nodes = [...menu.nodes, ...drawer.nodes].map(parse);
        nodes.forEach((node) => style(node, false));
        state.root = nodes.at(-1);
        state.root.querySelectorAll("a[href]").forEach((link) => link.classList.toggle("Mui-selected", selected(link.getAttribute("href"))));
        nodes[0].querySelectorAll("[role='menuitem']").forEach((item) => {
            const hash = menu.links?.[item.textContent.trim()];
            if (hash) {
                item.setAttribute("data-sample-href", hash);
            }
            return;
        });
        document.body.append(...nodes);
        return;
    };
    const click = (event) => {
        if (!state.root) {
            return false;
        }
        if (event.target.closest(drawer.trigger)) {
            event.preventDefault();
            event.stopPropagation();
            (state.open ? close : open)();
            return true;
        }
        if (!state.root.contains(event.target)) {
            return false;
        }
        close();
        return !event.target.closest("a[href]");
    };
    return {
        park: park,
        click: click,
        close: close
    };
}
