const selector = ".MuiAppBar-root > .MuiToolbar-root:first-child";

export function start() {
    const root = document.documentElement;
    const resize = new ResizeObserver((entries) => {
        entries.forEach((entry) => root.style.setProperty("--palatina-header-height", entry.borderBoxSize[0].blockSize + "px"));
        return;
    });
    const state = { toolbar: null };
    const sync = () => {
        const toolbar = document.querySelector(selector);
        if (toolbar !== state.toolbar) {
            if (state.toolbar) {
                resize.unobserve(state.toolbar);
            }
            if (toolbar) {
                resize.observe(toolbar);
            }
            state.toolbar = toolbar;
        }
        const split = Boolean(toolbar?.nextElementSibling?.matches(".MuiToolbar-root"));
        const nav = Boolean(toolbar?.querySelector(":scope > .MuiStack-root > :nth-child(2)"));
        toolbar?.classList.toggle("mui-fixed", split);
        toolbar?.classList.toggle("palatina-header-nav", nav);
        root.classList.toggle("palatina-header-pill", nav);
        root.classList.toggle("palatina-header-split", split);
        return;
    };
    sync();
    new MutationObserver(sync).observe(document.body, {
        childList: true,
        subtree: true
    });
    return;
}
