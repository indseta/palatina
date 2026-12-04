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
    document.addEventListener("viewshow", unpaged);
    return;
}
