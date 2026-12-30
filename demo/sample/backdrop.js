const latency = 700;
const state = {
    timer: null,
    last: "",
    turn: 0
};

function source(image) {
    return image.style.backgroundImage.slice(4, -1).replace(/["']/g, "");
}

export function backdropTag(url) {
    return url.split("/").pop();
}

function mark(image, url) {
    image.setAttribute("data-url", url + "?tag=" + backdropTag(url));
    return;
}

function reveal(background, image, url) {
    image.style.backgroundImage = "url(\"" + url + "\")";
    mark(image, url);
    image.classList.add("displayingBackdropImage", "backdropImageFadeIn");
    image.addEventListener("animationend", () => {
        image.classList.remove("backdropImageFadeIn");
        return;
    }, { once: true });
    background.classList.add("withBackdrop");
    return;
}

export function hasBackdrop() {
    return document.querySelector(".backgroundContainer.withBackdrop") !== null;
}

export function loadBackdrop(kept) {
    clearTimeout(state.timer);
    state.turn += 1;
    const turn = state.turn;
    const background = document.querySelector(".backgroundContainer.withBackdrop");
    const image = document.querySelector(".backdropImage.displayingBackdropImage");
    const url = image ? source(image) : "";
    const last = state.last;
    state.last = url;
    if (!background || !image) {
        return;
    }
    if (window.innerWidth < 1000) {
        background.classList.remove("withBackdrop");
        document.querySelectorAll(".backdropImage").forEach((layer) => {
            layer.classList.remove("displayingBackdropImage");
            layer.style.backgroundImage = "none";
            layer.removeAttribute("data-url");
            return;
        });
        return;
    }
    if (kept && url === last) {
        mark(image, url);
        return;
    }
    document.querySelectorAll(".backdropImage:not(.displayingBackdropImage)").forEach((layer) => {
        layer.style.backgroundImage = "none";
        return;
    });
    background.classList.remove("withBackdrop");
    image.classList.remove("displayingBackdropImage");
    image.style.backgroundImage = "none";
    state.timer = setTimeout(() => {
        const preload = new Image();
        preload.addEventListener("load", () => {
            if (turn === state.turn) {
                reveal(background, image, url);
            }
            return;
        }, { once: true });
        preload.src = url;
        return;
    }, latency);
    return;
}
