import { hasWeaponMastery } from "./utils.js";

const QUERY = "action-pack-enhanced.masteries";

const waiting = new Set(); // Actors whose question is open or queued
let queue = Promise.resolve();

// One window at a time, as a whole party can rest at once
function ask(api, actor) {
    if (waiting.has(actor.uuid)) return;
    waiting.add(actor.uuid);
    queue = queue
        .then(() => api.promptMasterySelection(actor))
        .catch(e => console.error("action-pack-enhanced | Could not update weapon masteries", e))
        .finally(() => waiting.delete(actor.uuid));
}

// The player whose character this is, or else a player who owns it
function getPlayer(actor) {
    const players = game.users.filter(u => u.active && !u.isGM);
    return players.find(u => u.character?.uuid === actor.uuid)
        ?? players.find(u => actor.testUserPermission(u, "OWNER"));
}

/**
 * Asks for weapon masteries after every long rest, however it was started. The system reports a rest only to
 * the user who ran it, so when that is a GM the question is passed on to the player, if they are connected.
 * @param {function(): ActionPackAPI} getApi
 */
export function registerRestMasteries(getApi) {
    // Answers right away rather than once the player has chosen, so the GM's side isn't left waiting
    CONFIG.queries[QUERY] = async ({ uuid }) => {
        const actor = await fromUuid(uuid);
        if (!actor?.isOwner || !hasWeaponMastery(actor)) return false;
        ask(getApi(), actor);
        return true;
    };

    Hooks.on("dnd5e.restCompleted", async (actor, result) => {
        if (result.type !== "long" || !hasWeaponMastery(actor)) return;
        const player = game.user.isGM ? getPlayer(actor) : null;
        if (player) {
            try {
                if (await player.query(QUERY, { uuid: actor.uuid }, { timeout: 10000 })) return;
            } catch (e) {
                console.warn(`action-pack-enhanced | Could not ask ${player.name} for weapon masteries`, e);
            }
        }
        ask(getApi(), actor);
    });
}
