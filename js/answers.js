const watched = new WeakSet();
const handlers = [];

function pass(item) {
    handlers.forEach((handler) => handler(item));
    return;
}

export function listen(client) {
    if (!client || watched.has(client)) {
        return;
    }
    watched.add(client);
    const ask = client.getItem;
    client.getItem = function (...details) {
        const answer = ask.apply(this, details);
        answer.then(pass).catch(() => null);
        return answer;
    };
    return;
}

export function onItem(handler) {
    handlers.push(handler);
    return;
}
