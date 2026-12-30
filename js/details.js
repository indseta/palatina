import { onShow } from "./router.js";

function gather(page) {
    const ribbon = page.querySelector(".detailRibbon");
    if (!ribbon || page.querySelector(".palatina-facts")) {
        return;
    }
    const facts = document.createElement("div");
    facts.className = "palatina-facts";
    const group = page.querySelector(".itemDetailsGroup");
    facts.append(group, page.querySelector(".trackSelections"));
    ribbon.prepend(page.querySelector(".detailLogo"));
    ribbon.querySelector(".mainDetailButtons").before(page.querySelector(".detailSectionContent"));
    ribbon.append(facts);
    plain(group);
    new MutationObserver(() => plain(group)).observe(group, {
        childList: true,
        subtree: true
    });
    return;
}

function plain(group) {
    group.querySelectorAll(".detailsGroupItem a:not([href*='studioId'])").forEach((link) => {
        const parent = link.parentNode;
        link.replaceWith(link.textContent);
        parent.normalize();
        return;
    });
    return;
}

function rename(page) {
    const title = page.querySelector(".nextUpSection > .sectionTitle");
    if (title) {
        title.textContent = "Continue Watching";
    }
    return;
}

export function start() {
    onShow((page) => {
        const details = page.classList.contains("itemDetailPage");
        document.documentElement.classList.toggle("palatina-details", details);
        if (details) {
            gather(page);
            rename(page);
        }
        return;
    });
    return;
}
