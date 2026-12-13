export function formatNumber(val) {
    if (val === undefined || val === null) return "0";
    const sign = val >= 0 ? '+' : '';
    return `${sign}${val}`;
}

// Items no longer carry a top-level system.activation - each Activity in
// system.activities has its own activation.type (e.g. "legendary", "lair").
export function getItemActivationTypes(item) {
    const activities = item.system?.activities;
    if (!activities) return new Set();
    return new Set(Array.from(activities, a => a.activation?.type).filter(Boolean));
}

// Ritual Adept (Wizard) lets a class cast its ritual spells without preparing them.
// Returns the identifiers of the classes that have it, resolved through the feature's
// advancement origin. "*" means the feature couldn't be tied to a class (e.g. added by hand).
// Whether an actor has the 2024 class feature, or the feat, that lets it use weapon masteries
export function hasWeaponMastery(actor) {
    return actor.itemTypes.feat.some(f =>
        ["weapon-mastery", "weapon-master"].includes(f.identifier) || ["Weapon Mastery", "Weapon Master"].includes(f.name));
}

// The activities a player can pick from when using an item
export function getUsableActivities(item) {
    const riders = item.flags?.dnd5e?.riders?.activity ?? [];
    return Array.from(item.system?.activities ?? []).filter(a =>
        a.canUse !== false && !riders.includes(a.id) && !a.midiProperties?.automationOnly);
}

// Activities with one of these happen at another time than the attack they come with
const OWN_TIME = new Set(["bonus", "reaction", "minute", "hour", "day", "longRest", "shortRest", "encounter",
    "turnStart", "turnEnd", "legendary", "mythic", "lair"]);

/**
 * Whether an item is an attack with one later use, such as Witch Bolt's damage as a bonus action on
 * following turns. Midi-QOL before v14 takes that for part of the attack, so it never offers it.
 */
export function hasFollowUp(item) {
    const activities = getUsableActivities(item);
    const others = activities.filter(a => a.type !== "attack");
    return activities.length === 2 && others.length === 1 && OWN_TIME.has(others[0].activation?.type);
}

// Holding a modifier key skips dialogs, here as everywhere in dnd5e
export function isFastForward(event) {
    return !!(event?.shiftKey || event?.altKey || event?.ctrlKey || event?.metaKey);
}

export function getRitualAdeptClasses(actor) {
    const classes = new Set();
    const features = actor?.itemTypes?.feat?.filter(i =>
        i.identifier === "ritual-adept" || i.name?.trim().toLowerCase() === "ritual adept") ?? [];
    for (const feature of features) {
        const [originId] = (feature.getFlag("dnd5e", "advancementOrigin") ?? "").split(".");
        const origin = originId ? actor.items.get(originId) : null;
        if (origin?.type === "class") classes.add(origin.identifier);
        else if (origin?.type === "subclass" && origin.system.classIdentifier) classes.add(origin.system.classIdentifier);
        else classes.add("*");
    }
    return classes;
}

// True for a ritual spell that can be cast unprepared thanks to Ritual Adept.
// Spells not linked to a class are allowed through, since we can't tell which class they belong to.
export function isRitualAdeptSpell(item, ritualAdeptClasses) {
    const sys = item.system;
    if (!ritualAdeptClasses?.size || item.type !== "spell" || sys.method !== "spell") return false;
    if (!sys.properties?.has("ritual") || sys.level < 1) return false;
    const classId = sys.classIdentifier;
    return ritualAdeptClasses.has("*") || !classId || ritualAdeptClasses.has(classId);
}

// One line on what an item does, e.g. "+5 to hit, 1d10 Fire, 120 ft"
export function getItemSummary(item) {
    const labels = item.labels ?? {};
    const parts = [];
    if (labels.toHit) {
        const bonus = Number.isNumeric(labels.modifier) ? formatNumber(Number(labels.modifier)) : labels.toHit;
        parts.push(game.i18n.format("action-pack-enhanced.ui.to-hit", { bonus }));
    }
    const save = Array.from(item.system?.activities ?? []).find(a => a.save?.dc?.value)?.save;
    if (save) {
        const abilities = Array.from(save.ability ?? []).map(key => CONFIG.DND5E.abilities[key]?.label ?? key).join("/");
        parts.push(game.i18n.format("action-pack-enhanced.ui.save-dc", { dc: save.dc.value, ability: abilities }));
    }
    // The item's own labels add up the damage of all its activities, which may be alternatives to each other
    const damages = Array.from(item.system?.activities ?? []).map(a => a.labels?.damages).find(d => d?.length) ?? labels.damages ?? [];
    const damage = damages.slice(0, 2).map(d => d.label).filter(Boolean).join(" + ");
    if (damage) parts.push(damage);
    if (labels.range) parts.push(labels.range);
    return parts.join(", ");
}

// "Human Wizard 3 / Fighter 1" for characters, "Medium Humanoid, CR 1/2" for NPCs
export function getActorIdentity(actor) {
    if (actor.type === "character") {
        const species = actor.itemTypes.race[0]?.name;
        const classes = actor.itemTypes.class.map(c => `${c.name} ${c.system.levels}`).join(" / ");
        return [species, classes].filter(Boolean).join(" ");
    }
    const { type, cr } = actor.system.details ?? {};
    const size = CONFIG.DND5E.actorSizes[actor.system.traits?.size]?.label;
    const creature = type?.value === "custom" ? type.custom : CONFIG.DND5E.creatureTypes[type?.value]?.label;
    const rating = cr === null || cr === undefined ? "" : `CR ${dnd5e.utils.formatCR(cr, { narrow: false })}`;
    return [[size, creature].filter(Boolean).join(" "), rating].filter(Boolean).join(", ");
}

// Walking speed, or the fastest other speed for creatures that don't walk
export function getWalkingSpeed(actor) {
    const movement = actor.system.attributes?.movement ?? {};
    const units = movement.units ?? "ft";
    const speeds = Object.entries(CONFIG.DND5E.movementTypes)
        .map(([key, config]) => ({ key, label: config.label ?? config, value: Number(movement[key]) || 0 }));
    const walk = speeds.find(s => s.key === "walk");
    const best = walk?.value ? walk : speeds.reduce((a, b) => (b.value > a.value ? b : a), { value: 0, label: walk?.label ?? "" });
    return { value: best.value, title: `${best.label} ${best.value} ${units}`.trim() };
}

export function getItemDetails(item) {
    const school = item.type === 'spell' ? _formatSchool(item) : '';
    const castingTime = _formatCastingTime(item);
    const range = _formatRange(item);
    const duration = _formatDuration(item);
    const materials = item.type === 'spell' ? _formatMaterials(item) : '';
    return { school, castingTime, range, duration, materials };
}

function _formatCastingTime(item) {
    const activationType = item.system?.activation?.type || "";
    const activationValue = item.system?.activation?.value || "";

    if (activationValue === "" && activationType !== "") {
        return game.i18n.localize(`action-pack-enhanced.action-type.${activationType}`);
    } else if (activationValue && activationType) {
        return `${activationValue} ${activationType.charAt(0).toUpperCase() + activationType.slice(1)}`;
    }
    return "";
}

function _formatRange(item) {
    const long = item.system?.range?.long || null;
    const units = item.system?.range?.units;
    let value;
    if(units !== "touch" && units !== "self") {
        value = item.system?.range?.value || item.system?.range?.reach || 5;
    } else {
        value = null;
    }
    if (value && long && units) return `${value} ${units} / ${long} ${units}`;
    if (value && units) return `${value} ${units}`;
    if (units) return game.i18n.localize(`action-pack-enhanced.range.${units}`);
    return "";
}

function _formatDuration(item) {
    const value = item.system?.duration?.value;
    const units = item.system?.duration?.units;
    if (value && units) return `${value} ${value > 1 ? units + 's' : units}`;
    if (units) return game.i18n.localize(`action-pack-enhanced.duration.${units}`);
    return "";
}

function _formatMaterials(item) {
    const materials = item.system?.materials?.value;
    if (materials) return materials;
    return "";
}

function _formatSchool(item) {
    if (item.labels?.school) {
        return item.labels.school;
    }
    const school = item.system?.school;
    if (school) {
        const config = CONFIG.DND5E.spellSchools[school];
        return config ? (config.label || config) : school;
    }
    return "";
}

export function generateRaceClassDisplay(actor) {
    // in the format (Human - Wizard [Abjurer], Fighter [Defense])
    let raceClass = {};
    let races = actor.itemTypes.race;
    let classes = actor.itemTypes.class;
    let subClasses = actor.itemTypes.subclass;
    const level = actor.system.details.level;
    // const useCustomIcons = game.settings.get("action-pack-enhanced", "use-custom-icons") || false;
    
    if (classes.length === subClasses.length) {
        let obj = {race: `<span>${races[0]?.name} - ${level}</span>` || "Unknown", classes: []};
        for (let i = 0; i < classes.length; i++) {
            obj.classes[i] = {name: classes[i].name, level: classes[i].system.levels, subclass: {name: subClasses[i].name}};
        }
        raceClass = obj;
    } else {
        let obj = {race: `<span>${races[0]?.name} - ${level}</span>` || "Unknown", classes: []};
        for (let i = 0; i < classes.length; i++) {
            obj.classes[i] = {name: classes[i].name, level: classes[i].system.levels, subclass: {name: ''}};
            //  find the matching subclass for the class
            for(let j = 0; j < subClasses.length; j++) {
                if (subClasses[j].system.class === classes[i].name) {
                    obj.classes[i].subclass.name = subClasses[j].name;
                }
            }
        }
        raceClass = obj;
    }

    // if(useCustomIcons) {
    //     if(classes.length === subClasses.length) {
    //         raceClass.classes.forEach((element, i) => {
    //             element.icon = `/modules/action-pack-enhanced/images/classes/${element.name.toLowerCase()}.png`;
    //             if(element.subclass.name !== '') {
    //                 element.subclass.icon = `/modules/action-pack-enhanced/images/classes/${element.name.toLowerCase()}/${element.subclass.name.replace(/ /g, '-').toLowerCase()}.png`;
    //             }
    //         });
    //     } else {
    //         raceClass.classes.forEach((element, i) => {
    //             element.icon = `/modules/action-pack-enhanced/images/classes/${element.name.toLowerCase()}.png`;
    //             if(element.subclass.name !== '') {
    //                 element.subclass.icon = `/modules/action-pack-enhanced/images/classes/${element.name.toLowerCase()}/${element.subclass.name.replace(/ /g, '-').toLowerCase()}.png`;
    //             }
    //         });
    //     }
    // } else {
        // use the img key on the class and subclass objects
        if(classes.length === subClasses.length) {
            classes.forEach((element, i) => {
                raceClass.classes[i].icon = element.img;
                raceClass.classes[i].subclass.icon = element.subclass.img;
            });
        } else {
            classes.forEach((element, i) => {
                raceClass.classes[i].icon = element.img;
                if(raceClass.classes[i].subclass.name !== '') {
                    subClasses.forEach((subClass) => {
                        if (subClass.system.class === element.name) {
                            raceClass.classes[i].subclass.icon = subClass.img;
                        }
                    });
                }
            });
        }
    // }

    let raceClassText = `${raceClass.race}`;
    let classIcons = [];
    for (let i = 0; i < raceClass.classes.length; i++) {
        let iconSrc = '';
        let iconAlt = '';
        if (raceClass.classes[i].subclass.name !== '' ) {
            iconSrc = raceClass.classes[i].subclass.icon;
            iconAlt = `${raceClass.classes[i].subclass.name} ${raceClass.classes[i].name} (${raceClass.classes[i].level})`;
        } else {
            iconSrc = raceClass.classes[i].icon;
            iconAlt = `${raceClass.classes[i].name} (${raceClass.classes[i].level})`;
        }
        classIcons.push(`<img class="ape-actor-class-icon" src="${iconSrc}" title="${iconAlt}">`);
    }
    return raceClassText + `<span class="ape-actor-class-icons">${classIcons.join('')}</span>`;
}

// From Illandril's NPC Quick Actions by Joe Spandrusyszyn

export const calculateUsesForItem = (item) => {
    const itemData = item.system;
    const consume = itemData.consume;
    if (consume && consume.target) {
        return calculateConsumeUses(item.actor, consume);
    }
    const uses = itemData.uses;
    if (uses && (uses.max > 0 || uses.value > 0)) {
        return calculateLimitedUses(itemData);
    }

    const itemType = item.type;
    if (itemType === 'feat') {
        return calculateFeatUses(itemData);
    } else if (itemType === 'consumable') {
        return {
            available: itemData.quantity,
        };
    // } else if (itemType === 'spell') {
    //     return calculateSpellUses(item);
    } else if (itemType === 'weapon') {
        return calculateWeaponUses(itemData);
    }
    return null;
};

function calculateConsumeUses(actor, consume) {
    let available = null;
    let maximum = null;
    if (consume.type === 'attribute') {
        const value = getProperty(actor.system, consume.target);
        if (typeof value === 'number') {
            available = value;
        } else {
            available = 0;
        }
    } else if (consume.type === 'ammo' || consume.type === 'material') {
        const targetItem = actor.items.get(consume.target);
        if (targetItem) {
            available = targetItem.system.quantity;
        } else {
            available = 0;
        }
    } else if (consume.type === 'charges') {
        const targetItem = actor.items.get(consume.target);
        if (targetItem) {
            ({ available, maximum } = calculateLimitedUses(targetItem.system));
        } else {
            available = 0;
        }
    }
    if (available !== null) {
        if (consume.amount > 1) {
            available = Math.floor(available / consume.amount);
            if (maximum !== null) {
                maximum = Math.floor(maximum / consume.amount);
            }
        }
        return { available, maximum };
    }
    return null;
}

function calculateLimitedUses(itemData) {
    let available = itemData.uses.value;
    let maximum = itemData.uses.max;
    const quantity = itemData.quantity;
    if (quantity) {
        available = available + (quantity - 1) * maximum;
        maximum = maximum * quantity;
    }
    return { available, maximum };
}

function calculateFeatUses(itemData) {
    // if (itemData.recharge && itemData.recharge.value) {
    //     return { available: itemData.recharge.charged ? 1 : 0, maximum: 1 };
    // }
    return null;
}

function calculateSpellUses(item) {
    const itemData = item.system;
    const actorData = item.actor.system;
    let available = null;
    let maximum = null;
    const preparationMode = itemData.preparation.mode;
    if (preparationMode === 'pact') {
        available = actorData.spells['pact'].value;
        maximum = actorData.spells['pact'].max;
    } else if (preparationMode === 'innate' || preparationMode === 'atwill') {
        // None
    } else {
        let level = itemData.level;
        if (level > 0) {
            available = actorData.spells['spell' + level].value;
            maximum = actorData.spells['spell' + level].max;
        }
    }
    if (available === null) {
        return null;
    } else {
        return { available, maximum };
    }
}

function calculateWeaponUses(itemData) {
    // If the weapon is a thrown weapon, but not a returning weapon, show quantity
    if (itemData.properties.thr && !itemData.properties.ret) {
        return { available: itemData.quantity, maximum: null };
    }
    return null;
}
