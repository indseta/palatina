const state = {
    title: ""
};

function remember(event) {
    const button = event.target.closest?.(".btnAddTextItem");
    if (button) {
        state.title = button.closest(".editableListviewContainer")?.querySelector("h2")?.textContent.trim() ?? "";
    }
    return;
}

function name(node) {
    const title = node.querySelector?.("#txtInput")?.closest(".formDialog")?.querySelector(".formDialogHeaderTitle");
    if (title && !title.textContent.trim()) {
        title.textContent = state.title;
        state.title = "";
    }
    return;
}

export function start() {
    document.addEventListener("click", remember, true);
    new MutationObserver((changes) => changes.forEach((change) => change.addedNodes.forEach(name))).observe(document.body, { childList: true });
    return;
}
