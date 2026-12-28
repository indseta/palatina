const names = ["Column", "Like Home", "Centered"];
const html = document.documentElement;
const bar = document.createElement("div");
const state = {
    current: 1
};

function arrange() {
    const page = document.querySelector(".itemDetailPage:not(.hide)");
    bar.hidden = !page;
    if (!page) {
        return;
    }
    const logo = page.querySelector(".detailLogo");
    const ribbon = page.querySelector(".detailRibbon");
    const wrapper = page.querySelector(".detailPageWrapperContainer");
    page.classList.toggle("sample-logo", Boolean(logo) && !logo.classList.contains("hide"));
    if (logo && state.current === 1) {
        ribbon.prepend(logo);
    } else if (logo) {
        wrapper.before(logo);
    }
    return;
}

function choose(index) {
    state.current = index;
    html.setAttribute("data-sample-layout", String(index + 1));
    [...bar.children].forEach((button, position) => button.toggleAttribute("data-current", position === index));
    arrange();
    return;
}

bar.className = "sample-layouts";
bar.hidden = true;
names.forEach((name, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = index + 1 + "  " + name;
    button.addEventListener("click", () => choose(index));
    bar.append(button);
    return;
});
html.append(bar);
choose(1);
document.addEventListener("viewshow", () => setTimeout(arrange, 0), true);
window.addEventListener("hashchange", () => setTimeout(arrange, 0));
