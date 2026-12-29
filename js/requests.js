const running = new Set();
const state = {
    ended: 0
};

function begin() {
    const request = {
        started: performance.now()
    };
    running.add(request);
    return request;
}

function finish(request) {
    if (running.delete(request)) {
        state.ended = performance.now();
    }
    return;
}

export function quiet(since) {
    if ([...running].some((request) => request.started >= since)) {
        return 0;
    }
    return performance.now() - Math.max(since, state.ended);
}

export function start() {
    const ask = window.fetch;
    const send = XMLHttpRequest.prototype.send;
    window.fetch = function (...details) {
        const request = begin();
        const answer = ask.apply(this, details);
        answer.then(() => finish(request), () => finish(request));
        return answer;
    };
    XMLHttpRequest.prototype.send = function (...details) {
        const request = begin();
        this.addEventListener("loadend", () => finish(request), { once: true });
        return send.apply(this, details);
    };
    return;
}
