const key = "palatina-sample-reveal";
const modes = [
    {
        value: "",
        label: "Reveal: pan"
    },
    {
        value: "fade",
        label: "Reveal: fade"
    },
    {
        value: "focus",
        label: "Reveal: fade and sharpen"
    }
];

function current() {
    return modes.find((mode) => mode.value === localStorage.getItem(key)) ?? modes[0];
}

function cycle() {
    localStorage.setItem(key, modes[(modes.indexOf(current()) + 1) % modes.length].value);
    location.reload();
    return;
}

export function startReveal() {
    const mode = current();
    if (mode.value) {
        document.documentElement.dataset.palatinaReveal = mode.value;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sample-reveal";
    button.textContent = mode.label;
    button.addEventListener("click", cycle);
    document.documentElement.append(button);
    return;
}
