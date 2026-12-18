const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
const areas = ".scrollY, .smoothScrollY, .palatina-popup-scroll, .palatina-menu, .MuiPopover-paper, .MuiDialog-paper, .MuiDialogContent-root, .MuiDrawer-paper";
const solid = "textarea, select, input, ul, ol, table, tbody";
const state = {
    page: null,
    areas: new Map(),
    sizes: null,
    frame: 0,
    pointer: null,
    drag: null
};

function locked() {
    const root = document.scrollingElement ?? document.documentElement;
    return [root, document.body].some((node) => getComputedStyle(node).overflowY === "hidden");
}

function build(host) {
    const bar = document.createElement("div");
    bar.className = "palatina-scrollbar is-off";
    bar.setAttribute("aria-hidden", "true");
    const thumb = document.createElement("div");
    thumb.className = "palatina-scrollbar-thumb";
    bar.append(thumb);
    thumb.addEventListener("pointermove", pull);
    thumb.addEventListener("lostpointercapture", drop);
    if (!host) {
        return {
            host: null,
            root: bar,
            bar: bar,
            thumb: thumb,
            off: true,
            range: 0,
            travel: 0,
            rtl: false
        };
    }
    const anchor = document.createElement("div");
    anchor.className = "palatina-scrollbar-anchor";
    anchor.setAttribute("aria-hidden", "true");
    anchor.append(bar);
    host.classList.add("palatina-scrollbar-host");
    state.sizes.observe(host);
    return {
        host: host,
        root: anchor,
        bar: bar,
        thumb: thumb,
        off: true,
        range: 0,
        travel: 0,
        rtl: false
    };
}

function release(item) {
    item.root.remove();
    item.host.classList.remove("palatina-scrollbar-host");
    state.sizes.unobserve(item.host);
    state.areas.delete(item.host);
    if (state.drag?.item === item) {
        state.drag = null;
    }
    return;
}

function fits(host) {
    if (!host.isConnected || host.matches(solid)) {
        return false;
    }
    const style = getComputedStyle(host);
    const scrolls = style.overflowY === "auto" || style.overflowY === "scroll";
    const shown = host.classList.contains("palatina-scrollbar-host") || style.scrollbarWidth !== "none";
    const flow = style.display === "block" || style.display === "flow-root" || (style.display === "flex" && style.flexDirection === "column");
    return scrolls && shown && flow;
}

function discover() {
    if (fine.matches) {
        for (const host of document.querySelectorAll(areas)) {
            if (!state.areas.has(host) && fits(host)) {
                state.areas.set(host, build(host));
            }
        }
    }
    for (const item of [...state.areas.values()]) {
        if (!fits(item.host)) {
            release(item);
        }
    }
    return;
}

function all() {
    return [...state.areas.values(), state.page];
}

function scroller(item) {
    return item.host ?? document.scrollingElement ?? document.documentElement;
}

function place(item) {
    const host = item.host;
    if (host.firstChild !== item.root) {
        host.prepend(item.root);
    }
    const style = getComputedStyle(host);
    item.root.style.setProperty("--palatina-scrollbar-top", style.paddingTop);
    item.root.style.setProperty("--palatina-scrollbar-end", style.paddingInlineEnd);
    item.root.style.setProperty("--palatina-scrollbar-port", host.clientHeight + "px");
    return;
}

function measure(item) {
    if (item.host) {
        place(item);
    }
    const node = scroller(item);
    const track = item.bar.clientHeight;
    const range = node.scrollHeight - node.clientHeight;
    item.off = !fine.matches || range <= 1 || !track || (!item.host && locked());
    item.bar.classList.toggle("is-off", item.off);
    if (item.off) {
        return;
    }
    const size = Math.min(Math.max(track * node.clientHeight / node.scrollHeight, 32), track);
    const position = Math.min(Math.max(item.host ? node.scrollTop : window.scrollY, 0), range);
    item.range = range;
    item.travel = track - size;
    item.thumb.style.height = size + "px";
    item.thumb.style.transform = "translateY(" + item.travel * position / range + "px)";
    item.rtl = getComputedStyle(item.bar).direction === "rtl";
    return;
}

function update() {
    state.frame = 0;
    discover();
    all().forEach(measure);
    aim();
    return;
}

function schedule() {
    if (!state.frame) {
        state.frame = requestAnimationFrame(update);
    }
    return;
}

function across(item, point, box) {
    if (item.host) {
        return point.x >= box.left && point.x <= box.right;
    }
    return item.rtl ? point.x <= box.right : point.x >= box.left;
}

function reach(item, point) {
    const box = item.thumb.getBoundingClientRect();
    if (!across(item, point, box) || point.y < box.top || point.y > box.bottom) {
        return false;
    }
    const x = Math.min(Math.max(point.x, box.left + 1), box.right - 1);
    const y = Math.min(Math.max(point.y, box.top + 1), box.bottom - 1);
    return document.elementFromPoint(x, y) === item.thumb;
}

function aim() {
    const point = state.pointer;
    let found = false;
    for (const item of all()) {
        const hot = Boolean(point) && !found && !item.off && reach(item, point);
        found = found || hot;
        item.bar.classList.toggle("is-hot", hot);
    }
    return;
}

function follow(event) {
    state.pointer = event.type === "mouseleave" ? null : {
        x: event.clientX,
        y: event.clientY
    };
    aim();
    return;
}

function grab(event) {
    if (event.button !== 0 || event.pointerType === "touch") {
        return;
    }
    follow(event);
    const item = all().find((entry) => entry.bar.classList.contains("is-hot"));
    if (!item?.travel) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    item.thumb.setPointerCapture(event.pointerId);
    state.drag = {
        item: item,
        y: event.clientY,
        top: item.host ? item.host.scrollTop : window.scrollY,
        ratio: item.range / item.travel
    };
    item.bar.classList.add("is-dragging");
    return;
}

function pull(event) {
    const drag = state.drag;
    if (!drag || drag.item.thumb !== event.currentTarget) {
        return;
    }
    state.pointer = {
        x: event.clientX,
        y: event.clientY
    };
    const target = {
        top: drag.top + (event.clientY - drag.y) * drag.ratio,
        behavior: "instant"
    };
    if (drag.item.host) {
        drag.item.host.scrollTo(target);
    } else {
        window.scrollTo(target);
    }
    return;
}

function drop(event) {
    if (state.drag?.item.thumb === event.currentTarget) {
        state.drag = null;
    }
    event.currentTarget.parentElement.classList.remove("is-dragging");
    schedule();
    return;
}

export function start() {
    state.sizes = new ResizeObserver(schedule);
    state.page = build(null);
    document.body.append(state.page.root);
    state.sizes.observe(state.page.bar);
    document.addEventListener("pointerdown", grab, { capture: true });
    document.addEventListener("mousemove", follow, { passive: true });
    document.documentElement.addEventListener("mouseleave", follow);
    document.addEventListener("scroll", schedule, {
        capture: true,
        passive: true
    });
    window.addEventListener("resize", schedule);
    fine.addEventListener("change", schedule);
    new MutationObserver(schedule).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "hidden"]
    });
    schedule();
    return;
}
