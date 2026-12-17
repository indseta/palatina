const slope = 0.268;
const rest = 0.5;
const bands = 2;
const reach = 0.44;
const fading = 400;
const focusing = 600;
const easing = "cubic-bezier(0.33, 0, 0.2, 1)";
const images = ":is(.cardImageContainer, .listItemImage).lazy";
const pictures = ".cardImageContainer > div:has(> img)";
const waiting = new Set();
const clocks = new WeakMap();
const tickets = new WeakMap();
let pending = 0;

function rem() {
    return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

function frameOf(element) {
    return element.closest("[data-palatina-frame]") ?? element;
}

function holderOf(element) {
    return element.closest("[data-palatina-clock], .itemsContainer");
}

function measure(element, frame) {
    const box = element.getBoundingClientRect();
    const area = frame.getBoundingClientRect();
    const unit = rem();
    const band = Math.min(Math.max(area.width * 0.9, 6 * unit), Math.max(12 * unit, innerWidth * 0.36));
    const offset = box.left - area.left + (box.top + box.height / 2 - area.top) * slope;
    return {
        from: -offset - band,
        to: area.width + area.height * slope - offset,
        band: band,
        soft: band * reach,
        height: box.height
    };
}

function paint(element, frame) {
    const shape = measure(element, frame);
    element.style.setProperty("--palatina-skeleton-from", shape.from.toFixed(1) + "px");
    element.style.setProperty("--palatina-skeleton-to", shape.to.toFixed(1) + "px");
    element.style.setProperty("--palatina-skeleton-width", shape.band.toFixed(1) + "px");
    element.style.setProperty("--palatina-skeleton-soft", shape.soft.toFixed(1) + "px");
    return shape;
}

function shines(element, deep) {
    return element.getAnimations({ subtree: true }).filter((animation) => animation.animationName === "palatina-shine" && (deep || animation.effect?.target === element));
}

function align() {
    pending = 0;
    const list = [...waiting];
    waiting.clear();
    list.forEach((element) => {
        if (!element.isConnected) {
            return;
        }
        paint(element, frameOf(element));
        const holder = holderOf(element);
        const own = shines(element, false).filter((animation) => animation.startTime !== null);
        if (!holder || !own.length) {
            return;
        }
        if (!clocks.has(holder)) {
            clocks.set(holder, own[0].startTime);
            return;
        }
        own.forEach((animation) => {
            animation.startTime = clocks.get(holder);
        });
        return;
    });
    return;
}

function moving(element) {
    return element.getAnimations({ subtree: true }).filter((animation) => animation.constructor === Animation);
}

function still() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function bump(element) {
    const ticket = (tickets.get(element) ?? 0) + 1;
    tickets.set(element, ticket);
    return ticket;
}

function slide(element, pseudo, shape, duration) {
    const options = {
        duration: duration,
        fill: "both"
    };
    if (pseudo) {
        options.pseudoElement = pseudo;
    }
    return element.animate([{ maskPosition: (shape.from + shape.band / 2 - innerWidth).toFixed(1) + "px 0" }, { maskPosition: (shape.to + shape.band / 2 - innerWidth).toFixed(1) + "px 0" }], options);
}

function mode() {
    return document.documentElement.dataset.palatinaReveal ?? "";
}

function appear(element) {
    return element.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: fading,
        easing: easing,
        fill: "both"
    });
}

function vanish(cover, part, own) {
    const options = {
        duration: mode() === "focus" ? focusing : fading,
        easing: easing,
        fill: "both"
    };
    if (part) {
        options.pseudoElement = part;
    }
    if (mode() !== "focus" || own.effect.target !== cover) {
        return cover.animate([{ opacity: 1 }, { opacity: 0 }], options);
    }
    const fill = getComputedStyle(cover, part).backgroundColor;
    const keys = [
        {
            backgroundColor: fill,
            backdropFilter: "blur(16px)"
        },
        {
            offset: 0.45,
            backgroundColor: "transparent",
            backdropFilter: "blur(9px)"
        },
        {
            backgroundColor: "transparent",
            backdropFilter: "blur(0px)"
        }
    ];
    return cover.animate(keys, options);
}

function fade(cover, part, contents, own, ticket, done) {
    cover.classList.add("palatina-handing");
    const moves = [vanish(cover, part, own), ...contents.map(appear)];
    moves[0].finished.then(() => {
        if (tickets.get(cover) === ticket) {
            contents.forEach((element) => element.classList.remove("palatina-incoming"));
            cover.classList.remove("palatina-handing");
            done();
        }
        moves.forEach((move) => move.cancel());
        return;
    }).catch(() => null);
    return;
}

export function cancel(element) {
    bump(element);
    moving(element).forEach((animation) => animation.cancel());
    element.classList.remove("palatina-shown", "palatina-handing", "palatina-incoming");
    return;
}

export function sweep(element, done) {
    const ticket = bump(element);
    if (still()) {
        done();
        return;
    }
    const cycle = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--palatina-skeleton-cycle")) * 1000 || 1600;
    element.classList.add("palatina-incoming");
    const move = mode() ? appear(element) : slide(element, null, paint(element, element), cycle * (1 - rest));
    move.finished.then(() => {
        if (tickets.get(element) === ticket) {
            element.classList.remove("palatina-incoming");
            done();
        }
        move.cancel();
        return;
    }).catch(() => null);
    return;
}

export function reveal(cover, part, contents, done) {
    const ticket = bump(cover);
    contents.forEach((element) => element.classList.add("palatina-incoming"));
    const own = shines(cover, !part).filter((animation) => animation.startTime !== null);
    if (!own.length) {
        contents.forEach((element) => element.classList.remove("palatina-incoming"));
        done();
        return;
    }
    if (mode()) {
        fade(cover, part, contents, own[0], ticket, done);
        return;
    }
    const frame = frameOf(cover);
    const shape = paint(cover, frame);
    const period = Number(own[0].effect.getTiming().duration) || 1600;
    const gap = period / bands;
    const travel = period * (1 - rest);
    const now = document.timeline.currentTime;
    const into = ((now - own[0].startTime) % gap + gap) % gap;
    const arrive = (-shape.height / 2 * slope - shape.soft / 2 - shape.from - shape.band / 2) / (shape.to - shape.from) * (1 - rest);
    const start = into / period > arrive - 0.02 ? now - into + gap : now - into;
    const go = () => {
        if (tickets.get(cover) !== ticket || !cover.isConnected) {
            return;
        }
        cover.classList.add("palatina-handing");
        const targets = [[cover, part, shape], ...contents.map((element) => [element, null, paint(element, frame)])];
        const moves = targets.map(([element, pseudo, found]) => {
            const move = slide(element, pseudo, found, travel);
            move.startTime = start;
            return move;
        });
        moves[0].finished.then(() => {
            if (tickets.get(cover) === ticket) {
                contents.forEach((element) => element.classList.remove("palatina-incoming"));
                cover.classList.remove("palatina-handing");
                done();
            }
            moves.forEach((move) => move.cancel());
            return;
        }).catch(() => null);
        return;
    };
    setTimeout(go, Math.max(0, start - now));
    return;
}

function captions(image) {
    const box = image.closest(".card:is(.overflowBackdropCard, .backdropCard) > .cardBox");
    return box ? [...box.querySelectorAll(":scope > .cardText")] : [];
}

function ready(image) {
    if (image.classList.contains("palatina-shown") || image.classList.contains("palatina-handing")) {
        return;
    }
    reveal(image, "::before", captions(image), () => image.classList.add("palatina-shown"));
    return;
}

export function kept(image) {
    return image.classList.contains("palatina-shown") && image.style.backgroundImage.includes("url(");
}

function reset(image) {
    if (kept(image)) {
        return;
    }
    cancel(image);
    captions(image).forEach(cancel);
    return;
}

function loaded(wrapper) {
    return wrapper.querySelector(":scope > img")?.style.opacity === "1";
}

function faded(event) {
    if (event.propertyName !== "opacity" || !event.target.matches?.(pictures + " > img")) {
        return;
    }
    const wrapper = event.target.parentNode;
    if (loaded(wrapper) && !wrapper.classList.contains("palatina-shown") && !wrapper.classList.contains("palatina-handing")) {
        reveal(wrapper, "::before", [], () => wrapper.classList.add("palatina-shown"));
    }
    return;
}

function started(event) {
    if (event.animationName === "palatina-shine") {
        if (event.target.matches?.(pictures) && loaded(event.target)) {
            event.target.classList.add("palatina-shown");
            return;
        }
        waiting.add(event.target);
        pending ||= requestAnimationFrame(align);
        return;
    }
    if (!event.target.matches?.(images)) {
        return;
    }
    if (event.animationName === "palatina-ready") {
        ready(event.target);
        return;
    }
    if (event.animationName === "palatina-wait") {
        reset(event.target);
    }
    return;
}

function resize() {
    document.getAnimations().filter((animation) => animation.animationName === "palatina-shine").forEach((animation) => waiting.add(animation.effect.target));
    pending ||= requestAnimationFrame(align);
    return;
}

export function start() {
    document.addEventListener("animationstart", started, true);
    document.addEventListener("transitionrun", faded, true);
    window.addEventListener("resize", resize);
    return;
}
