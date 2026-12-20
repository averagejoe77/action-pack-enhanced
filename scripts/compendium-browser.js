import "./components/ape-browser.js";

const INVENTORY_TYPES = ["weapon", "equipment", "consumable", "tool", "loot", "container"];
const INDEX_FIELDS = {
    spell: ["system.level", "system.school", "system.activation", "system.range"],
    // dnd5e 6 stores several rarities per item, dnd5e 5 just one
    inventory: ["system.type", "system.rarity", "system.rarities", "system.attunement", "system.price", "system.damage.base", "system.armor.value", "system.activities"]
};
const SUBTYPES = {
    weapon: "weaponTypes",
    equipment: "equipmentTypes",
    consumable: "consumableTypes",
    tool: "toolTypes",
    loot: "lootTypes"
};

const labelOf = (config) => config?.label ?? config ?? "";

export const subtypeLabel = (type, subtype) => labelOf(CONFIG.DND5E[SUBTYPES[type]]?.[subtype]);

// Lower case without accents and apostrophes, so that "hunters mark" finds "Hunter's Mark"
export const normalize = (text) => String(text ?? "").normalize("NFD").replace(/[̀-ͯ'’]/g, "").toLowerCase();

function describeRange({ value, units } = {}) {
    if (!units) return "";
    if (units in CONFIG.DND5E.rangeTypes) return CONFIG.DND5E.rangeTypes[units];
    return value ? `${value} ${CONFIG.DND5E.movementUnits?.[units]?.abbreviation ?? units}` : "";
}

function describeActivation({ type, value } = {}) {
    if (!type) return "";
    const label = labelOf(CONFIG.DND5E.activityActivationTypes?.[type] ?? CONFIG.DND5E.abilityActivationTypes?.[type]) || type;
    return ["minute", "hour", "day"].includes(type) ? `${value || 1} ${label}` : label;
}

function describeDamage(damage) {
    if (!damage) return "";
    let formula = "";
    if (damage.custom?.enabled) formula = damage.custom.formula;
    else if (damage.number && damage.denomination) {
        formula = `${damage.number}d${damage.denomination}${damage.bonus ? ` + ${damage.bonus}` : ""}`;
    }
    const types = Array.from(damage.types ?? []).map(t => labelOf(CONFIG.DND5E.damageTypes?.[t]) || t);
    return formula ? [formula, types.join("/")].filter(Boolean).join(" ") : "";
}

// Index data is not migrated, so items from older compendiums can still have { fin: true, lgt: false }
// where current ones have ["fin"]
function readProperties(properties) {
    if (!properties) return new Set();
    if (typeof properties[Symbol.iterator] === "function") return new Set(properties);
    return new Set(Object.keys(properties).filter(key => properties[key]));
}

// Turns a raw compendium index entry into what the browser filters on and shows
function toEntry(index) {
    const sys = index.system ?? {};
    const entry = {
        uuid: index.uuid,
        name: index.name,
        img: index.img,
        type: index.type,
        search: normalize(index.name),
        identifier: sys.identifier || dnd5e.utils.formatIdentifier(index.name),
        properties: readProperties(sys.properties),
        source: sys.source?.value || sys.source?.custom || "",
        rules: sys.source?.rules || "",
        isWorld: index.uuid.startsWith("Compendium.world.")
    };
    // The same for copies of one thing in several books, which the browser shows as one row. The type is
    // left out because books differ on it: an Explorer's Pack can be a container or plain loot.
    entry.key = `${entry.search}.${entry.rules}`;

    if (index.type === "spell") {
        const activation = sys.activation?.type ?? "";
        return Object.assign(entry, {
            level: Number(sys.level) || 0,
            school: sys.school ?? "",
            casting: ["action", "bonus", "reaction"].includes(activation) ? activation : "longer",
            summary: [describeActivation(sys.activation), describeRange(sys.range)].filter(Boolean).join(", ")
        });
    }

    const { value: price, denomination } = sys.price ?? {};
    const currency = CONFIG.DND5E.currencies[denomination];
    const subtype = sys.type?.value ?? "";
    return Object.assign(entry, {
        subtype,
        baseItem: sys.type?.baseItem || "",
        canEnchant: Object.values(sys.activities ?? {}).some(a => a.type === "enchant" && !a.enchant?.self),
        rarity: Array.from(sys.rarities ?? [])[0] || sys.rarity || "",
        attunement: !!sys.attunement,
        price: (Number(price) || 0) / (currency?.conversion || 1), // In gold pieces, for sorting
        summary: [
            subtypeLabel(index.type, subtype),
            index.type === "weapon" ? describeDamage(sys.damage?.base) : "",
            index.type === "equipment" && sys.armor?.value ? `${game.i18n.localize("action-pack-enhanced.stat.ac")} ${sys.armor.value}` : "",
            price && currency ? `${price} ${currency.abbreviation ?? denomination}` : ""
        ].filter(Boolean).join(", ")
    });
}

/**
 * Every spell or inventory item the user can see, sorted by name, in the compendiums
 * that are enabled for the system's own browser
 * @param {"spell"|"inventory"} category
 */
export async function loadEntries(category) {
    const indexes = await dnd5e.applications.CompendiumBrowser.fetch(CONFIG.Item.documentClass, {
        types: new Set(category === "spell" ? ["spell"] : INVENTORY_TYPES),
        indexFields: new Set(["system.identifier", "system.source", "system.properties", ...INDEX_FIELDS[category]])
    });
    const entries = indexes.map(toEntry);
    await findEnchantments(entries.filter(e => e.canEnchant));
    return entries;
}

/* -------------------------------------------- */
/*  Enchantments                                */
/* -------------------------------------------- */

// Some magic items, like a Weapon of Warning, are only templates: an enchantment to put on an actual weapon.
// They differ from items that merely have an enchantment, like an Oil of Sharpness, by embedding their own
// description in the enchanted item, and by having a "{}" where that item's name goes.
// Sets `enchantment` on the entries that are templates: { activityId, restrictions, options: [{ id, label, name }] }
async function findEnchantments(entries) {
    await Promise.all(entries.map(async entry => {
        try {
            const item = await fromUuid(entry.uuid);
            for (const activity of item.system.activities.getByType("enchant")) {
                const options = [];
                let isTemplate = false;
                for (const { _id } of activity.effects) {
                    const effect = item.effects.get(_id);
                    const changes = effect?.system?.changes ?? effect?.changes ?? [];
                    const name = changes.find(c => c.key === "name")?.value;
                    if (!name?.includes("{}")) continue;
                    options.push({ id: _id, label: effect.name, name });
                    const description = changes.find(c => c.key === "system.description.value")?.value;
                    isTemplate ||= !!description?.includes(item.id);
                }
                if (!isTemplate || activity.enchant?.self) continue;
                const { type, allowMagical, categories, properties } = activity.restrictions;
                entry.enchantment = {
                    activityId: activity.id, options,
                    restrictions: { type: type || entry.type, allowMagical, categories: [...categories], properties: [...properties] }
                };
                return;
            }
        } catch (e) {
            console.warn(`action-pack-enhanced | Could not check ${entry.uuid} for enchantments`, e);
        }
    }));
}

const ARMOR = ["light", "medium", "heavy"];

/**
 * Whether a template's enchantment can go on something. The official templates rarely say what they are for,
 * so this goes by kind: weapons on weapons, armor on armor, wands on wands.
 * @param {object} template   Entry with an enchantment
 * @param {object} target     Entry, or anything with the same type, subtype and properties
 */
export function fitsEnchantment(template, { type, subtype, properties }) {
    const { type: allowed, allowMagical, categories, properties: required } = template.enchantment.restrictions;
    if (type !== allowed) return false;
    if (!allowMagical && properties.has("mgc")) return false;
    if (required.length && !required.some(p => properties.has(p))) return false;
    if (categories.length) return categories.includes(subtype);
    if (type === "weapon") return !["natural", "improv", "siege"].includes(subtype);
    if (type === "equipment" && (!template.subtype || ARMOR.includes(template.subtype))) return ARMOR.includes(subtype);
    return subtype === template.subtype;
}

/**
 * The ordinary items a template can turn into a magic one, one for each kind (longsword, plate armor...)
 * @param {object} template
 * @param {object[]} entries
 */
export function findBaseItems(template, entries) {
    const known = { weapon: CONFIG.DND5E.weaponIds, equipment: { ...CONFIG.DND5E.armorIds, ...CONFIG.DND5E.shieldIds } }[template.type];
    const isBasic = (e) => !e.rarity && !e.properties.has("mgc") && !e.enchantment && e.rules === template.rules
        && fitsEnchantment(template, e) && (!e.baseItem || !known || e.baseItem in known);
    // Without a base item, the kind is in the name: "Arrows (20)" and "Arrow, Acid" are both arrows
    const kindOf = (e) => e.baseItem || e.search.replace(/[,(].*/, "").trim().replace(/s$/, "");
    // The lower the more ordinary: first the one called just that, then those from published books, then short names
    const score = (e, kind) => (e.search.replace(/[^a-z]/g, "") === kind ? 0 : 2000) + (e.isWorld ? 1000 : 0)
        + e.name.length + (e.source.startsWith("SRD") ? 0.5 : 0);
    const kinds = new Map();
    for (const entry of entries.filter(isBasic)) {
        const kind = kindOf(entry);
        const best = kinds.get(kind);
        if (!best || score(entry, kind) < score(best, kind)) kinds.set(kind, entry);
    }
    return [...kinds.values()].sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
}

// The window only provides Foundry's frame, <ape-browser> does the rest
class ApeBrowserWindow extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
        id: "ape-browser-window",
        window: { icon: "fas fa-book-open", resizable: true },
        position: { width: 820, height: 700 }
    };

    constructor({ actor, category, api, ...options }) {
        super(options);
        Object.assign(this, { actor, category, api });
    }

    get title() {
        const key = this.category === "spell" ? "add-spells" : "add-items";
        return game.i18n.format(`action-pack-enhanced.browser.${key}`, { name: this.actor.name });
    }

    async _renderHTML() {
        const browser = document.createElement("ape-browser");
        browser.id = "ape-browser";
        return Object.assign(browser, { actor: this.actor, category: this.category, api: this.api });
    }

    _replaceHTML(browser, content) {
        content.replaceChildren(browser);
    }
}

let current = null;

/**
 * Opens the compendium browser for an actor, replacing any that is already open
 * @param {Actor} actor
 * @param {"spell"|"inventory"} category
 * @param {ActionPackAPI} api
 */
export async function openCompendiumBrowser(actor, category, api) {
    if (current?.rendered) {
        if (current.actor === actor && current.category === category) return current.bringToFront();
        await current.close({ animate: false });
    }
    current = new ApeBrowserWindow({ actor, category, api });
    await current.render({ force: true });
}
