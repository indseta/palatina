import { listen, onItem } from "./answers.js";
import { deal } from "./deck.js";
import { onscreen, unsized } from "./onscreen.js";

const patched = new WeakSet();
const decks = new Map();
const smallest = 480;
const state = {
    current: null
};

function learn(owner, tags) {
    if (!owner || !tags?.length || decks.get(owner)?.tags.join() === tags.join()) {
        return;
    }
    decks.set(owner, {
        owner: owner,
        tags: tags,
        order: [],
        width: 0
    });
    return;
}

function learned(item) {
    learn(item?.Id, item?.BackdropImageTags);
    learn(item?.ParentBackdropItemId, item?.ParentBackdropImageTags);
    return;
}

function fills(options) {
    return options?.type === "Backdrop" && !options.quality && options.maxWidth >= smallest && options.maxWidth > window.innerWidth / 2;
}

function open(deck) {
    deck.order = deal(deck.tags.length, deck.order[0]);
    state.current = deck;
    return;
}

function shows(deck, url) {
    return deck.tags.findIndex((tag) => url.includes("tag=" + tag));
}

function picked(owner, options) {
    const deck = fills(options) ? decks.get(owner) : null;
    if (!deck || deck.tags[options.index] !== options.tag) {
        return options;
    }
    if (deck !== state.current && options.index === 0) {
        open(deck);
    }
    if (!deck.order.length) {
        return options;
    }
    deck.width = options.maxWidth;
    return {
        ...options,
        index: deck.order[options.index],
        tag: deck.tags[deck.order[options.index]]
    };
}

function patch(client) {
    if (!client || patched.has(client)) {
        return;
    }
    patched.add(client);
    const address = client.getScaledImageUrl;
    client.getScaledImageUrl = function (owner, options) {
        const shown = unsized(options) ? onscreen(owner) : "";
        return shown || address.call(this, owner, picked(owner, options));
    };
    return;
}

function prepare(page) {
    listen(window.ApiClient);
    patch(window.ApiClient);
    if (page && !page.classList.contains("itemDetailPage")) {
        state.current = null;
    }
    return;
}

function top(deck) {
    const index = deck.order[0];
    return window.ApiClient.getScaledImageUrl(deck.owner, {
        type: "Backdrop",
        index: index,
        tag: deck.tags[index],
        maxWidth: deck.width,
        quality: 90
    });
}

export function reopened(url) {
    const deck = [...decks.values()].find((entry) => shows(entry, url) >= 0);
    if (!deck || deck === state.current || deck.tags.length < 2) {
        return "";
    }
    open(deck);
    return top(deck);
}

export function following(url) {
    const deck = state.current;
    const position = deck ? deck.order.indexOf(shows(deck, url)) : -1;
    if (position < 0 || deck.tags.length < 2) {
        return "";
    }
    deck.order.push(...deck.order.splice(0, position + 1));
    return top(deck);
}

export function start() {
    onItem(learned);
    prepare(null);
    document.addEventListener("viewshow", (event) => prepare(event.target), true);
    return;
}
