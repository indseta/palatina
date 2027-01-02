import { element } from "./element.js";

export function visit(id, serverId) {
    const link = element("a", "");
    link.href = "#/details?id=" + id + "&serverId=" + serverId;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    return;
}
