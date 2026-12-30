const wait = 300;
const stay = 3300;

function box() {
    const found = document.querySelector(".toastContainer");
    if (found) {
        return found;
    }
    const made = document.createElement("div");
    made.className = "toastContainer";
    document.body.append(made);
    return made;
}

function toast(text) {
    const element = document.createElement("div");
    element.className = "toast";
    element.textContent = text;
    box().append(element);
    setTimeout(() => element.classList.add("toastVisible"), wait);
    setTimeout(() => element.classList.add("toastHide"), wait + stay);
    setTimeout(() => element.remove(), 2 * wait + stay);
    return;
}

function message(button) {
    if (button.closest(".dialog")) {
        return button.closest(".dialog").querySelector("#selectMetadataRefreshMode") ? "Refresh queued" : "Item saved";
    }
    return "Settings saved";
}

export function bindToasts() {
    document.addEventListener("click", (event) => {
        const button = event.target.closest?.("button[type='submit']");
        if (button && !button.closest("#loginPage")) {
            toast(message(button));
        }
        return;
    }, true);
    return;
}
