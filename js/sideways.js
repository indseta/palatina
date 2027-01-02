const turned = "palatina-sideways";
const state = {
    undo: []
};

function getter(target, key) {
    return Object.getOwnPropertyDescriptor(target, key).get;
}

function swap(target, key, get) {
    const before = Object.getOwnPropertyDescriptor(target, key);
    Object.defineProperty(target, key, {
        configurable: true,
        enumerable: before.enumerable,
        get
    });
    state.undo.push(() => Object.defineProperty(target, key, before));
    return;
}

function points(target, screen) {
    const across = getter(target, "clientX");
    const down = getter(target, "clientY");
    swap(target, "clientX", function () {
        return down.call(this);
    });
    swap(target, "clientY", function () {
        return screen() - across.call(this);
    });
    return;
}

function boxes(screen) {
    const { getBoundingClientRect } = Element.prototype;
    Element.prototype.getBoundingClientRect = function () {
        const box = getBoundingClientRect.call(this);
        return new DOMRect(box.top, screen() - box.right, box.height, box.width);
    };
    state.undo.push(() => {
        Element.prototype.getBoundingClientRect = getBoundingClientRect;
        return;
    });
    return;
}

function measure() {
    const wide = getter(window, "innerWidth").bind(window);
    const high = getter(window, "innerHeight").bind(window);
    swap(window, "innerWidth", high);
    swap(window, "innerHeight", wide);
    points(MouseEvent.prototype, wide);
    if (window.Touch) {
        points(Touch.prototype, wide);
    }
    boxes(wide);
    return;
}

export function turn(on) {
    const root = document.documentElement;
    if (root.classList.contains(turned) === on) {
        return;
    }
    root.classList.toggle(turned, on);
    if (on) {
        measure();
    } else {
        state.undo.splice(0).forEach((undo) => undo());
    }
    window.dispatchEvent(new Event("resize"));
    return;
}
