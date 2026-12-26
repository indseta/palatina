import { onShow } from "./router.js";

const watched = new WeakSet();

function same(heading, original) {
    const title = heading.textContent.trim().toLowerCase();
    const other = original.textContent.trim().toLowerCase();
    return title === other || (heading.classList.contains("subtitle") && [" - ", ". "].some((mark) => title.endsWith(mark + other)));
}

function trim(names) {
    const heading = names.querySelector(".itemName:not(.originalTitle)");
    const original = names.querySelector(".originalTitle");
    if (heading && original && same(heading, original)) {
        original.remove();
        heading.classList.remove("withOriginalTitle");
    }
    return;
}

function show(page) {
    const names = page.querySelector(".itemDetailPage .nameContainer");
    if (!names) {
        return;
    }
    trim(names);
    if (watched.has(names)) {
        return;
    }
    watched.add(names);
    new MutationObserver(() => trim(names)).observe(names, { childList: true });
    return;
}

export function start() {
    onShow(show);
    return;
}
