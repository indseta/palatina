const fields = ".selectContainer, .inputContainer, .checkboxContainer, .sliderContainer-settings, .MuiFormControl-root";
const present = ":scope > :is(.fieldDescription, .MuiFormHelperText-root)";
const texts = new Map([
    ["#txtCurrentPassword", "Leave empty if no password is set."],
    ["#txtNewPassword", "Replaces the current password."],
    ["#txtNewPasswordConfirm", "Must match the new password."],
    ["input[name='dateTimeLocale']", "Sets the regional format of dates and times."],
    ["input[name='theme']", "Sets the base color theme of Jellyfin."],
    ["input[name='dashboardTheme']", "Sets the color theme of the Dashboard."],
    ["input[name='screensaver']", "Sets the screensaver shown when Jellyfin is idle."],
    [".chkHidePlayedFromLatest", "Applies to the standard home screen only. Not used by Palatina."],
    [".chkIncludeInMyMedia", "Shows this library under My Media on the standard home screen."],
    [".chkIncludeInLatest", "Includes this library in rows such as Continue Watching and Next Up."],
    ["[id^='selectHomeSection']", "Applies to the standard home screen only. Not used by Palatina."],
    [".selectLanding", "Sets the view shown when the library opens."],
    ["#selectAllowedAudioChannels", "Audio with more channels is downmixed."],
    ["#selectAudioLanguage", "Selected first when several audio tracks are available."],
    [".chkPlayDefaultAudioTrack", "Uses the default track of the file regardless of the preferred language."],
    [".selectVideoInNetworkQuality", "Sets the maximum video quality on the home network."],
    [".selectVideoInternetQuality", "Sets the maximum video quality outside the home network."],
    [".selectChromecastVideoQuality", "Sets the maximum video quality on Google Cast devices."],
    [".selectMaxVideoWidth", "Sets the maximum resolution of transcoded video."],
    [".selectMusicInternetQuality", "Sets the maximum music quality outside the home network."],
    [".chkEpisodeAutoPlay", "Plays the next episode when the current episode ends."],
    [".selectStillWatchingOption", "Pauses playback for confirmation after a period without activity."],
    [".selectChromecastVersion", "Sets the version of the Jellyfin receiver on Google Cast devices."],
    [".selectSkipForwardLength", "Sets the length of each skip forward."],
    [".selectSkipBackLength", "Sets the length of each skip back."],
    ["#segmentTypeAction__Intro", "Sets the action when an intro starts."],
    ["#segmentTypeAction__Preview", "Sets the action when a preview starts."],
    ["#segmentTypeAction__Recap", "Sets the action when a recap starts."],
    ["#segmentTypeAction__Commercial", "Sets the action when a commercial starts."],
    ["#segmentTypeAction__Outro", "Sets the action when the credits start."],
    ["#selectSubtitleLanguage", "Selected first when several subtitles are available."],
    ["#selectTextSize", "Sets the size of the subtitle text."],
    ["#selectTextWeight", "Sets the weight of the subtitle text."],
    ["#selectFont", "Sets the font of the subtitle text."],
    ["#inputTextBackground", "Sets the color behind the subtitle text."],
    ["#inputTextColor", "Sets the color of the subtitle text."],
    ["#selectTextColor", "Sets the color of the subtitle text."],
    ["#selectDropShadow", "Sets the edge of the subtitle text."],
    [".chkPreview", "Shows a preview of the subtitle appearance."],
    [".chkSmoothScroll", "Animates scrolling."],
    ["#quickConnectPreferencesPage select", "The user to sign in on the device."],
    ["#txtQuickConnectCode", "The code shown on the device."]
]);

function owner(control) {
    const field = control.closest(fields);
    if (field) {
        return field;
    }
    const label = control.closest("label");
    label?.classList.add("checkboxContainer");
    return label;
}

function add(field, text) {
    if (!field || field.querySelector(present)) {
        return;
    }
    const element = document.createElement("div");
    element.className = field.matches(".MuiFormControl-root") ? "MuiFormHelperText-root" : "fieldDescription";
    if (field.matches(".checkboxContainer")) {
        field.classList.add("checkboxContainer-withDescription");
        element.classList.add("checkboxFieldDescription");
    }
    element.textContent = text;
    field.append(element);
    return;
}

function order(page) {
    const list = page.querySelector(".viewOrderList");
    if (!list || list.previousElementSibling?.matches(".fieldDescription")) {
        return;
    }
    const element = document.createElement("div");
    element.className = "fieldDescription";
    element.textContent = "Sets the order in which libraries are shown.";
    list.before(element);
    return;
}

export function describe(page) {
    texts.forEach((text, selector) => {
        page.querySelectorAll(selector).forEach((control) => add(owner(control), text));
        return;
    });
    order(page);
    return;
}
