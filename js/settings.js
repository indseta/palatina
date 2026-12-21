import { describe } from "./descriptions.js";
import { english } from "./language.js";
import { onView } from "./router.js";

const pages = ["userProfilePage", "displayPreferencesPage", "homeScreenPreferencesPage", "languagePreferencesPage", "controlsPreferencesPage", "quickConnectPreferencesPage"];
const widgets = "input, .checkboxOutline, .MuiCheckbox-root, a";
const mouse = matchMedia("(hover: hover) and (pointer: fine)");
const watched = new WeakSet();

function picture(page) {
    const input = page.querySelector("#uploadImage");
    if (input) {
        input.setAttribute("aria-label", page.querySelector("#btnAddImage").textContent);
        input.title = "";
    }
    return;
}

function join(page) {
    page.querySelectorAll(".checkboxContainer > .fieldDescription + .fieldDescription").forEach((element) => {
        element.previousElementSibling.append(document.createElement("br"), ...element.childNodes);
        element.remove();
        return;
    });
    return;
}

function dress(page) {
    if (english()) {
        describe(page);
    }
    join(page);
    picture(page);
    return;
}

function watch(page) {
    dress(page);
    if (watched.has(page)) {
        return;
    }
    watched.add(page);
    new MutationObserver(() => dress(page)).observe(page, {
        childList: true,
        characterData: true,
        subtree: true
    });
    return;
}

function label(event) {
    if (mouse.matches && event.target.closest(".userPreferencesPage label, .dialog-content-centered label") && !event.target.closest(widgets)) {
        event.preventDefault();
        event.stopPropagation();
    }
    return;
}

export function start() {
    pages.forEach((page) => onView(page, watch));
    document.addEventListener("click", label, true);
    return;
}
