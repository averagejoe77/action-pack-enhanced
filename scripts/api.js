import { formatNumber, getUsableActivities, hasFollowUp, isFastForward } from "./utils.js";
import { openCompendiumBrowser } from "./compendium-browser.js";
import { premiumGate } from "./premium/premium-gate.js";
import { PREMIUM_CONFIG } from "./premium/premium-config.js";

export class ActionPackAPI {
    constructor() {
        this.masteryRules = {
            "Fighter": { 
                type: "table", 
                values: [
                    {"level": 1, "mastery": 3},
                    {"level": 2, "mastery": 3},
                    {"level": 3, "mastery": 3},
                    {"level": 4, "mastery": 4},
                    {"level": 5, "mastery": 4},
                    {"level": 6, "mastery": 4},
                    {"level": 7, "mastery": 4},
                    {"level": 8, "mastery": 4},
                    {"level": 9, "mastery": 4},
                    {"level": 10, "mastery": 5},
                    {"level": 11, "mastery": 5},
                    {"level": 12, "mastery": 5},
                    {"level": 13, "mastery": 5},
                    {"level": 14, "mastery": 5},
                    {"level": 15, "mastery": 5},
                    {"level": 16, "mastery": 6},
                    {"level": 17, "mastery": 6},
                    {"level": 18, "mastery": 6},
                    {"level": 19, "mastery": 6},
                    {"level": 20, "mastery": 6}
                ]
            },
            "Barbarian": {
                type: "table",
                values: [
                    {"level": 1, "mastery": 2},
                    {"level": 2, "mastery": 2},
                    {"level": 3, "mastery": 2},
                    {"level": 4, "mastery": 3},
                    {"level": 5, "mastery": 3},
                    {"level": 6, "mastery": 3},
                    {"level": 7, "mastery": 3},
                    {"level": 8, "mastery": 3},
                    {"level": 9, "mastery": 3},
                    {"level": 10, "mastery": 4},
                    {"level": 11, "mastery": 4},
                    {"level": 12, "mastery": 4},
                    {"level": 13, "mastery": 4},
                    {"level": 14, "mastery": 4},
                    {"level": 15, "mastery": 4},
                    {"level": 16, "mastery": 4},
                    {"level": 17, "mastery": 4},
                    {"level": 18, "mastery": 4},
                    {"level": 19, "mastery": 4},
                    {"level": 20, "mastery": 4}
                ]
            },
            "Ranger": { type: "constant", value: 2 },
            "Rogue": { type: "constant", value: 2 },
            "Paladin": { type: "constant", value: 2 }
        };
    }

    /**
     * Updates an actor's HP
     * @param {Actor} actor 
     * @param {number} value 
     */
    async updateHP(actor, value) {
        if (!actor) return;
        return actor.update({ "system.attributes.hp.value": value });
    }

    /**
     * Damages an actor. Temporary hit points are used up first.
     * @param {Actor} actor
     * @param {number} amount
     */
    async damage(actor, amount) {
        if (!actor || !(amount > 0)) return;
        return actor.applyDamage(amount);
    }

    /**
     * Heals an actor, up to its maximum
     * @param {Actor} actor
     * @param {number} amount
     */
    async heal(actor, amount) {
        if (!actor || !(amount > 0)) return;
        const hp = actor.system.attributes.hp;
        return this.updateHP(actor, Math.min(hp.value + amount, Math.max(hp.value, hp.effectiveMax ?? hp.max)));
    }

    /**
     * Updates an actor's Temp HP
     * @param {Actor} actor 
     * @param {number} value 
     */
    async updateTempHP(actor, value) {
        if (!actor) return;
        return actor.update({ "system.attributes.hp.temp": value });
    }

    /**
     * Updates an actor's XP
     * @param {Actor} actor 
     * @param {number} value 
     */
    async updateXP(actor, value) {
        if (!actor) return;
        return actor.update({ "system.details.xp.value": value });
    }

    /**
     * Sets how many coins of one denomination an actor has
     * @param {Actor} actor
     * @param {string} key A key of CONFIG.DND5E.currencies, such as "gp"
     * @param {number} value
     */
    async updateCurrency(actor, key, value) {
        if (!actor || !(key in (actor.system.currency ?? {}))) return;
        return actor.update({ [`system.currency.${key}`]: Math.max(0, Math.floor(Number(value) || 0)) });
    }

    /**
     * Trades small coins up as far as gold: copper into silver, silver and electrum into gold.
     * Unlike dnd5e's convertCurrency, it never turns gold into platinum.
     * @param {Actor} actor
     */
    async consolidateCurrency(actor) {
        const currency = { ...(actor?.system.currency ?? {}) };
        const config = CONFIG.DND5E.currencies;
        let changed = false;
        for (const [from, to] of [["cp", "sp"], ["sp", "gp"], ["ep", "gp"]]) {
            const rate = config[from]?.conversion / config[to]?.conversion;
            if (!(from in currency) || !(to in currency) || !Number.isInteger(rate) || currency[from] < rate) continue;
            currency[to] += Math.floor(currency[from] / rate);
            currency[from] %= rate;
            changed = true;
        }
        if (changed) return actor.update({ "system.currency": currency });
    }

    /**
     * Performs a Short Rest
     * @param {Actor} actor 
     */
    async shortRest(actor) {
        if (!actor) return;
        return actor.shortRest();
    }

    calculateMaxMasteries(actor) {
        let maxMasteries = 1; // Default for "Weapon Master" feat if no class has it

        for (const cls of actor.itemTypes.class) {
            const rule = this.masteryRules[cls.name];
            if (rule) {
                let count = 0;
                if (rule.type === "constant") {
                    count = rule.value;
                } else if (rule.type === "table") {
                    const level = cls.system.levels;
                    const entry = rule.values.find(v => v.level === level);
                    count = entry ? entry.mastery : 0;
                }

                if (count > maxMasteries) {
                    maxMasteries = count;
                }
            }
        }
        return maxMasteries;
    }

    /**
     * Performs a Long Rest. rest-masteries.js then asks for weapon masteries, as after any other long rest
     * @param {Actor} actor
     */
    async longRest(actor) {
        if (!actor) return;
        return actor.longRest();
    }

    /**
     * Asks which weapons to use the mastery of: those the actor carries, and those already chosen
     * @param {Actor} actor
     */
    async promptMasterySelection(actor) {
        const localize = (key, data = {}) => game.i18n.format(`action-pack-enhanced.mastery-dialog.${key}`, data);
        const current = new Set(actor.system.traits.weaponProf.mastery.value);
        const choices = new Map(); // Base item -> { mastery, img }
        for (const { name, img, system } of actor.itemTypes.weapon) {
            const baseItem = system.type?.baseItem;
            if (name !== "Unarmed Strike" && system.mastery && baseItem && !choices.has(baseItem)) {
                choices.set(baseItem, { mastery: system.mastery, img });
            }
        }
        for (const baseItem of current) if (!choices.has(baseItem)) choices.set(baseItem, {});
        if (!choices.size) return;

        const max = this.calculateMaxMasteries(actor);
        const escape = foundry.utils.escapeHTML;
        const rows = [...choices].map(([baseItem, { mastery, img }]) => {
            const label = baseItem.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());
            const detail = mastery ? CONFIG.DND5E.weaponMasteries[mastery]?.label ?? mastery : localize("not-carried");
            return `
                <label class="ape-mastery-choice">
                    <input type="checkbox" name="mastery" value="${escape(baseItem)}" ${current.has(baseItem) ? "checked" : ""}>
                    ${img ? `<img src="${escape(img)}" alt="">` : `<i class="fas fa-sword ape-mastery-icon"></i>`}
                    <span class="ape-mastery-name"><b>${escape(label)}</b><span>${escape(detail)}</span></span>
                    <i class="fas fa-check ape-mastery-check"></i>
                </label>`;
        });

        const getInputs = (dialog) => [...dialog.element.querySelectorAll('input[name="mastery"]')];
        const selected = await foundry.applications.api.DialogV2.wait({
            classes: ["ape-dialog"],
            position: { width: 380 },
            window: { title: localize("title") },
            content: `
                <div class="ape-mastery-hint"><span><b class="ape-mastery-actor">${escape(actor.name)}</b>${localize("hint")}</span><b class="ape-mastery-count"></b></div>
                <div class="ape-mastery-choices">${rows.join("")}</div>`,
            rejectClose: false,
            render: (event, dialog) => {
                // No more can be ticked once the limit is reached
                const limit = () => {
                    const inputs = getInputs(dialog);
                    const count = inputs.filter(i => i.checked).length;
                    inputs.forEach(i => { i.disabled = count >= max && !i.checked; });
                    dialog.element.querySelector(".ape-mastery-count").textContent = `${count} / ${max}`;
                };
                getInputs(dialog).forEach(i => i.addEventListener("change", limit));
                limit();
            },
            buttons: [
                {
                    action: "update",
                    label: localize("update"),
                    default: true,
                    callback: (event, button, dialog) => getInputs(dialog).filter(i => i.checked).map(i => i.value)
                },
                { action: "cancel", label: game.i18n.localize("Cancel"), callback: () => null }
            ]
        });
        if (Array.isArray(selected)) await actor.update({ "system.traits.weaponProf.mastery.value": selected });
    }

    /**
     * Rolls Initiative for the actor in the current combat
     * @param {Actor} actor 
     */
    async rollInitiative(actor) {
        if (!game.combat) return;
        const combatant = game.combat.combatants.find(c => c.actor === actor);
        if (combatant) {
            return game.combat.rollInitiative([combatant.id]);
        }
    }

    /**
     * End the current turn
     */
    async endTurn() {
        if (game.combat) {
            return game.combat.nextTurn();
        }
    }

    /**
     * Opens the Actor Sheet
     * @param {Actor} actor 
     */
    openSheet(actor) {
        if (actor) {
            actor.sheet.render(true);
        }
    }

    /**
     * Rolls a Death Saving Throw
     * @param {Actor} actor 
     */
    async rollDeathSave(actor, event) {
        return actor.rollDeathSave({ event });
    }

    /**
     * Rolls several of a class' Hit Dice at once as a single roll/chat card, then spends
     * the dice and applies the healing. Mirrors Actor5e#rollHitDie: each die adds the CON
     * modifier and has a floor of 1 (modern rules) or 0 (legacy rules).
     * @param {Actor} actor
     * @param {Item} cls      The class item whose hit dice are spent
     * @param {number} count  Number of hit dice to roll
     */
    async rollHitDice(actor, cls, count) {
        if (!actor || !cls) return;
        const { denomination, value, spent } = cls.system.hd;
        count = Math.min(count, value);
        if (count < 1) {
            ui.notifications.error(game.i18n.format("DND5E.HitDiceWarn", { name: actor.name, formula: denomination }));
            return null;
        }

        const minimumValue = dnd5e.settings.rulesVersion === "modern" ? 1 : 0;
        const formula = Array(count).fill(`max(${minimumValue}, 1${denomination} + @abilities.con.mod)`).join(" + ");
        const roll = new CONFIG.Dice.BasicRoll(formula, actor.getRollData());
        await roll.evaluate();

        // The expanded formula repeats the per-die expression `count` times, so store a compact
        // version for the chat card (swapped in by the renderChatMessageHTML hook in main.js).
        const conMod = actor.system.abilities.con.mod;
        const displayFormula = `max(${minimumValue}, 1${denomination} ${conMod < 0 ? "-" : "+"} ${Math.abs(conMod)}) x ${count}`;

        const flavor = `${game.i18n.localize("DND5E.HitDiceRoll")}: ${cls.name} (${count}${denomination})`;
        await roll.toMessage({
            speaker: ChatMessage.implementation.getSpeaker({ actor }),
            flavor,
            "flags.dnd5e.roll": { type: "hitDie" },
            "flags.action-pack-enhanced.hitDiceFormula": displayFormula
        }, { rollMode: game.settings.get("core", "rollMode") });

        // Healing goes through calculateDamage so healing modifiers apply, capped at max HP.
        const hp = actor.system.attributes.hp;
        const calculated = actor.calculateDamage([{ type: "healing", value: roll.total }], { invertHealing: false });
        const healing = calculated ? calculated.amount : roll.total;
        const dhp = Math.max(0, Math.min(Math.max(0, hp.effectiveMax) - hp.value, healing));

        await cls.update({ "system.hd.spent": spent + count });
        if (dhp) await actor.update({ "system.attributes.hp.value": hp.value + dhp });
        return roll;
    }

    /**
     * Rolls an Ability Check
     * @param {Actor} actor 
     * @param {string} abilityId 
     */
    async rollAbilityCheck(actor, abilityId, event) {
        return actor.rollAbilityCheck({ event, ability: abilityId });
    }

    /**
     * Rolls a Saving Throw
     * @param {Actor} actor 
     * @param {string} abilityId 
     */
    async rollSavingThrow(actor, abilityId, event) {
        return actor.rollSavingThrow({ event, ability: abilityId });
    }

    /**
     * Rolls a Skill
     * @param {Actor} actor 
     * @param {string} skillId 
     * @param {boolean} fastForward 
     */
    async rollSkill(actor, skillId, event, fastForward = false) {
        return actor.rollSkill({ event, skill: skillId }, { fastForward });
    }

    /**
     * Adjusts Spell Slots
     * @param {Actor} actor 
     * @param {string} groupName 
     * @param {number} slotIndex 
     */
    async adjustSpellSlot(actor, groupName, slotIndex) {
        const slot = slotIndex + 1;
        const current = actor.system.spells?.[groupName]?.value;
        if (current !== undefined) {
            const key = `system.spells.${groupName}.value`;
            const newValue = current !== slot ? slot : slot - 1;
            return actor.update({ [key]: newValue });
        }
    }

    /**
     * Spends or regains legendary actions or resistances
     * @param {Actor} actor
     * @param {"legact"|"legres"} key
     * @param {number} index    The pip clicked: a filled one is spent along with those after it, an empty one regained
     */
    async adjustLegendary(actor, key, index) {
        const { max, spent } = actor.system.resources[key];
        const left = index < max - spent ? index : index + 1;
        return actor.update({ [`system.resources.${key}.spent`]: max - left });
    }

    /**
     * Uses an item, asking which activity first when it offers a choice
     * @param {Item} item
     * @param {Event} event
     * @param {object} [options]
     * @param {boolean} [options.choose]    Ask whenever there is more than one activity
     */
    async rollItem(item, event, { choose = false } = {}) {
        if (!item) return;

        // Item Macro Support
        if (!game.modules.get("wire")?.active && game.modules.get("itemacro")?.active && game.settings.get("itemacro", "defaultmacro")) {
            if (item.hasMacro()) {
                item.executeMacro();
                return;
            }
        }
        if (getUsableActivities(item).length > 1 && (choose || (!isFastForward(event) && hasFollowUp(item)))) {
            const activity = await this._chooseActivity(item);
            return activity?.use({ event });
        }
        return item.use({ event });
    }

    // dnd5e's own dialog, less the activities Midi-QOL reserves for automation
    async _chooseActivity(item) {
        const ids = new Set(getUsableActivities(item).map(a => a.id));
        class ChoiceDialog extends dnd5e.applications.activity.ActivityChoiceDialog {
            async _prepareContext(options) {
                const context = await super._prepareContext(options);
                context.activities = context.activities.filter(a => ids.has(a.id));
                return context;
            }
        }
        return ChoiceDialog.create(item);
    }

    /**
     * Rolls Item Recharge
     * @param {Item} item 
     */
    async rollRecharge(item) {
        return item.system.uses.rollRecharge();
    }

    /**
     * Gets Item Chat Data for Description
     * @param {Item} item 
     */
    async getItemDescription(item) {
        const chatData = await item.getChatData({ secrets: item.actor.isOwner });
        
        // Helper to format properties
        const activationType = item.system?.activation?.type || "";
        const activationValue = item.system?.activation?.value || "";
        
        let castingTime = "";
        if (activationValue === "") {
            castingTime = activationType.charAt(0).toUpperCase() + activationType.slice(1);
        } else if (activationValue && activationType) {
            castingTime = `${activationValue} ${activationType.charAt(0).toUpperCase() + activationType.slice(1)}`;
        }

        return {
            description: chatData.description,
            properties: {
                castingTime,
                range: this._formatRange(item),
                duration: this._formatDuration(item)
            }
        };
    }

    /**
     * Toggles inspiration on an actor
     * @param {Actor} actor 
     */
    async toggleInspiration(actor) {
        if (!actor) return;
        return actor.update({ "system.attributes.inspiration": !actor.system.attributes.inspiration });
    }

    _formatRange(item) {
        const value = item.system?.range?.value;
        const units = item.system?.range?.units;
        if (value && units) return `${value} ${units}`;
        if (units) return units;
        return "";
    }

    _formatDuration(item) {
        const value = item.system?.duration?.value;
        const units = item.system?.duration?.units;
        if (value && units) return `${value} ${units}`;
        if (units) return units === "inst" ? "Instantaneous" : units;
        return "";
    }

    /**
     * Sets a weapon set item
     * @param {Actor} actor 
     * @param {number} setIndex 
     * @param {string} slot 'main' or 'off'
     * @param {string} itemUuid 
     */
    async setWeaponSetItem(actor, setIndex, slot, itemUuid, rarity) {
        if (!actor) return;
        const sets = actor.getFlag("action-pack-enhanced", "weaponSets") || [];
        // Ensure sets structure exists up to this index
        for (let i = 0; i <= setIndex; i++) {
            if (!sets[i]) sets[i] = { main: null, off: null, active: false };
        }

        // Validate Item Constraints
        const newItem = fromUuidSync(itemUuid);
        if (newItem) {
            const otherSlot = slot === 'main' ? 'off' : 'main';
            const otherItemUuid = sets[setIndex][otherSlot];
            const errors = [];

            // Quantity Check: Cannot equip same item twice if quantity is 1
            if (otherItemUuid === itemUuid && newItem.system?.quantity === 1) {
                errors.push(game.i18n.localize("action-pack-enhanced.warning.quantity-limit") || "Not enough quantity to equip in both slots.");
            }

            // Two-Handed Restriction
            if (newItem.system.properties?.has("two")) {
                if (otherItemUuid) {
                    const otherItem = fromUuidSync(otherItemUuid);
                    if (otherItem && otherItem.system.properties?.has("two")) {
                        errors.push(game.i18n.localize("action-pack-enhanced.warning.two-handed") || "You cannot have two two-handed weapons in the same set.");
                    }
                }
            }

            if (errors.length > 0) {
                errors.forEach(err => ui.notifications.warn(err));
                return;
            }
        }

        sets[setIndex][slot] = itemUuid;
        await actor.setFlag("action-pack-enhanced", "weaponSets", sets);

        // If this set is active, re-equip to ensure the new item is equipped
        if (sets[setIndex].active) {
            return this.equipWeaponSet(actor, setIndex);
        }
    }

    /**
     * Clears a weapon set item
     * @param {Actor} actor 
     * @param {number} setIndex 
     * @param {string} slot 'main' or 'off'
     */
    async clearWeaponSetItem(actor, setIndex, slot) {
        if (!actor) return;
        const sets = actor.getFlag("action-pack-enhanced", "weaponSets") || [];
        if (sets[setIndex]) {
            sets[setIndex][slot] = null;
            // If set is now empty, mark inactive
            if (!sets[setIndex].main && !sets[setIndex].off) {
                sets[setIndex].active = false;
            }
            return actor.setFlag("action-pack-enhanced", "weaponSets", sets);
        }
    }

    /**
     * Equips a weapon set
     * @param {Actor} actor 
     * @param {number} setIndex 
     */
    async equipWeaponSet(actor, setIndex) {
        if (!actor) return;
        const sets = actor.getFlag("action-pack-enhanced", "weaponSets");
        if (!sets || !sets[setIndex]) return;

        const targetSet = sets[setIndex];
        
        // Prevent equipping empty sets
        if (!targetSet.main && !targetSet.off) return;

        // Update active state in flags
        const newSets = sets.map((s, i) => ({ ...s, active: i === setIndex }));
        await actor.setFlag("action-pack-enhanced", "weaponSets", newSets);

        const updates = [];

        // Get all weapons
        const weapons = actor.itemTypes.weapon.filter(w => w.name !== "Unarmed Strike");
        // get shield if actor has one
        const shield = actor.itemTypes.equipment.find(e => e.name.includes("Shield"));
        if (shield) {
            weapons.push(shield);
        }
        
        // Determine items to equip
        const itemsToEquip = new Set();
        if (targetSet.main) itemsToEquip.add(targetSet.main);
        if (targetSet.off) itemsToEquip.add(targetSet.off);

        for (const weapon of weapons) {
            const shouldBeEquipped = itemsToEquip.has(weapon.uuid);
            if (weapon.system.equipped !== shouldBeEquipped) {
                updates.push({ _id: weapon.id, "system.equipped": shouldBeEquipped });
            }
        }

        if (updates.length > 0) {
            await actor.updateEmbeddedDocuments("Item", updates);
        }
    }

    /**
     * Update Exhaustion Level
     * @param {Actor} actor 
     * @param {number} level 
     */
    async updateExhaustion(actor, level) {
        if (!actor) return;
        return actor.update({ "system.attributes.exhaustion": level });
    }

    /**
     * Toggle a condition on/off for an actor
     * @param {Actor} actor
     * @param {string} conditionId
     */
    async toggleCondition(actor, conditionId) {
        if (!actor) return;
        return actor.toggleStatusEffect(conditionId);
    }

    /**
     * Ends everything an actor is concentrating on
     * @param {Actor} actor
     */
    async endConcentration(actor) {
        if (!actor) return;
        if (actor.concentration?.effects?.size) return actor.endConcentration();
        return actor.toggleStatusEffect("concentrating", { active: false });
    }

    /**
     * Checks whether the current user has spell/inventory management entitlement,
     * warning the user if not.
     */
    _checkManageAccess() {
        if (premiumGate.can(PREMIUM_CONFIG.featureId)) return true;
        ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.premium-locked"));
        return false;
    }

    /**
     * Opens APE's compendium browser, to add spells or items to the actor
     * @param {Actor} actor
     * @param {"spell"|"inventory"} category
     */
    async addItemFromCompendium(actor, category) {
        if (!actor) return;
        if (!this._checkManageAccess()) return;
        return openCompendiumBrowser(actor, category, this);
    }

    /**
     * Adds an item from a compendium to the actor. Containers bring their contents.
     * @param {Actor} actor
     * @param {string} uuid
     * @param {string} [classId]   Identifier of the class a multiclass character learns the spell for
     */
    async addCompendiumItem(actor, uuid, classId) {
        if (!this._checkManageAccess()) return null;
        const source = await fromUuid(uuid);
        if (!source) {
            ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found"));
            return null;
        }

        const data = await source.constructor.createWithContents([source]);
        const classes = actor.spellcastingClasses ?? {};
        // With one spellcasting class, the system links the spell to it by itself
        if (source.type === "spell" && classes[classId] && Object.keys(classes).length > 1) {
            foundry.utils.mergeObject(data[0], {
                system: { sourceItem: `class:${classId}`, method: classes[classId].spellcasting.type }
            });
        }
        const [item] = await actor.createEmbeddedDocuments("Item", data, { keepId: true });
        return item;
    }

    /**
     * Turns one of the actor's items, or a new one, into a magic item by putting a compendium item's enchantment on it
     * @param {Actor} actor
     * @param {object} enchantment
     * @param {string} enchantment.uuid         The compendium item that holds the enchantment
     * @param {string} enchantment.activityId   Its enchant activity
     * @param {string} enchantment.effectId     The enchantment itself
     * @param {object} target
     * @param {string} [target.itemId]          An item the actor has
     * @param {string} [target.uuid]            A compendium item to add to the actor first
     */
    async addEnchantedItem(actor, { uuid, activityId, effectId }, target) {
        if (!this._checkManageAccess()) return null;
        const activity = (await fromUuid(uuid))?.system.activities?.get(activityId);
        if (!activity) {
            ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found"));
            return null;
        }

        let item = target.itemId ? actor.items.get(target.itemId) : await this.addCompendiumItem(actor, target.uuid);
        if (!item) return null;
        let isNew = !target.itemId;
        // Enchant one of a stack of weapons, but a whole stack of ammunition
        const { quantity } = item.system;
        if (!isNew && quantity > 1 && item.type !== "consumable") {
            const data = foundry.utils.mergeObject(item.toObject(), { system: { quantity: 1, equipped: false } });
            await item.update({ "system.quantity": quantity - 1 });
            [item] = await actor.createEmbeddedDocuments("Item", [data]);
            isNew = true;
        }

        const effect = await activity.applyEnchantment(effectId, item);
        if (!effect) {
            if (!target.itemId) await item.delete();
            return null;
        }
        // Before version 6, dnd5e only adds an enchantment's extra effects and activities when it is used from chat
        if (!effect.system?.collectRiders) {
            await effect.createRiderEnchantments({ dnd5e: { enchantmentProfile: effectId, activityId } });
        }
        return item;
    }

    /**
     * Equips or unequips an item
     * @param {Item} item
     */
    async toggleEquipped(item) {
        return item.update({ "system.equipped": !item.system.equipped });
    }

    /**
     * Attunes to an item or ends the attunement. Refuses to go over the actor's limit.
     * @param {Item} item
     */
    async toggleAttuned(item) {
        const { value, max } = item.actor.system.attributes.attunement ?? {};
        if (!item.system.attuned && value >= max) {
            ui.notifications.warn(game.i18n.format("action-pack-enhanced.warning.attunement-max-reached", { name: item.actor.name, max }));
            return;
        }
        return item.update({ "system.attuned": !item.system.attuned });
    }

    /**
     * Updates an item's quantity
     * @param {Item} item
     * @param {number} quantity
     */
    async updateItemQuantity(item, quantity) {
        if (!item) return;
        if (!this._checkManageAccess()) return;
        const qty = Math.max(0, Math.floor(Number(quantity) || 0));
        if (qty === item.system.quantity) return;
        return item.update({ "system.quantity": qty });
    }

    /**
     * Toggles a spell between prepared/unprepared. No-op for non-"spell" methods
     * or spells that are always prepared. Refuses to prepare a spell if doing so
     * would exceed its class' (or subclass', if it supplies the spellcasting) limit.
     * @param {Item} item
     */
    async toggleSpellPrepared(item) {
        if (!item || item.type !== "spell") return;
        if (!this._checkManageAccess()) return;
        if (item.system.method !== "spell" || item.system.prepared === 2) return;

        const preparing = item.system.prepared !== 1;
        if (preparing && item.system.level > 0) {
            const cls = item.actor?.spellcastingClasses?.[item.system.classIdentifier];
            const prep = cls?.spellcasting?.preparation;
            if (prep?.max && prep.value >= prep.max) {
                ui.notifications.warn(game.i18n.format("action-pack-enhanced.warning.prepared-max-reached", {
                    class: cls.name,
                    max: prep.max
                }));
                return;
            }
        }

        return item.update({ "system.prepared": preparing ? 1 : 0 });
    }

    /**
     * Deletes an item from its actor after a confirmation dialog
     * @param {Item} item
     */
    async deleteItem(item) {
        if (!item) return;
        if (!this._checkManageAccess()) return;

        const confirmed = await foundry.applications.api.DialogV2.confirm({
            classes: ["ape-dialog"],
            window: { title: game.i18n.localize("action-pack-enhanced.dialog.delete-item-title") },
            content: `<p>${game.i18n.format("action-pack-enhanced.dialog.delete-item-content", { name: item.name })}</p>`,
            modal: true,
            rejectClose: false,
            yes: { class: "ape-danger", icon: "fas fa-trash", label: game.i18n.localize("action-pack-enhanced.dialog.delete") },
            no: { icon: "fas fa-times", label: game.i18n.localize("action-pack-enhanced.dialog.cancel") }
        });
        if (!confirmed) return;

        return item.delete();
    }
}
