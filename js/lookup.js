const found = new Map();
const asking = new Map();

function facts(item) {
    return JSON.stringify([item.Type, item.BackdropImageTags, item.ParentBackdropItemId, item.ParentBackdropImageTags, item.ImageTags]);
}

function ask(client, id) {
    if (!asking.has(id)) {
        asking.set(id, client.getItem(client.getCurrentUserId(), id).then((item) => {
            found.set(id, item);
            return item;
        }).finally(() => asking.delete(id)));
    }
    return asking.get(id);
}

export function lookup(client, id, use) {
    const known = found.get(id);
    if (known) {
        use(known);
    }
    ask(client, id).then((item) => {
        if (!known || facts(known) !== facts(item)) {
            use(item);
        }
        return;
    }).catch(() => null);
    return;
}
