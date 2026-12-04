const found = new Map();

export function lookup(client, id) {
    if (!found.has(id)) {
        found.set(id, client.getItem(client.getCurrentUserId(), id).catch((error) => {
            found.delete(id);
            throw error;
        }));
    }
    return found.get(id);
}
