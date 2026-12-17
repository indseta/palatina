function restore(element) {
    const url = element.getAttribute("data-src");
    element.style.backgroundImage = "url(\"" + url + "\")";
    element.removeAttribute("data-src");
    element.classList.remove("lazy-hidden");
    element.classList.add("lazy-image-fadein-fast");
    element.parentNode?.querySelector(".cardPadder")?.classList.add("lazy-hidden-children");
    return;
}

function emptied(records) {
    records.forEach((record) => {
        const element = record.target;
        if (record.oldValue === null && element.classList.contains("lazy") && element.style.backgroundImage === "none" && element.getAttribute("data-src")) {
            restore(element);
        }
        return;
    });
    return;
}

export function start() {
    new MutationObserver(emptied).observe(document.body, {
        attributes: true,
        attributeFilter: ["data-src"],
        attributeOldValue: true,
        subtree: true
    });
    return;
}
