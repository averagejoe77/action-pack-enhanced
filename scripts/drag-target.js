// Drag an item from the tray onto a token: the token becomes the target, then the item is used.

import { getTokenAt, getTokenUnderMouse, pickTargets, previewTarget } from "./target-picker.js";

// Deliberately not "Item" - Foundry and other modules (e.g. Item Piles) act on dropped Items.
export const DRAG_TYPE = "ActionPackItem";

// A drag's data can't be read until it is dropped, so remember what left the tray
// in order to preview the target on the way.
let draggedItem = null;

/**
 * Begin dragging an item out of the tray.
 * @param {DragEvent} event
 * @param {Item} item
 */
export function startItemDrag(event, item) {
    event.stopPropagation();
    event.dataTransfer.setData("text/plain", JSON.stringify({
        type: DRAG_TYPE,
        uuid: item.uuid,
        actionPack: true
    }));
    const icon = event.currentTarget.querySelector(".ape-item-icon");
    if (icon) event.dataTransfer.setDragImage(icon, icon.offsetWidth / 2, icon.offsetHeight / 2);
    draggedItem = item;
}

export function endItemDrag() {
    draggedItem = null;
    previewTarget(null);
}

// Spells that split into rays or darts, whose data often has the wrong number of targets or none
const RAYS = {
    "magic-missile": (item) => item.system.level + 2,
    "scorching-ray": (item) => item.system.level + 1,
    "eldritch-blast": (item) => {
        const level = item.actor?.system.details?.level || item.actor?.system.details?.cr || 1;
        return 1 + [5, 11, 17].filter(l => level >= l).length;
    }
};

// Whether a higher spell slot would give a spell more targets, and the actor has one left
function canUpcastTargets(item, activities) {
    const level = item.system.level;
    if (item.type !== "spell" || !level) return false;
    const isCounted = [item, ...activities].some(source => {
        const target = source === item ? item._source?.system?.target : source._source?.target;
        return /@(item\.level|scaling)/.test(target?.affects?.count ?? "");
    });
    if (!isCounted && !RAYS[item.system.identifier]) return false;
    return Object.values(item.actor?.system.spells ?? {}).some(slot => slot.value > 0 && slot.level > level);
}

/**
 * How an item's usable activities deal with targets.
 * @param {Item} item
 * @returns {{self: boolean, area: boolean, max: number, canExceed: boolean, pick: boolean}}
 */
export function getTargeting(item) {
    const activities = Array.from(item.system?.activities ?? []).filter(a => a.canUse !== false);
    const isSelf = a => a.target?.affects?.type === "self"
        || (a.range?.units === "self" && !a.target?.affects?.type && !a.target?.template?.type);
    const counts = activities.map(a => Number(a.target?.affects?.count)).filter(count => count > 0);
    // Only the main (first) activity decides when there is no count: 2024 Magic Missile has
    // one for the spell, then others for each single missile.
    const main = activities[0];
    const isBlank = !!main && !isSelf(main) && !main.target?.affects?.count && !main.target?.template?.type;
    const hasType = !!main?.target?.affects?.type;
    const isSpell = item.type === "spell";
    const rays = isSpell ? RAYS[item.system.identifier]?.(item) : null;
    // A blank count is "any number of creatures" to dnd5e. A spell that says nothing at all about
    // its targets could have several too; for a weapon it nearly always means one.
    const isOpen = !rays && isBlank && (hasType || (isSpell && ["attack", "save", "damage", "heal"].includes(main.type)));
    const max = rays ?? (isOpen ? Infinity : Math.max(1, ...counts));
    const canExceed = Number.isFinite(max) && canUpcastTargets(item, activities);
    return {
        // Only affects its user, so a token under the cursor is irrelevant
        self: activities.length > 0 && activities.every(isSelf),
        // Places a template, so it can be used without a token
        area: activities.some(a => !!a.target?.template?.type),
        max,
        canExceed,
        // Dropping it on a token may not be the whole choice
        pick: canExceed || (max > 1 && (Number.isFinite(max) || isSpell))
    };
}

/**
 * Handle Foundry's dropCanvasData hook.
 * @returns {false|void} false when the drop was one of ours
 */
export function onDropCanvasData(canvas, data, event, api) {
    if (data.type !== DRAG_TYPE || !data.uuid) return;
    endItemDrag();

    const item = fromUuidSync(data.uuid);
    if (!item) {
        ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found"));
        return false;
    }

    const { self, area, max, canExceed, pick } = getTargeting(item);
    const use = () => api.rollItem(item, event);
    if (self) {
        use();
        return false;
    }
    const token = getTokenAt(data);
    if (!area && (pick || !token)) {
        pickTargets(item, { max, canExceed, token, onUse: use });
        return false;
    }
    const { targets } = game.user;
    if (token && (!targets.has(token) || targets.size > max)) {
        canvas.tokens.setTargets([token.id], { mode: targets.size < max ? "acquire" : "replace" });
    }
    use();
    return false;
}

function onDragOver(event) {
    if (draggedItem) previewTarget(getTargeting(draggedItem).self ? null : getTokenUnderMouse(event));
}

export function registerDragTargeting(getApi) {
    // If the tray re-renders mid-drag the dragged row may never get its dragend
    document.addEventListener("dragstart", endItemDrag, { capture: true });
    document.addEventListener("dragover", onDragOver);
    // Covers drags cancelled with Escape or dropped outside the canvas
    document.addEventListener("dragend", endItemDrag);
    Hooks.on("dropCanvasData", (canvas, data, event) => onDropCanvasData(canvas, data, event, getApi()));
}
