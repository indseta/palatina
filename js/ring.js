const spinning = "mdlSpinnerActive";
const quiet = "palatina-quiet";
const drawn = /^#\/(details|home|mypreferences(?!display))/;
const handlers = [];

function ring() {
    return document.querySelector("body > .docspinner");
}

export function active() {
    return Boolean(ring()?.classList.contains(spinning));
}

export function covered() {
    return Boolean(document.querySelector(".page:not(.hide) .palatina-library-skeleton"));
}

function changed(element) {
    handlers.forEach((handler) => handler());
    const wanted = active() && (drawn.test(location.hash) || covered());
    if (element.classList.contains(quiet) !== wanted) {
        element.classList.toggle(quiet, wanted);
    }
    return;
}

function watch(element) {
    new MutationObserver(() => changed(element)).observe(element, {
        attributes: true,
        attributeFilter: ["class"]
    });
    changed(element);
    return;
}

export function onRing(handler) {
    handlers.push(handler);
    return;
}

export function start() {
    const existing = ring();
    if (existing) {
        watch(existing);
        return;
    }
    const observer = new MutationObserver(() => {
        const added = ring();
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
