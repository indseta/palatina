const waiting = "palatina-poster-waiting";
const tickets = new WeakMap();

function show(video, ticket) {
    if (tickets.get(video) === ticket) {
        video.classList.remove(waiting);
    }
    return;
}

function settled(video) {
    const zooms = video.parentElement?.getAnimations() ?? [];
    return Promise.allSettled(zooms.map((zoom) => zoom.finished));
}

function hold(video) {
    if (!video.poster) {
        return;
    }
    const ticket = {};
    const image = new Image();
    tickets.set(video, ticket);
    video.classList.add(waiting);
    image.src = video.poster;
    image.decode().catch(() => null).then(() => settled(video)).then(() => show(video, ticket));
    return;
}

function watch(player) {
    const video = player.querySelector("video.htmlvideoplayer");
    if (!video) {
        return;
    }
    hold(video);
    video.addEventListener("playing", () => show(video, tickets.get(video)));
    new MutationObserver(() => hold(video)).observe(video, {
        attributes: true,
        attributeFilter: ["poster"]
    });
    return;
}

function added(node) {
    if (node.nodeType === Node.ELEMENT_NODE && node.matches(".videoPlayerContainer-onTop")) {
        watch(node);
    }
    return;
}

export function start() {
    new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(added))).observe(document.body, {
        childList: true
    });
    return;
}
