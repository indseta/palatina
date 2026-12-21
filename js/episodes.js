import { lookup } from "./lookup.js";

const number = /(^|- )S(\d+):E(\d+(?:-\d+)?)(?= - |$)/;
const queued = /^(\d+)\.(\d+)(?= - )/;
const bars = ".nowPlayingBar, .nowPlayingPage";
const seasons = ".nameContainer .itemName a[data-type='Season']";
const watched = {
    childList: true,
    characterData: true,
    subtree: true
};

function write(node) {
    const text = node.data;
    const next = queued.test(text) && node.parentElement?.closest(bars) ? text.replace(queued, "S$1 E$2") : text.replace(number, "$1S$2 E$3");
    if (next !== text) {
        node.data = next;
    }
    return;
}

function join(link, rest, season) {
    const parts = rest.data.match(/^ - (\d+(?:-\d+)?)\. /);
    if (!parts || !link.isConnected) {
        return;
    }
    link.textContent = "S" + season;
    rest.data = " E" + parts[1] + " - " + rest.data.slice(parts[0].length);
    return;
}

function entry(link) {
    const rest = link.nextSibling;
    if (rest?.nodeType !== Node.TEXT_NODE) {
        return;
    }
    if (rest.data.startsWith(" - Special - ")) {
        link.textContent = "Special";
        rest.data = rest.data.replace(" - Special", "");
        return;
    }
    const season = link.textContent.match(/^\D*(\d+)$/)?.[1];
    if (season) {
        join(link, rest, season);
        return;
    }
    const id = new URLSearchParams(location.hash.split("?")[1] ?? "").get("id");
    if (id && window.ApiClient) {
        lookup(window.ApiClient, id, (item) => {
            if (item.SeasonId === link.dataset.id) {
                join(link, rest, item.ParentIndexNumber);
            }
            return;
        });
    }
    return;
}

function sweep(node) {
    if (node.nodeType === Node.TEXT_NODE) {
        write(node);
        return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        write(walker.currentNode);
    }
    node.querySelectorAll(seasons).forEach(entry);
    return;
}

function change(records) {
    records.forEach((record) => {
        if (record.type === "characterData") {
            write(record.target);
        } else {
            record.addedNodes.forEach(sweep);
        }
        return;
    });
    return;
}

export function start() {
    const observer = new MutationObserver(change);
    [document.querySelector("title"), document.body].filter(Boolean).forEach((root) => {
        sweep(root);
        observer.observe(root, watched);
        return;
    });
    return;
}
