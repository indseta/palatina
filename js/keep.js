const images = ":is(.cardImageContainer, .listItemImage).lazy";
const pictures = ".cardImageContainer > div > img";
const room = 400;
const loaded = new Map();

function address(element) {
    return element.style.backgroundImage.slice(4, -1).replace(/["']/g, "");
}

function hold(url) {
    if (!url) {
        return;
    }
    const image = loaded.get(url) ?? new Image();
    loaded.delete(url);
    image.src = url;
    loaded.set(url, image);
    if (loaded.size > room) {
        loaded.delete(loaded.keys().next().value);
    }
    return;
}

function restore(element) {
    const url = element.getAttribute("data-src");
    element.style.backgroundImage = "url(\"" + url + "\")";
    element.removeAttribute("data-src");
    element.classList.remove("lazy-hidden");
    element.classList.add("lazy-image-fadein-fast");
    element.parentNode?.querySelector(".cardPadder")?.classList.add("lazy-hidden-children");
    return;
}

function emptied(record) {
    const element = record.target;
    if (record.oldValue === null && element.classList.contains("lazy") && element.style.backgroundImage === "none" && element.getAttribute("data-src")) {
        restore(element);
    }
    return;
}

function cached(url) {
    if (!loaded.has(url)) {
        return false;
    }
    const probe = new Image();
    probe.src = url;
    return probe.complete && probe.naturalWidth > 0;
}

function show(element) {
    const url = element.getAttribute("data-src");
    if (!cached(url)) {
        return;
    }
    element.style.backgroundImage = "url(\"" + url + "\")";
    element.removeAttribute("data-src");
    element.classList.add("lazy-image-fadein-fast", "palatina-shown", "palatina-cached");
    element.parentNode?.querySelector(".cardPadder")?.classList.add("lazy-hidden-children");
    return;
}

function picture(image) {
    if (image.complete && image.naturalWidth > 0) {
        image.parentNode.classList.add("palatina-shown", "palatina-cached");
    }
    return;
}

function within(node, selector) {
    return node.matches(selector) ? [node] : [...node.querySelectorAll(selector)];
}

function inserted(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }
    within(node, images + "[data-src]").forEach(show);
    within(node, pictures).forEach(picture);
    return;
}

function replacing(record) {
    return [...record.removedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE && within(node, ".palatina-placeholder").length > 0);
}

function changed(records) {
    records.forEach((record) => {
        if (record.type === "attributes") {
            emptied(record);
            return;
        }
        if (!replacing(record)) {
            record.addedNodes.forEach(inserted);
        }
        return;
    });
    return;
}

function started(event) {
    if (event.animationName === "palatina-ready" && event.target.matches?.(images)) {
        hold(address(event.target));
    }
    return;
}

function fetched(event) {
    if (event.target.matches?.(pictures)) {
        hold(event.target.getAttribute("src"));
    }
    return;
}

export function start() {
    document.addEventListener("animationstart", started, true);
    document.addEventListener("load", fetched, true);
    new MutationObserver(changed).observe(document.body, {
        attributes: true,
        attributeFilter: ["data-src"],
        attributeOldValue: true,
        childList: true,
        subtree: true
    });
    return;
}
