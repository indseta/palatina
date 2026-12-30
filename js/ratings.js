const selector = ".starRatingContainer";
const watched = {
    childList: true,
    characterData: true,
    subtree: true
};

function rate(element) {
    const value = Number.parseFloat(element.textContent);
    if (!(value > 0)) {
        element.classList.remove("palatina-rating");
        return;
    }
    const halves = Math.min(10, Math.max(1, Math.round(value)));
    element.classList.add("palatina-rating");
    element.style.setProperty("--palatina-rating", halves * 10 + "%");
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", halves / 2 + " / 5");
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
