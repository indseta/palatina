import { asking, onRequest, quiet, start as startRequests, writing, written } from "./requests.js";

const spinning = "mdlSpinnerActive";
const locked = "palatina-busy";
const mark = "data-palatina-busy";
const pressable = "button, a, select, [role='button'], [role='menuitem'], [role='option']";
const choices = "input, label, [role='checkbox'], [role='switch']";
const reach = 1000;
const patience = 3000;
const calm = 300;
const rest = 200;
const blocked = ["pointerdown", "mousedown", "touchstart", "touchmove", "wheel", "click", "auxclick", "dblclick", "contextmenu", "submit", "dragover", "drop", "pointermove", "mousemove", "pointerover", "mouseover"];
const look = `
html.${locked} {
    cursor: default !important;
}
html.${locked} * {
    cursor: default !important;
    pointer-events: none !important;
    caret-color: transparent !important;
}
[${mark}]:not(:disabled, .Mui-disabled) {
    opacity: 0.4 !important;
}
`;
const state = {
    press: null,
    lock: null,
    timer: 0,
    lit: 0
};

function active() {
    return Boolean(document.querySelector(".docspinner." + spinning));
}

function visible(element) {
    return element.isConnected && element.getClientRects().length > 0;
}

function playing() {
    return location.hash.startsWith("#/video");
}

function block(event) {
    if (event.isTrusted) {
        if (event.cancelable) {
            event.preventDefault();
        }
        event.stopImmediatePropagation();
    }
    return;
}

function key(event) {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^F\d+$/.test(event.key)) {
        block(event);
    }
    return;
}

function hold(on) {
    const options = {
        capture: true,
        passive: false
    };
    const change = on ? window.addEventListener : window.removeEventListener;
    blocked.forEach((name) => change.call(window, name, block, options));
    change.call(window, "keydown", key, options);
    document.documentElement.classList.toggle(locked, on);
    return;
}

function release() {
    const lock = state.lock;
    if (!lock) {
        return;
    }
    clearInterval(state.timer);
    state.lock = null;
    hold(false);
    if (lock.spinner) {
        window.Loading?.hide();
    }
    lock.button?.removeAttribute(mark);
    return;
}

function finished(lock) {
    if (writing(lock.time)) {
        return false;
    }
    if (lock.page !== location.hash || (lock.form && !visible(lock.form))) {
        return true;
    }
    if (active() && !lock.spinner) {
        lock.seen = true;
        return quiet(lock.time) > patience;
    }
    return (!active() && (lock.seen || lock.spinner)) || quiet(lock.time) > rest || written(lock.time) > patience;
}

function check() {
    const lock = state.lock;
    if (!lock) {
        return;
    }
    if (finished(lock)) {
        release();
    } else if (!active() && performance.now() - lock.begun > calm) {
        lock.spinner = true;
        window.Loading?.show();
    }
    return;
}

function engage(press) {
    const button = press.button && !press.button.disabled && visible(press.button) ? press.button : null;
    state.press = null;
    state.lock = {
        time: press.time,
        begun: performance.now(),
        page: press.page,
        form: press.form,
        button: button,
        seen: active(),
        spinner: false
    };
    button?.setAttribute(mark, "");
    hold(true);
    state.timer = setInterval(check, 100);
    return;
}

function wanted(press) {
    if (writing(press.time)) {
        return true;
    }
    if (press.page !== location.hash || playing()) {
        return false;
    }
    return (press.form && asking(press.time)) || (press.waits && active() && state.lit >= press.time);
}

function changed() {
    const press = state.press;
    if (press && !state.lock && performance.now() - press.time <= reach && wanted(press)) {
        engage(press);
    }
    check();
    return;
}

function remember(form, button, waits) {
    state.press = {
        time: performance.now(),
        page: location.hash,
        form: form,
        button: button,
        waits: waits
    };
    setTimeout(changed);
    return;
}

function submitted(event) {
    const form = event.target;
    if (!state.lock) {
        remember(form, event.submitter ?? form.querySelector("[type='submit']"), true);
    }
    return;
}

function pressed(event) {
    if (state.lock || !event.isTrusted) {
        return;
    }
    const button = event.target.closest?.(pressable) ?? null;
    if (button?.matches("select") && event.type === "click") {
        return;
    }
    remember(null, button, !event.target.closest?.(choices));
    return;
}

function watch(spinner) {
    const lit = () => {
        state.lit = active() ? state.lit || performance.now() : 0;
        changed();
        return;
    };
    new MutationObserver(lit).observe(spinner, {
        attributes: true,
        attributeFilter: ["class"]
    });
    lit();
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
    const style = document.createElement("style");
    style.textContent = look;
    document.head.append(style);
    startRequests();
    onRequest(changed);
    window.addEventListener("submit", submitted, true);
    window.addEventListener("click", pressed, true);
    window.addEventListener("change", pressed, true);
    find();
    return;
}
