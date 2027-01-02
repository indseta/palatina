const lacking = "palatina-no-fullscreen";

function confined() {
    return !document.fullscreenEnabled && !document.webkitFullscreenEnabled;
}

function strip(video) {
    const { play } = video;
    video.controls = false;
    video.play = function () {
        const result = play.call(this);
        result?.catch((error) => {
            if (error.name === "NotAllowedError") {
                video.controls = true;
            }
            return;
        });
        return result;
    };
    return;
}

function claim(video) {
    if (video.controls) {
        strip(video);
    }
    if (confined()) {
        Object.defineProperty(video, "webkitEnterFullscreen", { value: undefined });
    }
    return;
}

function added(node) {
    if (node.nodeType === Node.ELEMENT_NODE && node.matches(".videoPlayerContainer")) {
        node.querySelectorAll("video.htmlvideoplayer").forEach(claim);
    }
    return;
}

export function start() {
    document.documentElement.classList.toggle(lacking, confined());
    new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(added))).observe(document.body, {
        childList: true
    });
    return;
}
