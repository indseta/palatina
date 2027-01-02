import { turned } from "./landscape.js";

const look = `
::view-transition {
    pointer-events: none;
}
::view-transition-group(root),
::view-transition-old(root),
::view-transition-new(root) {
    animation-duration: 0.3s;
    animation-timing-function: cubic-bezier(0.33, 0, 0.2, 1);
}
`;
const patience = 1000;
const calm = 40;
const player = "/video";
const state = {
    wanted: null,
    path: "",
    search: ""
};

function dressed() {
    const themed = [...document.querySelectorAll("style")].some((style) => style.textContent.includes("/palatina.css"));
    return !themed || getComputedStyle(document.documentElement).getPropertyValue("--palatina-color-text") !== "";
}

function shown(same) {
    return new Promise((resolve) => {
        const timers = [setTimeout(done, patience)];
        const bare = document.body.classList.contains("dashboardDocument") || getComputedStyle(document.documentElement).getPropertyValue("--palatina-color-text") === "";
        const observer = new MutationObserver(() => {
            clearTimeout(timers[1]);
            timers[1] = setTimeout(done, calm);
            return;
        });
        function done() {
            timers.forEach(clearTimeout);
            observer.disconnect();
            document.removeEventListener("viewshow", settle);
            if (bare) {
                document.getAnimations().filter((animation) => animation instanceof CSSTransition).forEach((animation) => animation.finish());
            }
            resolve();
            return;
        }
        function settle() {
            if (dressed()) {
                setTimeout(done);
            } else {
                setTimeout(settle, 20);
            }
            return;
        }
        document.addEventListener("viewshow", settle);
        if (same) {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
        return;
    });
}

export function glide(change) {
    if (!document.startViewTransition || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        change();
        return;
    }
    const transition = document.startViewTransition(change);
    transition.ready.catch(() => null);
    transition.finished.catch(() => null);
    return;
}

function apply(render, next, options) {
    const { pathname, search } = next.location;
    const same = pathname === state.path;
    const still = same && (search === state.search || next.historyAction === "REPLACE");
    const sharp = state.path === player && turned();
    state.wanted = next;
    state.path = pathname;
    state.search = search;
    if (still || sharp || pathname === player) {
        render(next, options);
        return;
    }
    glide(() => {
        const view = shown(same);
        render(state.wanted, { ...options, flushSync: true });
        return view;
    });
    return;
}

function find(fiber) {
    const queue = [fiber];
    while (queue.length) {
        const node = queue.shift();
        if (node?.memoizedProps?.router?.subscribe) {
            return node;
        }
        if (node) {
            queue.push(node.child, node.sibling);
        }
    }
    return null;
}

function listening(node) {
    const router = node.memoizedProps.router;
    const last = node.updateQueue?.lastEffect;
    let effect = last;
    while (effect) {
        if (effect.deps?.[0] === router && typeof effect.destroy === "function" && String(effect.create).includes("subscribe")) {
            return effect;
        }
        effect = effect.next === last ? null : effect.next;
    }
    return null;
}

function hook() {
    const root = document.getElementById("reactRoot");
    const key = root && Object.keys(root).find((name) => name.startsWith("__reactContainer$"));
    const node = key ? find(root[key].stateNode?.current) : null;
    const effect = node ? listening(node) : null;
    if (!effect) {
        return false;
    }
    const router = node.memoizedProps.router;
    const { subscribe } = router;
    const leave = effect.destroy;
    state.path = router.state.location.pathname;
    state.search = router.state.location.search;
    router.subscribe = (render) => subscribe((next, options) => apply(render, next, options));
    effect.destroy = effect.create();
    router.subscribe = subscribe;
    leave();
    return true;
}

export function start() {
    const style = document.createElement("style");
    style.textContent = look;
    document.head.append(style);
    if (!document.getElementById("reactRoot")) {
        return;
    }
    if (!hook()) {
        const timer = setInterval(() => {
            if (hook()) {
                clearInterval(timer);
            }
            return;
        }, 200);
    }
    return;
}
