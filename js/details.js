import { onShow } from "./router.js";

function gather(page) {
    const content = page.querySelector(".detailSectionContent");
    if (!content || page.querySelector(".palatina-facts")) {
        return;
    }
    const facts = document.createElement("div");
    facts.className = "palatina-facts";
    facts.append(...[page.querySelector(".trackSelections"), page.querySelector(".itemDetailsGroup")].filter(Boolean));
    content.after(facts);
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
