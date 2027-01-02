const veiled = "palatina-veiled";
const name = "palatina-veil";
const leaving = "palatina-veil-leaving";
const upright = window.matchMedia("(orientation: portrait)");
const paint = 50;
const turning = 450;
const state = {
    veil: null,
    timer: 0,
    settle: null
};

export function portrait() {
    return upright.matches;
}

function remove(veil) {
    veil.remove();
    if (state.veil === veil) {
        state.veil = null;
        document.documentElement.classList.remove(veiled);
    }
    return;
}

function lift() {
    const veil = state.veil;
    upright.removeEventListener("change", state.settle);
    veil.classList.add(leaving);
    Promise.allSettled(veil.getAnimations().map((animation) => animation.finished)).then(() => (veil.classList.contains(leaving) ? remove(veil) : null));
    return;
}

function cover() {
    clearTimeout(state.timer);
    upright.removeEventListener("change", state.settle);
    if (!state.veil) {
        state.veil = document.createElement("div");
        state.veil.className = name;
        state.veil.setAttribute("aria-hidden", "true");
        document.body.append(state.veil);
        document.documentElement.classList.add(veiled);
    }
    state.veil.classList.remove(leaving);
    return;
}

export function hide(wanted, patience, act) {
    cover();
    state.settle = () => {
        if (upright.matches === (wanted === "portrait")) {
            clearTimeout(state.timer);
            state.timer = setTimeout(lift, turning);
        }
        return;
    };
    upright.addEventListener("change", state.settle);
    state.timer = setTimeout(lift, paint + patience);
    setTimeout(act, paint);
    return;
}
