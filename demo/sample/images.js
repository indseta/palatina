const latency = {
    min: 60,
    spread: 390
};
const cached = {
    min: 10,
    spread: 30
};
const seen = new Set();

function ended(event) {
    const element = event.target;
    requestAnimationFrame(() => {
        element.parentNode?.querySelector(".cardPadder")?.classList.add("lazy-hidden-children");
        return;
    });
    element.removeEventListener("animationend", ended);
    return;
}

function fill(element, url) {
    element.classList.add("lazy-hidden");
    element.addEventListener("animationend", ended);
    const range = seen.has(url) ? cached : latency;
    setTimeout(() => {
        const preload = new Image();
        preload.addEventListener("load", () => requestAnimationFrame(() => {
            seen.add(url);
            element.style.backgroundImage = "url('" + url + "')";
            element.removeAttribute("data-src");
            element.classList.add("lazy-image-fadein-fast");
            element.classList.remove("lazy-hidden");
            return;
        }));
        preload.src = url;
        return;
    }, range.min + Math.random() * range.spread);
    return;
}

function empty(element) {
    element.removeEventListener("animationend", ended);
    element.parentNode?.querySelector(".cardPadder")?.classList.remove("lazy-hidden-children");
    const url = element.style.backgroundImage.slice(4, -1).replace(/["']/g, "");
    element.style.backgroundImage = "none";
    element.setAttribute("data-src", url);
    element.classList.remove("lazy-image-fadein-fast", "lazy-image-fadein");
    element.classList.add("lazy-hidden");
    return;
}

function check(entry) {
    const element = entry.target;
    const url = element.getAttribute("data-src");
    if (entry.isIntersecting) {
        if (url) {
            fill(element, url);
        }
        return;
    }
    if (!url) {
        empty(element);
    }
    return;
}

export function lazyChildren(root) {
    const found = root.getElementsByClassName("lazy");
    if (!found.length) {
        return;
    }
    const observer = new IntersectionObserver((entries) => entries.forEach(check), {
        rootMargin: "50%",
        threshold: 0
    });
    Array.from(found).forEach((element) => observer.observe(element));
    return;
}

function show(image) {
    image.style.transition = "0.1s";
    image.style.opacity = "1";
    return;
}

function watch(image, observer) {
    if (image.dataset.loading) {
        return;
    }
    image.dataset.loading = "true";
    observer.unobserve(image);
    const range = seen.has(image.src) ? cached : latency;
    const loaded = new Promise((resolve) => {
        if (image.complete) {
            resolve();
            return;
        }
        image.addEventListener("load", resolve, { once: true });
        return;
    });
    setTimeout(() => loaded.then(() => {
        seen.add(image.src);
        show(image);
        return;
    }), range.min + Math.random() * range.spread);
    return;
}

function pictures(root) {
    const found = [...root.querySelectorAll(".cardImageContainer > div > img")];
    if (!found.length) {
        return;
    }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
            watch(entry.target, observer);
        }
        return;
    }), {
        rootMargin: "50%",
        threshold: 0
    });
    found.forEach((image) => {
        image.style.transition = "none";
        image.style.opacity = "0";
        observer.observe(image);
        return;
    });
    return;
}

function hold(element) {
    const url = element.style.backgroundImage.slice(4, -1).replace(/["']/g, "");
    element.style.backgroundImage = "";
    element.setAttribute("data-src", url);
    element.classList.remove("lazy-image-fadein", "lazy-image-fadein-fast", "lazy-hidden", "palatina-shown");
    element.parentNode?.querySelector(".cardPadder")?.classList.remove("lazy-hidden-children");
    return;
}

function banner(element) {
    const url = element.style.backgroundImage.slice(4, -1).replace(/["']/g, "");
    element.style.backgroundImage = "";
    element.classList.remove("lazy-image-fadein", "lazy-image-fadein-fast", "palatina-shown");
    fill(element, url);
    return;
}

export function loadImages(root) {
    root.querySelectorAll(":is(.cardImageContainer, .listItemImage, .detailLogo).lazy[style*='url(']").forEach(hold);
    root.querySelectorAll(".itemBackdrop[style*='url(']").forEach(banner);
    root.querySelectorAll(".palatina-shown").forEach((element) => element.classList.remove("palatina-shown"));
    lazyChildren(root);
    pictures(root);
    return;
}
