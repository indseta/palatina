import { escape } from "./cards.js";
import { english } from "./language.js";

const links = "a[href^='#/quickconnect']";
const leaving = 200;
const copy = {
    title: "Quick Connect",
    text: "To sign in with Quick Connect, select the 'Quick Connect' button on the device you are logging in from and enter the displayed code below.",
    user: "User",
    code: "Quick Connect code",
    submit: "Authorize",
    close: "Close",
    done: "You have successfully authenticated your device!",
    unknown: "Unknown Quick Connect code",
    invalid: "Invalid Quick Connect code"
};
const state = {
    nodes: null,
    busy: false
};

function people(client) {
    return client.getCurrentUser().then((user) => {
        if (!user?.Policy?.IsAdministrator) {
            return {
                user: user,
                list: []
            };
        }
        return client.getUsers().then((list) => ({
            user: user,
            list: list.filter((entry) => !entry.Policy?.IsDisabled)
        })).catch(() => ({
            user: user,
            list: []
        }));
    });
}

function choice(user, list) {
    if (!list.length) {
        return "";
    }
    const options = list.map((entry) => "<option value=\"" + escape(entry.Id) + "\"" + (entry.Id === user?.Id ? " selected" : "") + ">" + escape(entry.Name) + "</option>").join("");
    return "<div class=\"selectContainer\"><div><label class=\"selectLabel\" for=\"palatinaConnectUser\">" + copy.user + "</label><select id=\"palatinaConnectUser\" class=\"emby-select-withcolor emby-select\">" + options + "</select><div class=\"selectArrowContainer\"><span class=\"selectArrow material-icons keyboard_arrow_down\" aria-hidden=\"true\"></span></div></div></div>";
}

function markup(user, list) {
    return "<button type=\"button\" class=\"paper-icon-button-light palatina-connect-close\" title=\"" + copy.close + "\" aria-label=\"" + copy.close + "\"><span class=\"material-icons close\" aria-hidden=\"true\"></span></button>"
        + "<form class=\"palatina-connect-form\" novalidate><h2 class=\"palatina-connect-title\" id=\"palatinaConnectTitle\">" + copy.title + "</h2><p class=\"palatina-connect-text\">" + copy.text + "</p>" + choice(user, list)
        + "<div class=\"inputContainer\"><label for=\"palatinaConnectCode\" class=\"inputLabel inputLabelUnfocused\">" + copy.code + "</label><input id=\"palatinaConnectCode\" class=\"emby-input\" type=\"text\" inputmode=\"numeric\" pattern=\"[0-9\\s]*\" minlength=\"6\" required autocomplete=\"off\"></div>"
        + "<p class=\"palatina-connect-error\" role=\"alert\"></p><button class=\"emby-button raised button-submit block\" type=\"submit\"><span>" + copy.submit + "</span></button></form>";
}

function done(dialog) {
    const form = dialog.querySelector(".palatina-connect-form");
    form.innerHTML = "<h2 class=\"palatina-connect-title\" id=\"palatinaConnectTitle\">" + copy.title + "</h2><p class=\"palatina-connect-text\">" + copy.done + "</p><button class=\"emby-button raised button-submit block\" type=\"button\" data-palatina-close><span>" + copy.close + "</span></button>";
    form.querySelector("button").focus();
    return;
}

function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const client = window.ApiClient;
    const input = form.querySelector("#palatinaConnectCode");
    const error = form.querySelector(".palatina-connect-error");
    const code = input.value.replace(/\s/g, "");
    if (state.busy) {
        return;
    }
    if (!form.checkValidity() || code.length < 6) {
        error.textContent = copy.invalid;
        input.focus();
        return;
    }
    error.textContent = "";
    state.busy = true;
    const url = client.getUrl("QuickConnect/Authorize", {
        code: code,
        userId: form.querySelector("#palatinaConnectUser")?.value ?? client.getCurrentUserId()
    });
    client.ajax({
        type: "POST",
        url: url
    }).then(() => {
        state.busy = false;
        done(form.closest(".dialog"));
        return;
    }).catch(() => {
        state.busy = false;
        error.textContent = copy.unknown;
        input.focus();
        return;
    });
    return;
}

function close() {
    const nodes = state.nodes;
    if (!nodes) {
        return;
    }
    state.nodes = null;
    document.removeEventListener("keydown", key, true);
    nodes.backdrop.classList.remove("dialogBackdropOpened");
    nodes.container.classList.add("palatina-connect-leaving");
    setTimeout(() => {
        nodes.backdrop.remove();
        nodes.container.remove();
        return;
    }, leaving);
    return;
}

function key(event) {
    if (event.key === "Escape" && !document.querySelector(".palatina-menu")) {
        event.preventDefault();
        event.stopPropagation();
        close();
    }
    return;
}

function pressed(event) {
    if (!event.target.closest(".dialog") || event.target.closest(".palatina-connect-close, [data-palatina-close]")) {
        close();
    }
    return;
}

function show(user, list) {
    const backdrop = document.createElement("div");
    const container = document.createElement("div");
    const dialog = document.createElement("div");
    backdrop.className = "dialogBackdrop palatina-connect-backdrop";
    container.className = "dialogContainer palatina-connect";
    dialog.className = "dialog palatina-connect-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "palatinaConnectTitle");
    dialog.innerHTML = markup(user, list);
    container.append(dialog);
    document.body.append(backdrop, container);
    state.nodes = {
        backdrop: backdrop,
        container: container
    };
    dialog.querySelector("form").addEventListener("submit", submit);
    container.addEventListener("click", pressed);
    container.addEventListener("wheel", (event) => event.preventDefault(), { passive: false });
    document.addEventListener("keydown", key, true);
    requestAnimationFrame(() => {
        backdrop.classList.add("dialogBackdropOpened");
        return;
    });
    dialog.querySelector("#palatinaConnectCode").focus({ preventScroll: true });
    return;
}

function open() {
    const client = window.ApiClient;
    if (state.nodes || state.busy) {
        return;
    }
    state.busy = true;
    people(client).catch(() => ({
        user: null,
        list: []
    })).then(({ user, list }) => {
        state.busy = false;
        show(user, list);
        return;
    });
    return;
}

function click(event) {
    const link = event.target.closest?.(links);
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !english() || !window.ApiClient) {
        return;
    }
    event.preventDefault();
    if (!link.closest(".MuiPopover-root")) {
        event.stopPropagation();
    }
    open();
    return;
}

export function start() {
    window.addEventListener("click", click, true);
    return;
}
