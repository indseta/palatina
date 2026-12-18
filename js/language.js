export function english() {
    const lang = document.documentElement.lang.toLowerCase();
    return !lang || lang.startsWith("en");
}
