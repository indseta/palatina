import { onShow } from "./router.js";

function reorder(page) {
    const content = page.querySelector(".detailSectionContent");
    const tracks = page.querySelector(".trackSelections");
    if (content && tracks && content.nextElementSibling !== tracks) {
        content.after(tracks);
    }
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
            reorder(page);
            rename(page);
        }
        return;
    });
    return;
}
