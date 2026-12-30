import { picture } from "./picture.js";
import { trimmed } from "./trim.js";

export function tight(logo) {
    return picture(logo).startsWith("blob:") || logo.getAttribute("data-palatina-whole") === picture(logo);
}

export function tighten(logo) {
    const url = picture(logo);
    if (!url || tight(logo)) {
        return Promise.resolve();
    }
    return trimmed(url).then((result) => {
        if (picture(logo) !== url) {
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
