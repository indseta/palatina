import { onShow } from "./router.js";

function unpaged() {
    const user = window.ApiClient?.getCurrentUserId();
    const key = user + "-libraryPageSize";
    try {
        if (user && localStorage.getItem(key) !== "0") {
            localStorage.setItem(key, "0");
        }
    } catch {
        return;
    }
    return;
}

export function start() {
    unpaged();
    onShow(unpaged);
    return;
}
