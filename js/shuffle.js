export function shuffle(items) {
    const keyed = items.map((item) => {
        return {
            item: item,
            order: Math.random()
        };
    });
    return keyed.sort((a, b) => a.order - b.order).map((entry) => entry.item);
}
