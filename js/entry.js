import { cover, mirror } from "./mirror.js";
import { kept } from "./skeleton.js";

function source(backdrop) {
    return backdrop.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "";
}

function reflect(backdrop) {
    const url = source(backdrop);
    const image = new Image();
    image.src = url;
    image.decode().then(() => {
        if (backdrop.isConnected && source(backdrop) === url) {
            mirror(backdrop, image, 0);
        }
        return;
    }).catch(() => undefined);
    return;
}

function started(event) {
    if (!event.target.matches?.(".layout-mobile .itemBackdrop")) {
        return;
    }
    if (event.animationName === "palatina-ready" && source(event.target)) {
        reflect(event.target);
        return;
    }
    if (["palatina-wait", "palatina-shine"].includes(event.animationName) && !kept(event.target)) {
        cover(event.target);
    }
    return;
}

export function start() {
    document.addEventListener("animationstart", started, true);
    return;
}
