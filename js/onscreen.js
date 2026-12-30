import { picture } from "./picture.js";

const places = ".displayingBackdropImage, .itemBackdrop, .palatina-rotation > div:last-child, .palatina-spotlight-art.is-shown";
const sizes = ["maxWidth", "width", "maxHeight", "height", "fillWidth", "fillHeight", "quality"];

export function unsized(options) {
    return options?.type === "Backdrop" && !sizes.some((name) => options[name]);
}

export function onscreen(owner) {
    const shown = [...document.querySelectorAll(places)].filter((element) => element.getClientRects().length).map(picture);
    return shown.filter((url) => url.includes("/Items/" + owner + "/")).at(-1) ?? "";
}
