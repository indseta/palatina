const key = "palatina-sample-wave";
const speed = 0.8;
const slope = 0.268;

function on() {
    return localStorage.getItem(key) === "1";
}

function tag(scroller) {
    if (scroller.hasAttribute("data-palatina-frame") || !scroller.querySelector(".itemsContainer")) {
        return;
    }
    const box = scroller.getBoundingClientRect();
    if (!box.width) {
        return;
    }
    const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const band = Math.min(Math.max(box.width * 0.9, 6 * unit), Math.max(12 * unit, innerWidth * 0.36));
    const travel = (box.width + box.height * slope + band) / speed;
    scroller.setAttribute("data-palatina-frame", "");
    scroller.style.setProperty("--palatina-skeleton-cycle", (travel * 2 / 1000).toFixed(2) + "s");
    return;
}

function sweep() {
    document.querySelectorAll(":is(.emby-scroller, [is='emby-scroller'])").forEach(tag);
    return;
}

function toggle() {
    localStorage.setItem(key, on() ? "0" : "1");
    location.reload();
    return;
}

export function startWave() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sample-wave";
    button.textContent = on() ? "Shine: one wave" : "Shine: in step";
    button.addEventListener("click", toggle);
    document.documentElement.append(button);
    if (on()) {
        sweep();
        new MutationObserver(sweep).observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    return;
}
