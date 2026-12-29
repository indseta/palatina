export function picture(element) {
    return element.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "";
}
