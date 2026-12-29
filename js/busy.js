import { onWrite, quiet, start as startRequests, writing } from "./requests.js";

const spinning = "mdlSpinnerActive";
const locked = "palatina-busy";
const mark = "data-palatina-busy";
const searches = ".popupIdentifyForm, .subtitleSearchForm";
const direct = ".btnDownloadRemoteImage";
const answers = ".dialog .btnOption";
const reach = 1000;
const patience = 3000;
const calm = 300;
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
[${mark}] {
    opacity: 0.4 !important;
    pointer-events: none !important;
}
`;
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
    if (!lock.button) {
        return;
    }
    lock.button.removeAttribute(mark);
    if (lock.disabled) {
        lock.button.disabled = false;
    }
    if (lock.focused && visible(lock.button) && document.activeElement === document.body) {
        lock.button.focus({ preventScroll: true });
    }
    return;
}

function finished(lock) {
    if (lock.full && writing(lock.time)) {
        return false;
    }
    if (lock.spinner || !active()) {
        return true;
    }
    return (lock.host && !visible(lock.host)) || quiet(lock.time) > patience;
}

function check() {
    const lock = state.lock;
    if (!lock) {
        return;
    }
    if (finished(lock)) {
        release();
    } else if (lock.full && !active() && performance.now() - lock.begun > calm) {
        lock.spinner = true;
        window.Loading?.show();
    }
    return;
}

function engage(host) {
    const press = state.press;
    if (state.lock?.full) {
        return;
    }
    release();
    const button = press.button && !press.button.disabled && visible(press.button) ? press.button : null;
    const native = button !== null && !button.matches(".MuiButtonBase-root");
    state.press = null;
    state.lock = {
        time: press.time,
        begun: performance.now(),
        host: host,
        button: button,
        disabled: native,
        focused: native && document.activeElement === button,
        full: press.full,
        spinner: false
    };
    button?.setAttribute(mark, "");
    if (native) {
        button.disabled = true;
    }
    hold(press.full);
    state.timer = setInterval(check, 100);
    return;
}

function changed() {
    const press = state.press;
    if (press && performance.now() - press.time <= reach) {
        const host = press.host ?? dialog();
        if (writing(press.time)) {
            engage(null);
        } else if (press.waits && active() && host && visible(host)) {
            engage(host);
        }
    }
    check();
    return;
}

function remember(host, button, full, waits) {
    state.press = {
        time: performance.now(),
        host: host,
        button: button,
        full: full,
        waits: waits
    };
    setTimeout(changed);
    return;
}

function submitted(event) {
    const form = event.target;
    if (state.lock?.full) {
        return;
    }
    remember(form, event.submitter ?? form.querySelector("[type='submit']"), !form.matches(searches), true);
    return;
}

function clicked(event) {
    const button = event.target.closest?.("button, [role='button'], [role='menuitem']");
    if (!button || state.lock?.full || !event.isTrusted || button.closest(searches)) {
        return;
    }
    if (button.matches(direct)) {
        remember(button.closest(".dialog"), button, true, true);
    } else {
        remember(null, button, true, button.matches(answers));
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
    const style = document.createElement("style");
    style.textContent = look;
    document.head.append(style);
    startRequests();
    onWrite(changed);
    window.addEventListener("submit", submitted, true);
    window.addEventListener("click", clicked, true);
    find();
    return;
}
