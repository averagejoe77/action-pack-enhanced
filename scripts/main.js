import { ActionPackDataBuilder } from "./data-builder.js";
import { ActionPackAPI } from "./api.js";
import { registerSettings } from "./settings.js";
import { premiumGate } from "./premium/premium-gate.js";
import { PREMIUM_CONFIG } from "./premium/premium-config.js";
import { versionCheck } from "./version-check.js";
import { registerAnalytics } from "./analytics.js";
import { registerDragTargeting } from "./drag-target.js";
import { registerTokenHighlight } from "./token-highlight.js";
import { registerRestMasteries } from "./rest-masteries.js";
import "./components/ape-app.js";

let lastKnownActiveActor;
let currentlyActiveActor;
let api;
let dataBuilder;

export function fudgeToActor(candidate) {
    if (candidate instanceof CONFIG.Actor.documentClass) {
        return candidate;
    } else if (candidate instanceof CONFIG.Token.documentClass) {
        return candidate.object.actor;
    } else {
        // console.warn('Expected', candidate, 'to be actor');
    }
}

function updateCombatStatus() {
    const actors = canvas.tokens.controlled.map(t => t.actor);
    const app = document.querySelector('#ape-app');
    if (!app) return;

    // We can just add/remove classes on the custom element itself if we want
    if (game.combat && actors.includes(currentlyActiveActor)) {
        app.classList.add("is-current-combatant");
    } else {
        app.classList.remove("is-current-combatant");
    }
}

Hooks.on("ready", async () => {
    // Mount the Lit App
    // Check if already exists to avoid duplicate on reloads if not full reload
    if (!document.querySelector('#ape-app')) {
        const app = document.createElement('ape-app');
        app.id = 'ape-app'; // Keep ID for CSS
        app.classList.add("ape-container");
        // if the taskbar module is installed, add a class to indicate that
        if (game.modules.get("foundry-taskbar")) {
            app.classList.add("has-taskbar");
        }
        // insert the app into the DOM before the element with id 'interface'
        const interfaceElement = document.getElementById('interface');
        if(interfaceElement) {
            document.body.insertBefore(app, interfaceElement);
        }

        // Initialize API
        api = new ActionPackAPI();
        app.api = api;
    }

    lastKnownActiveActor = game.combat?.turns.find(c => c.id == game.combat?.current.combatantId)?.actor;
    currentlyActiveActor = lastKnownActiveActor;

    if (isTrayAlwaysOn()) {
        $('#ape-app').addClass("is-open always-on");
    }

    // Populate cached entitlements before the first render if the GM is already connected. Only a GM's connection matters - refresh() no-ops for players anyway, but skipping the call for them avoids a pointless isAuthenticated() check.
    if (game.user.isGM && premiumGate.isAuthenticated()) {
        await premiumGate.refresh();
    }

    updateTrayState();

    // Fire-and-forget: don't delay the initial render on a network round-trip. The version badge just picks up the result on the next tray update once it resolves.
    if (game.user.isGM) {
        versionCheck.check().then(() => {
            updateTray();
            versionCheck.announce();
        });
    }
});

// Multi hit dice rolls (ActionPackAPI#rollHitDice) store a compact formula like "max(1, 1d6 + 2) x 3" - show that instead of the per-die expression repeated N times.
// Done at render time so the stored roll stays a normal, valid Roll.
Hooks.on("renderChatMessageHTML", (message, html) => {
    const displayFormula = message.getFlag("action-pack-enhanced", "hitDiceFormula");
    if (!displayFormula) return;
    html.querySelectorAll(".dice-formula").forEach(el => {
        if (el.textContent.trim() !== "???") el.textContent = displayFormula;
    });
});

function isTrayAutoHide() {
    const config = game.settings.get("action-pack-enhanced", "tray-display");
    return config === "selected" || config === "auto";
}

function isTrayAlwaysOn() {
    const config = game.settings.get("action-pack-enhanced", "tray-display");
    return config === "always";
}

function getActiveActors() {
    const controlled = canvas.tokens.controlled.filter(t => ["character", "npc"].includes(t.actor?.type))
    if (controlled.length) {
        // Several tokens can share one linked actor
        return [...new Set(controlled.map(token => token.actor))];
    }
    if (game.user.character && game.settings.get("action-pack-enhanced", "assume-default-character")) {
        return [game.user.character];
    }
    return [];
}

Hooks.on("controlToken", async () => {
    updateTrayState();
});

Hooks.on("updateActor", (actor) => {
    if (getActiveActors().includes(actor)) {
        updateTray();
    }
});

// Re-renders a single ape-actor element in place, reading straight off the live actor document. Much cheaper than updateTray(), which rebuilds sections/items for every actor via the data builder - overkill for attributes (exhaustion, AC, HP) that ape-actor already reads directly off `actor` rather than from precomputed actorData.
function refreshActorElement(actor) {
    const el = document.querySelector(`ape-actor[data-actor-uuid="${actor.uuid}"]`);
    if (el) el.requestUpdate();
}

function checkActiveEffectUpdate(effect) {
    if (getActiveActors().includes(effect.parent)) {
        refreshActorElement(effect.parent);
    }
    // Enchantments change an item's name, rarity, etc. without updating the item itself
    if (effect.parent?.documentName === "Item") checkItemUpdate(effect.parent);
}

// Exhaustion (and other status conditions) are tracked via ActiveEffects that dnd5e syncs asynchronously after the actor's "updateActor" hook already fired, so the tray needs its own refresh once that sync completes or the display lags by one change.
Hooks.on("createActiveEffect", (effect) => {
    checkActiveEffectUpdate(effect);
});

Hooks.on("updateActiveEffect", (effect) => {
    checkActiveEffectUpdate(effect);
});

Hooks.on("deleteActiveEffect", (effect) => {
    checkActiveEffectUpdate(effect);
});

function checkItemUpdate(item) {
    if (getActiveActors().includes(item.actor)) {
        updateTray();
    }
}

Hooks.on("updateItem", (item) => {
    checkItemUpdate(item);
});

Hooks.on("deleteItem", (item) => {
    checkItemUpdate(item);
});

Hooks.on("createItem", (item) => {
    checkItemUpdate(item);
});

Hooks.on("updateSetting", (setting) => {
    if (setting.key === "action-pack-enhanced.patreon-auth-data"
        || setting.key === "action-pack-enhanced.patreon-gm-entitlement") {
        updateTray();
    }
});

Hooks.on("updateCombat", (combat) => {
    currentlyActiveActor = combat.turns.find(c => c.id == combat.current.combatantId)?.actor
    updateCombatStatus();
    lastKnownActiveActor = currentlyActiveActor;
});

Hooks.on("createCombatant", (combatant) => {
    if (getActiveActors().includes(combatant.actor)) {
        updateTray();
    }
});

Hooks.on("updateCombatant", (combatant, changes) => {
    if (getActiveActors().includes(combatant.actor)) {
        updateTray();
    }
});

Hooks.on("deleteCombat", (combat) => {
    if (!game.combat) {
        currentlyActiveActor = null;
        lastKnownActiveActor = null;
        updateCombatStatus();
    }
})

Hooks.on("init", () => {
    registerSettings({
        updateTray,
        updateTrayState,
        resetScroll: () => {
            const app = document.querySelector('ape-app');
            // scroll reset handled by app reactivity or re-render
        }
    });
    registerAnalytics();
    registerTokenHighlight();
    registerRestMasteries(() => api);
});

Hooks.on('getSceneControlButtons', (controls) => {
    if (game.settings.get("action-pack-enhanced", "use-control-button") && !isTrayAlwaysOn()) {
        const tokenTools = controls.tokens.tools;
        if (tokenTools) {
            tokenTools.apeApp = {
                name: "apeApp",
                title: game.i18n.localize("action-pack-enhanced.control-icon"),
                icon: 'fas fa-user-shield',
                visible: true,
                onClick: () => {
                    $('#ape-app').toggleClass("is-open");
                    document.querySelector('#ape-app')?.updateHighlight();
                },
                button: 1
            };
        }
    }
});

function updateTrayState() {
    const $app = $('#ape-app');
    if (isTrayAutoHide()) {
        const controlled = canvas.tokens.controlled.filter(t => ["character", "npc"].includes(t.actor?.type));
        if (controlled.length) {
            $app.addClass("is-open");
        } else {
            $app.removeClass("is-open");
        }
    }

    if (isTrayAlwaysOn()) {
        $app.addClass("is-open always-on");
    } else {
        $app.removeClass("always-on");
    }

    updateCombatStatus();
    updateTray();
}

async function updateTray() {
    // Tokens can be controlled while the canvas first draws, before the tray is mounted
    const app = document.querySelector('#ape-app');
    if (!app) return;

    if (!dataBuilder) dataBuilder = new ActionPackDataBuilder();

    const actors = getActiveActors();

    const builtData = dataBuilder.build(actors, { /* scrollPosition stub */ });

    function prefix(tgt, str) {
        return tgt ? [str, tgt].join("-") : tgt;
    }

    const iconSize = prefix(game.settings.get("action-pack-enhanced", "icon-size"), "icon");
    const traySize = game.settings.get("action-pack-enhanced", "tray-size");
    const showSpellDots = game.settings.get("action-pack-enhanced", "show-spell-dots");
    const showSpellUses = game.settings.get("action-pack-enhanced", "show-spell-uses");
    const showWeaponMastery = game.settings.get("action-pack-enhanced", "show-weapon-mastery");
    const allAbilities = Object.entries(CONFIG.DND5E.abilities);
    const abilityColumns = [
        allAbilities.slice(0, 3),
        allAbilities.slice(3, 6)
    ].map(column => column.map(([key, config]) => ({ key, label: config.label, abbreviation: config.abbreviation ?? key })));

    // Resolved before touching app.data/app.globalData - if this throws for any reason,
    // we fall back to locked rather than leaving app.data set with app.globalData still
    // undefined (ape-app would then render <ape-actor> children with no globalData at all).
    let canManage = false;
    try {
        canManage = premiumGate.can(PREMIUM_CONFIG.featureId);
    } catch (e) {
        console.error("action-pack-enhanced | premiumGate.can() failed, defaulting to locked", e);
    }

    // remove all the tray-* and icon-* classes
    Array.from(app.classList).forEach(c => {
        if (c.startsWith("tray-") || c.startsWith("icon-")) app.classList.remove(c);
    });
    app.classList.add(iconSize);
    app.classList.add(prefix(traySize, "tray"));
    app.data = {
        actors: builtData,
    };
    app.globalData = {
        abilityColumns,
        showSpellDots,
        showSpellUses,
        showWeaponMastery,
        traySize,
        canManage
    };
    // API is already set on init
}

Hooks.on("dnd5e.getItemContextOptions", (item, options) => {
    if (item.system.activation?.type && item.system.activation.type !== "none") {
        if (item.getFlag("action-pack-enhanced", "hidden")) {
            options.push({
                name: game.i18n.localize("action-pack-enhanced.item-context.show"),
                icon: "<i class='fas fa-eye'></i>",
                callback: async () => {
                    await item.setFlag("action-pack-enhanced", "hidden", false);
                    updateTray();
                }
            });
        } else {
            options.push({
                name: game.i18n.localize("action-pack-enhanced.item-context.hide"),
                icon: "<i class='fas fa-eye-slash'></i>",
                callback: async () => {
                    await item.setFlag("action-pack-enhanced", "hidden", true);
                    updateTray();
                }
            });
        }
    }
});

registerDragTargeting(() => api);
