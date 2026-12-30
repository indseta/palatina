import { shuffle } from "./shuffle.js";

export function deal(count, last) {
    const order = shuffle([...Array(count).keys()]);
    if (count > 1 && order[0] === last) {
        order.push(order.shift());
    }
    return order;
}
