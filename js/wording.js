import { english } from "./language.js";
import { onView } from "./router.js";
import { fixed, texts } from "./texts.js";

const mark = /"ButtonAddImage":\s*"Add [Ii]mage"/;
const slot = /\{\w+\}/g;
const attributes = ["aria-label", "placeholder", "title"];
const pages = ["languagePreferencesPage", "scheduledTasksPage"];
const names = "bdi, .cardText, .itemName, .overview, script, style, textarea";
const watched = new WeakSet();
const state = {
    exact: new Map(),
    shaped: []
};

function slots(text) {
    return (text.match(slot) ?? []).sort().join();
}

function fitting(stock, text) {
    return typeof stock === "string" && typeof text === "string" && slots(stock) === slots(text);
}

function pattern(stock, text) {
    const order = stock.match(slot);
    const source = stock.split(slot).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+)");
    return {
        test: new RegExp("^" + source + "$"),
        fill: (match) => text.replace(slot, (name) => match[order.indexOf(name) + 1])
    };
}

function learn(stock, text) {
    if (slots(stock)) {
        if (stock !== text) {
            state.shaped.push(pattern(stock, text));
        }
        return;
    }
    state.exact.set(stock, state.exact.has(stock) && state.exact.get(stock) !== text ? stock : text);
    return;
}

function patch(dictionary) {
    Object.entries(dictionary).forEach(([key, stock]) => {
        const text = fitting(stock, texts[key]) ? texts[key] : stock;
        learn(stock, text);
        dictionary[key] = text;
        return;
    });
    return;
}

export function translate(text) {
    const exact = state.exact.get(text);
    if (exact) {
        return exact;
    }
    const shape = state.shaped.find((entry) => entry.test.test(text));
    return shape ? shape.fill(text.match(shape.test)) : text;
}

function label(element) {
    attributes.filter((name) => element.getAttribute(name)).forEach((name) => {
        const stock = element.getAttribute(name);
        const text = translate(stock);
        if (text !== stock) {
            element.setAttribute(name, text);
        }
        return;
    });
    return;
}

function write(node) {
    const stock = node.data.trim();
    if (!stock || node.parentElement?.closest(names)) {
        return;
    }
    const text = translate(stock);
    if (text !== stock) {
        node.data = node.data.replace(stock, () => text);
    }
    return;
}

export function reword(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let node = walker.currentNode;
    while (node) {
        if (node.nodeType === Node.TEXT_NODE) {
            write(node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            label(node);
        }
        node = walker.nextNode();
    }
    return;
}

function find(modules) {
    return Object.keys(modules ?? {}).filter((id) => mark.test(modules[id]));
}

function wrap(modules, id) {
    const factory = modules[id];
    modules[id] = function (module, ...rest) {
        factory.call(this, module, ...rest);
        patch(module.exports);
        return;
    };
    return;
}

function hardcoded(node) {
    const stock = node.data.trim();
    if (Object.hasOwn(fixed, stock)) {
        node.data = fixed[stock];
    }
    return;
}

function correct(page) {
    const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        hardcoded(walker.currentNode);
    }
    return;
}

function watch(page) {
    if (!english()) {
        return;
    }
    correct(page);
    if (watched.has(page)) {
        return;
    }
    watched.add(page);
    new MutationObserver(() => correct(page)).observe(page, {
        childList: true,
        characterData: true,
        subtree: true
    });
    return;
}

function agree(dialog) {
    if (!dialog.textContent.includes("will be removed")) {
        return;
    }
    dialog.querySelectorAll(".btnOption, .MuiDialogActions-root > button").forEach((button) => {
        const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            if (["Delete", "OK"].includes(walker.currentNode.data.trim())) {
                walker.currentNode.data = "Remove";
            }
        }
        return;
    });
    return;
}

function dialogs() {
    new MutationObserver((changes) => {
        const added = changes.flatMap((change) => [...change.addedNodes]).filter((node) => node.matches?.(".dialogContainer, .MuiDialog-root"));
        if (added.length > 0 && english()) {
            added.forEach(correct);
            added.forEach(agree);
        }
        return;
    }).observe(document.body, { childList: true });
    return;
}

function hook(load) {
    const chunks = window.webpackChunk;
    const push = chunks.push;
    chunks.forEach((chunk) => find(chunk[1]).forEach((id) => patch(load(id))));
    chunks.push = (chunk) => {
        find(chunk[1]).forEach((id) => wrap(chunk[1], id));
        return push.call(chunks, chunk);
    };
    if (english()) {
        reword(document.body);
    }
    return;
}

export function start() {
    pages.forEach((page) => onView(page, watch));
    dialogs();
    window.webpackChunk ??= [];
    window.webpackChunk.push([["palatina-wording"], {}, (load) => queueMicrotask(() => hook(load))]);
    return;
}
