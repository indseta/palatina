import { quiet, start as startRequests } from "./requests.js";

const spinning = "mdlSpinnerActive";
const searches = ".popupIdentifyForm, .subtitleSearchForm";
const direct = ".btnDownloadRemoteImage";
const answers = ".dialog .btnOption";
const reach = 1000;
const patience = 3000;
const blocked = ["pointerdown", "mousedown", "touchstart", "click", "auxclick", "dblclick", "contextmenu", "submit", "dragover", "drop"];
const state = {
    press: null,
    lock: null,
    timer: 0
};

function active() {
    return Boolean(document.querySelector(".docspinner." + spinning));
}

function visible(element) {
    return element.isConnected && element.getClientRects().length > 0;
}

function dialog() {
    return [...document.querySelectorAll(".dialog.opened")].filter(visible).at(-1) ?? null;
}

function release() {
    const lock = state.lock;
    if (!lock) {
        return;
    }
    clearInterval(state.timer);
    state.lock = null;
    if (!lock.button) {
        return;
    }
    lock.button.disabled = false;
    if (lock.focused && visible(lock.button) && document.activeElement === document.body) {
        lock.button.focus({ preventScroll: true });
    }
    return;
}

function check() {
    const lock = state.lock;
    if (lock && (!active() || !visible(lock.host) || quiet(lock.time) > patience)) {
        release();
    }
    return;
}

function engage() {
    const press = state.press;
    if (!press || state.lock || performance.now() - press.time > reach) {
        return;
    }
    const host = press.host ?? dialog();
    if (!host || !visible(host)) {
        return;
    }
    const button = press.button && !press.button.disabled ? press.button : null;
    state.press = null;
    state.lock = {
        time: press.time,
        host: host,
        button: button,
        focused: button !== null && document.activeElement === button,
        full: press.full
    };
    if (button) {
        button.disabled = true;
    }
    state.timer = setInterval(check, 250);
    return;
}

function changed() {
    if (active()) {
        engage();
    } else {
        release();
    }
    return;
}

function remember(host, button, full) {
    state.press = {
        time: performance.now(),
        host: host,
        button: button,
        full: full
    };
    setTimeout(changed);
    return;
}

function submitted(event) {
    const form = event.target;
    remember(form, event.submitter ?? form.querySelector("[type='submit']"), !form.matches(searches));
    return;
}

function clicked(event) {
    const button = event.target.closest?.(direct);
    if (button) {
        remember(button.closest(".dialog"), button, true);
    } else if (event.target.closest?.(answers)) {
        remember(null, null, true);
    }
    return;
}

function stop(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
}

function block(event) {
    if (state.lock?.full && event.isTrusted) {
        stop(event);
    }
    return;
}

function key(event) {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^F\d+$/.test(event.key)) {
        block(event);
    }
    return;
}

function watch(spinner) {
    new MutationObserver(changed).observe(spinner, {
        attributes: true,
        attributeFilter: ["class"]
    });
    changed();
    return;
}

function find() {
    const spinner = document.querySelector("body > .docspinner");
    if (spinner) {
        watch(spinner);
        return;
    }
    const observer = new MutationObserver(() => {
        const added = document.querySelector("body > .docspinner");
        if (added) {
            observer.disconnect();
            watch(added);
        }
        return;
    });
    observer.observe(document.body, {
        childList: true
    });
    return;
}

export function start() {
    startRequests();
    blocked.forEach((name) => window.addEventListener(name, block, {
        capture: true,
        passive: false
    }));
    window.addEventListener("keydown", key, true);
    window.addEventListener("submit", submitted, true);
    window.addEventListener("click", clicked, true);
    find();
    return;
}
