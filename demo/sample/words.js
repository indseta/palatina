import { reword } from "./js/wording.js";

function change(node) {
    if (!node.parentElement?.closest(".palatina-menu") && !node.matches?.(".palatina-menu")) {
        reword(node);
    }
    return;
}

new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach(change));
    return;
}).observe(document.body, { childList: true, subtree: true });
