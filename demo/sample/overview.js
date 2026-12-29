import { translate } from "./js/wording.js";

export function bindOverview(root) {
    root.querySelectorAll(".detail-clamp-text").forEach((overview) => {
        const button = overview.parentElement.querySelector(".overview-expand");
        if (!button) {
            return;
        }
        button.classList.toggle("hide", Math.abs(overview.scrollHeight - overview.offsetHeight) <= 2);
        button.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            const clamped = overview.classList.toggle("detail-clamp-text");
            button.textContent = translate(clamped ? "Show more" : "Show less");
            return;
        });
        return;
    });
    return;
}
