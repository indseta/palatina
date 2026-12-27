import { alike, genre, genres, rated, recent } from "./queries.js";
import { shuffle } from "./shuffle.js";

const plenty = {
    Movie: 8,
    Series: 5
};
const names = {
    Movie: "Movies",
    Series: "Shows"
};
const least = 4;
const tries = 4;

function themed(client, type, found, minimum) {
    return found?.[type + "Count"] >= minimum && {
        title: found.Name + " " + names[type],
        load: () => genre(client, type, found)
    };
}

function acclaimed(client, type) {
    return rated(client, type).then((items) => items.length < least ? null : {
        title: "Top Rated " + names[type],
        load: () => Promise.resolve(items)
    });
}

function related(client, sources) {
    if (!sources.length) {
        return Promise.resolve(null);
    }
    const [source, ...rest] = sources;
    return alike(client, source.id).then((items) => items.length < least ? related(client, rest) : {
        title: "Because You Watched " + source.name,
        load: () => Promise.resolve(items)
    });
}

function either(first, second) {
    const [one, other] = shuffle([first, second]);
    return one().then((found) => found ?? other());
}

function distinct(shows, movies) {
    const used = movies.slice(0, 2).map((item) => item.Name);
    return shows.filter((item) => !used.includes(item.Name)).concat(shows.filter((item) => used.includes(item.Name)));
}

export const picks = 5;

export function suggestions(client) {
    const movies = genres(client, "Movie", plenty.Movie).catch(() => []);
    const shows = Promise.all([genres(client, "Series", plenty.Series).catch(() => []), movies]).then(([found, used]) => distinct(found, used));
    const movie = (index, minimum) => movies.then((found) => themed(client, "Movie", found[index], minimum) || null);
    const show = (index, minimum) => shows.then((found) => themed(client, "Series", found[index], minimum) || null);
    const kinds = [
        () => movie(0, 1),
        () => show(0, 1),
        () => recent(client).then((sources) => related(client, shuffle(sources).slice(0, tries))),
        () => either(() => acclaimed(client, "Movie"), () => movie(1, least)),
        () => either(() => acclaimed(client, "Series"), () => show(1, least))
    ];
    return kinds.map((kind) => kind().catch(() => null));
}
