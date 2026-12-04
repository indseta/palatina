const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
const state = {
    bar: null,
    thumb: null,
    frame: 0,
    range: 0,
    travel: 0,
    rtl: false,
    pointer: null,
    drag: null
};

function locked() {
    const root = document.scrollingElement ?? document.documentElement;
    return [root, document.body].some((node) => getComputedStyle(node).overflowY === "hidden");
}

function measure() {
    state.frame = 0;
    const root = document.scrollingElement ?? document.documentElement;
    const track = state.bar.clientHeight;
    const range = root.scrollHeight - root.clientHeight;
    const off = !fine.matches || range <= 1 || !track || locked();
    state.bar.classList.toggle("is-off", off);
    if (off) {
        aim();
        return;
    }
    const size = Math.min(Math.max(track * root.clientHeight / root.scrollHeight, 32), track);
    const position = Math.min(Math.max(window.scrollY, 0), range);
    state.range = range;
    state.travel = track - size;
    state.thumb.style.height = size + "px";
    state.thumb.style.transform = "translateY(" + state.travel * position / range + "px)";
    state.rtl = getComputedStyle(state.bar).direction === "rtl";
    aim();
    return;
}

function schedule() {
    if (!state.frame) {
        state.frame = requestAnimationFrame(measure);
    }
    return;
}

function aim() {
    const point = state.pointer;
    const box = state.thumb.getBoundingClientRect();
    const across = state.rtl ? point?.x <= box.right : point?.x >= box.left;
    const hot = Boolean(point) && !state.bar.classList.contains("is-off") && across && point.y >= box.top && point.y <= box.bottom;
    state.bar.classList.toggle("is-hot", hot);
    return hot;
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
    if (event.button !== 0 || event.pointerType === "touch" || !state.travel) {
        return;
    }
    follow(event);
    if (!state.bar.classList.contains("is-hot")) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    state.thumb.setPointerCapture(event.pointerId);
    state.drag = {
        y: event.clientY,
        top: window.scrollY,
        ratio: state.range / state.travel
    };
    state.bar.classList.add("is-dragging");
    return;
}

function pull(event) {
    if (state.drag) {
        window.scrollTo({
            top: state.drag.top + (event.clientY - state.drag.y) * state.drag.ratio,
            behavior: "instant"
        });
    }
    return;
}

function drop() {
    state.drag = null;
    state.bar.classList.remove("is-dragging");
    return;
}

export function start() {
    state.bar = document.createElement("div");
    state.bar.className = "palatina-scrollbar is-off";
    state.bar.setAttribute("aria-hidden", "true");
    state.thumb = document.createElement("div");
    state.thumb.className = "palatina-scrollbar-thumb";
    state.bar.append(state.thumb);
    document.body.append(state.bar);
    document.addEventListener("pointerdown", grab, { capture: true });
    document.addEventListener("mousemove", follow, { passive: true });
    document.documentElement.addEventListener("mouseleave", follow);
    state.thumb.addEventListener("pointermove", pull);
    state.thumb.addEventListener("lostpointercapture", drop);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    fine.addEventListener("change", schedule);
    new ResizeObserver(schedule).observe(state.bar);
    new MutationObserver(schedule).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "hidden"]
    });
    schedule();
    return;
}
