import { sharp } from "./queries.js";

const known = new Map();

function mark(section) {
    section.querySelectorAll(".card[data-id]").forEach((card) => card.classList.toggle("palatina-uhd", known.get(card.dataset.id) === true));
    return;
}

export function stamps(client, section, items) {
    const ids = items.map((item) => item.Id);
    if (!ids.length) {
        return;
    }
    sharp(client, ids).then((found) => {
        ids.forEach((id) => known.set(id, found.has(id)));
        mark(section);
        return;
    }).catch(() => null);
    return;
}

export function stamped(item) {
    return known.get(item.Id) === true;
}
