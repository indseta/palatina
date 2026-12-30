import { texts } from "./texts.js";
import { translate } from "./wording.js";

const rows = "#sort-popover [role='menuitem']";
const dropped = ["CriticRating", "DatePlayed", "OfficialRating", "PlayCount", "SeriesDatePlayed"];
const options = dropped.map((name) => `.selectSortBy > option[value^="${name}"]`).join();
const names = ["OptionCriticRating", "OptionDatePlayed", "OptionParentalRating", "OptionPlayCount"].map((key) => texts[key]);

function unwanted(row) {
    return names.includes(translate(row.textContent.trim()));
}

function drop() {
    [...document.querySelectorAll(rows)].filter(unwanted).forEach((row) => {
        row.hidden = true;
        row.setAttribute("aria-disabled", "true");
        return;
    });
    document.querySelectorAll(options).forEach((option) => {
        option.hidden = true;
        return;
    });
    return;
}

export function start() {
    new MutationObserver(drop).observe(document.body, { childList: true });
    return;
}
