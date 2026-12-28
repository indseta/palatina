import { trimmed } from "./trim.js";

function source(logo) {
    return logo.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "";
}

export function tight(logo) {
    return source(logo).startsWith("blob:") || logo.getAttribute("data-palatina-whole") === source(logo);
}

export function tighten(logo) {
    const url = source(logo);
    if (!url || tight(logo)) {
        return Promise.resolve();
    }
    return trimmed(url).then((result) => {
        if (source(logo) !== url) {
            return;
        }
        if (result.src === url) {
            logo.setAttribute("data-palatina-whole", url);
            return;
        }
        logo.style.backgroundImage = "url(\"" + result.src + "\")";
        return;
    });
}
