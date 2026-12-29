export function picture(element) {
    return element.getAttribute("data-url") || (element.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "");
}
