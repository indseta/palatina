import { caption } from "./cards.js";

const selector = ".card:is([data-type='Movie'], [data-type='Series'], [data-type='Season'], [data-type='Episode'])";
const batch = 50;
const known = new Map();
const waiting = new Map();
const asked = new Set();
let timer = 0;

function lines(card) {
    return [...card.querySelectorAll(":scope > .cardBox > .cardText:not(.palatina-caption)")];
}

function filled(line) {
    return line.textContent.replace(/\u00a0/g, " ").trim() !== "";
}

function complete(card) {
    const shown = lines(card).filter(filled);
    if (shown.length < 2) {
        return false;
    }
    if (card.dataset.type === "Episode" || card.dataset.type === "Season") {
        return shown[0].querySelector("a[data-type='Series']") !== null;
    }
    return true;
}

function brief(card) {
    const text = card.querySelector(":scope > .cardBox > .cardText:not(.palatina-caption) a[data-type='Episode']")?.textContent ?? "";
    return /^\d+(-\d+)?\. /.test(text);
}

function write(card, item) {
    const box = card.querySelector(":scope > .cardBox");
    if (!box || card.dataset.id !== item.Id) {
        return;
    }
    const holder = document.createElement("div");
    holder.innerHTML = caption(item, brief(card));
    const fresh = [...holder.children];
    fresh.forEach((line) => line.classList.add("palatina-caption"));
    box.querySelectorAll(":scope > .palatina-caption").forEach((line) => line.remove());
    box.append(...fresh);
    card.classList.add("palatina-captioned", "palatina-recaptioned");
    return;
}

function release(card) {
    card.classList.add("palatina-captioned");
    return;
}

function settle(ids) {
    ids.forEach((id) => {
        const cards = waiting.get(id) ?? new Set();
        const item = known.get(id);
        waiting.delete(id);
        cards.forEach((card) => {
            if (!card.isConnected || card.dataset.id !== id) {
                return;
            }
            if (item) {
                write(card, item);
            } else {
                release(card);
            }
            return;
        });
        return;
    });
    return;
}

function request() {
    timer = 0;
    const client = window.ApiClient;
    const ids = [...waiting.keys()].filter((id) => !asked.has(id));
    if (!client) {
        settle(ids);
        return;
    }
    for (let index = 0; index < ids.length; index += batch) {
        const chunk = ids.slice(index, index + batch);
        chunk.forEach((id) => asked.add(id));
        const url = client.getUrl("Items", {
            userId: client.getCurrentUserId(),
            Ids: chunk.join(","),
            EnableImages: false,
            EnableUserData: false,
            EnableTotalRecordCount: false
        });
        client.getJSON(url).then((result) => {
            (result?.Items ?? []).forEach((item) => known.set(item.Id, item));
            return;
        }).catch(() => null).finally(() => {
            chunk.forEach((id) => asked.delete(id));
            settle(chunk);
            return;
        });
    }
    return;
}

function need(card) {
    const id = card.dataset.id;
    if (known.has(id)) {
        write(card, known.get(id));
        return;
    }
    if (!waiting.has(id)) {
        waiting.set(id, new Set());
    }
    waiting.get(id).add(card);
    timer ||= setTimeout(request, 0);
    return;
}

function handle(card) {
    if (card.classList.contains("palatina-captioned") || !card.dataset.id || !card.querySelector(":scope > .cardBox > .cardText")) {
        return;
    }
    if (complete(card)) {
        card.classList.add("palatina-captioned");
        return;
    }
    need(card);
    return;
}

function reset(card) {
    if (!card.matches(selector) || card.classList.contains("palatina-placeholder")) {
        return;
    }
    card.querySelectorAll(":scope > .cardBox > .palatina-caption").forEach((line) => line.remove());
    card.classList.remove("palatina-captioned", "palatina-recaptioned");
    handle(card);
    return;
}

function sweep(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }
    const card = node.closest(selector);
    if (card) {
        handle(card);
        return;
    }
    node.querySelectorAll(selector).forEach(handle);
    return;
}

export function start() {
    sweep(document.body);
    const observer = new MutationObserver((records) => {
        records.forEach((record) => {
            if (record.type === "attributes") {
                reset(record.target);
            } else {
                record.addedNodes.forEach(sweep);
            }
            return;
        });
        return;
    });
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-id"]
    });
    return;
}
