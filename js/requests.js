const reading = ["GET", "HEAD", "OPTIONS"];
const background = /\/(sessions|syncplay|displaypreferences|clientlog|playingitems|livestreams|userfavoriteitems|userplayeditems|favoriteitems|playeditems|useritems)(\/|\?|$)|\/playbackinfo|\/activeencodings|\/quickconnect\/initiate|\/remotesearch\/(?!apply|subtitles)/i;
const running = new Set();
const methods = new WeakMap();
const handlers = [];
const state = {
    ended: 0,
    wrote: 0
};

function begin(method, url) {
    const request = {
        started: performance.now(),
        writes: !reading.includes(method.toUpperCase()) && !background.test(url)
    };
    running.add(request);
    handlers.forEach((handler) => handler());
    return request;
}

function finish(request) {
    if (running.delete(request)) {
        state.ended = performance.now();
        if (request.writes) {
            state.wrote = state.ended;
        }
        setTimeout(() => handlers.forEach((handler) => handler()));
    }
    return;
}

export function writing(since) {
    return [...running].some((request) => request.writes && request.started >= since);
}

export function asking(since) {
    return [...running].some((request) => request.started >= since);
}

export function written(since) {
    return performance.now() - Math.max(since, state.wrote);
}

export function quiet(since) {
    if (asking(since)) {
        return 0;
    }
    return performance.now() - Math.max(since, state.ended);
}

export function onRequest(handler) {
    handlers.push(handler);
    return;
}

export function start() {
    const ask = window.fetch;
    const { open, send } = XMLHttpRequest.prototype;
    window.fetch = function (...details) {
        const [target, options] = details;
        const request = begin(options?.method ?? target?.method ?? "GET", String(target?.url ?? target));
        const answer = ask.apply(this, details);
        answer.then(() => finish(request), () => finish(request));
        return answer;
    };
    XMLHttpRequest.prototype.open = function (...details) {
        methods.set(this, [String(details[0]), String(details[1])]);
        return open.apply(this, details);
    };
    XMLHttpRequest.prototype.send = function (...details) {
        const request = begin(...(methods.get(this) ?? ["GET", ""]));
        this.addEventListener("loadend", () => finish(request), { once: true });
        return send.apply(this, details);
    };
    return;
}
