import { onShow } from "./router.js";

function gather(page) {
    const ribbon = page.querySelector(".detailRibbon");
    if (!ribbon || page.querySelector(".palatina-facts")) {
        return;
    }
    const facts = document.createElement("div");
    facts.className = "palatina-facts";
    facts.append(page.querySelector(".itemDetailsGroup"), page.querySelector(".trackSelections"));
    ribbon.prepend(page.querySelector(".detailLogo"));
    ribbon.querySelector(".mainDetailButtons").before(page.querySelector(".detailSectionContent"));
    ribbon.append(facts);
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
