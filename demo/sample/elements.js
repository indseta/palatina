import { bindScrollers } from "./scroller.js";

const upgraded = new WeakSet();
const arrow = (side, label) => "<button type=\"button\" is=\"paper-icon-button-light\" data-ripple=\"false\" data-direction=\"" + side + "\" class=\"emby-scrollbuttons-button paper-icon-button-light\" aria-label=\"" + label + "\"><span class=\"material-icons chevron_" + side + "\" aria-hidden=\"true\"></span></button>";
const buttons = "<div is=\"emby-scrollbuttons\" class=\"emby-scrollbuttons padded-right\">" + arrow("left", "Previous") + arrow("right", "Next") + "</div>";

function desktop() {
    return document.documentElement.classList.contains("layout-desktop") && matchMedia("(pointer: fine)").matches;
}

function settle(element) {
    element.parentNode?.querySelector(".cardPadder")?.classList.add("lazy-hidden-children");
    return;
}

function reveal(element) {
    element.style.backgroundImage = "url(\"" + element.getAttribute("data-src") + "\")";
    element.removeAttribute("data-src");
    element.classList.add("lazy-image-fadein-fast");
    element.addEventListener("animationend", () => settle(element), { once: true });
    return;
}

function scroller(frame) {
    frame.classList.add("emby-scroller");
    frame.setAttribute("data-scroll-mode-x", "custom");
    frame.querySelector(":scope > .scrollSlider")?.style.setProperty("white-space", "nowrap");
    if (desktop()) {
        frame.insertAdjacentHTML("beforebegin", buttons);
        frame.parentNode.classList.add("emby-scroller-container");
    }
    bindScrollers(frame.parentNode);
    return;
}

function container(element) {
    element.classList.add("itemsContainer");
    element.refreshItems = () => {
        if (!element.fetchData) {
            return Promise.resolve();
        }
        return element.fetchData().then((result) => {
            const items = result.Items ?? result;
            element.parentContainer?.classList.toggle("hide", !items.length);
            element.innerHTML = element.getItemsHtml(items);
            element.querySelectorAll(".lazy[data-src]").forEach((image) => setTimeout(() => reveal(image), 300 + Math.random() * 600));
            element.closest(".emby-scroller")?.scroller?.reload();
            return;
        });
    };
    element.resume = (options) => {
        element.paused = false;
        return options?.refresh ? element.refreshItems() : Promise.resolve();
    };
    element.pause = () => {
        element.paused = true;
        return;
    };
    element.notifyRefreshNeeded = () => element.refreshItems();
    return;
}

function playstate(button) {
    const played = button.getAttribute("data-played") === "true";
    button.classList.add("emby-button");
    button.classList.toggle("playstatebutton-played", played);
    button.querySelector(".material-icons")?.classList.add(played ? "playstatebutton-icon-played" : "playstatebutton-icon-unplayed");
    button.setAttribute("aria-label", played ? "Watched" : "Mark played");
    return;
}

function rating(button) {
    const favorite = button.getAttribute("data-isfavorite") === "true";
    button.classList.add("emby-button");
    button.classList.toggle("ratingbutton-withrating", favorite);
    if (favorite) {
        button.querySelector(".material-icons")?.classList.add("ratingbutton-icon-withrating");
    }
    button.setAttribute("aria-label", favorite ? "Favorite" : "Add to favorites");
    return;
}

const upgrades = {
    "emby-scroller": scroller,
    "emby-itemscontainer": container,
    "paper-icon-button-light": (button) => button.classList.add("paper-icon-button-light"),
    "emby-playstatebutton": playstate,
    "emby-ratingbutton": rating
};

function upgrade(element) {
    const run = upgrades[element.getAttribute("is")];
    if (!run || upgraded.has(element)) {
        return;
    }
    upgraded.add(element);
    if (element.getAttribute("is") !== "emby-scroller" || !element.classList.contains("emby-scroller")) {
        run(element);
    }
    return;
}

function sweep(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }
    [node, ...node.querySelectorAll("[is]")].filter((element) => element.hasAttribute("is")).forEach(upgrade);
    return;
}

export function watchElements() {
    new MutationObserver((records) => {
        records.forEach((record) => record.addedNodes.forEach(sweep));
        return;
    }).observe(document.body, { childList: true, subtree: true });
    return;
}
