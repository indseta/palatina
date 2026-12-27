const selector = ".starRatingContainer";
const watched = {
    childList: true,
    characterData: true,
    subtree: true
};
const shown = new WeakMap();

function rate(element) {
    const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && Number(node.data) > 0);
    if (text && shown.get(text) !== text.data) {
        text.data = (Number(text.data) / 2).toFixed(1);
        shown.set(text, text.data);
    }
    return;
}

function sweep(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }
    if (node.matches(selector)) {
        rate(node);
    }
    node.querySelectorAll(selector).forEach(rate);
    return;
}

function change(records) {
    records.forEach((record) => {
        if (record.type === "characterData") {
            const element = record.target.parentElement?.closest(selector);
            if (element) {
                rate(element);
            }
            return;
        }
        record.addedNodes.forEach(sweep);
        return;
    });
    return;
}

export function start() {
    sweep(document.body);
    new MutationObserver(change).observe(document.body, watched);
    return;
}
