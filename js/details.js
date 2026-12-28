import { onShow } from "./router.js";

function gather(page) {
    const content = page.querySelector(".detailSectionContent");
    const rows = page.querySelector(".detailPageSecondaryContainer");
    if (!content || !rows || page.querySelector(".palatina-credits")) {
        return;
    }
    const credits = document.createElement("div");
    const title = document.createElement("h2");
    credits.className = "verticalSection detailVerticalSection palatina-credits";
    title.className = "sectionTitle sectionTitle-cards";
    title.textContent = "Details";
    credits.append(title, page.querySelector(".itemDetailsGroup"));
    content.after(page.querySelector(".trackSelections"));
    rows.append(credits);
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
