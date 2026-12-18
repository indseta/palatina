const leaving = 200;
const focusable = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
const state = {
    nodes: null,
    opener: null
};

function cycle(event) {
    const dialog = state.nodes.container.querySelector(".dialog");
    const stops = [...dialog.querySelectorAll(focusable)].filter((element) => element.getClientRects().length > 0);
    if (!stops.length) {
        return;
    }
    const first = stops[0];
    const last = stops[stops.length - 1];
    const inside = dialog.contains(document.activeElement);
    if (!inside || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    }
    return;
}

function key(event) {
    if (event.key === "Tab") {
        cycle(event);
        return;
    }
    if (event.key === "Escape" && !document.querySelector(".palatina-menu")) {
        event.preventDefault();
        event.stopPropagation();
        close();
    }
    return;
}

function pressed(event) {
    if (!event.target.closest(".dialog") || event.target.closest(".palatina-popup-close, [data-palatina-close]")) {
        close();
    }
    return;
}

function wheel(event) {
    const area = event.target.closest?.(".palatina-popup-scroll");
    const room = area && (event.deltaY < 0 ? area.scrollTop > 0 : area.scrollTop + area.clientHeight < area.scrollHeight - 1);
    if (!room) {
        event.preventDefault();
    }
    return;
}

export function close() {
    const nodes = state.nodes;
    if (!nodes) {
        return;
    }
    const opener = state.opener;
    state.nodes = null;
    state.opener = null;
    document.removeEventListener("keydown", key, true);
    window.removeEventListener("hashchange", close);
    if (opener?.isConnected && nodes.container.contains(document.activeElement)) {
        opener.focus({ preventScroll: true });
    }
    nodes.backdrop.classList.remove("dialogBackdropOpened");
    nodes.container.classList.add("palatina-popup-leaving");
    setTimeout(() => {
        nodes.backdrop.remove();
        nodes.container.remove();
        return;
    }, leaving);
    return;
}

export function opened() {
    return state.nodes !== null;
}

export function popup(name, label, html) {
    close();
    const opener = document.activeElement;
    const backdrop = document.createElement("div");
    const container = document.createElement("div");
    const dialog = document.createElement("div");
    backdrop.className = "dialogBackdrop palatina-popup-backdrop";
    container.className = "dialogContainer palatina-popup palatina-" + name;
    dialog.className = "dialog palatina-popup-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", label);
    dialog.innerHTML = html;
    container.append(dialog);
    document.body.append(backdrop, container);
    state.nodes = {
        backdrop: backdrop,
        container: container
    };
    state.opener = opener === document.body ? null : opener;
    container.addEventListener("click", pressed);
    container.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("keydown", key, true);
    window.addEventListener("hashchange", close);
    requestAnimationFrame(() => {
        backdrop.classList.add("dialogBackdropOpened");
        return;
    });
    return dialog;
}

export function intercept(event, links) {
    const link = event.target.closest?.(links);
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !window.ApiClient) {
        return null;
    }
    event.preventDefault();
    if (!link.closest(".MuiPopover-root")) {
        event.stopPropagation();
    }
    return link;
}
