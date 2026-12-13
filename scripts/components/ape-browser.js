import { LitElement, html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { findBaseItems, fitsEnchantment, loadEntries, normalize, subtypeLabel } from '../compendium-browser.js';
import { getItemDetails } from '../utils.js';

const localize = (key) => game.i18n.localize(`action-pack-enhanced.${key}`);
const BATCH = 80;
const CASTING_TIMES = { action: "DND5E.Action", bonus: "DND5E.BonusAction", reaction: "DND5E.Reaction" };
const TYPE_ORDER = ["weapon", "equipment", "consumable", "tool", "loot", "container"];

// Filters and sorting, kept per actor and category until Foundry is reloaded
const remembered = new Map();

export class ApeBrowser extends LitElement {
    static properties = {
        actor: { type: Object },
        category: { type: String }, // "spell" or "inventory"
        api: { type: Object },
        _entries: { state: true },
        _failed: { state: true },
        _search: { state: true },
        _filters: { state: true }, // { [group id]: Set of chosen values }
        _sort: { state: true },
        _limit: { state: true }, // How many rows are rendered, grows while scrolling
        _picked: { state: true }, // { [entry key]: uuid } of versions chosen by hand
        _open: { state: true }, // key of the expanded entry
        _details: { state: true }, // { uuid, item, description } of the expanded entry
        _adding: { state: true }, // uuid of the entry being added
        _added: { state: true }, // { [entry key]: ids of the items added from it, newest first }
        _enchant: { state: true } // { effectId, target: { itemId or uuid, name } } chosen for the expanded entry
    };

    constructor() {
        super();
        this._search = '';
        this._filters = {};
        this._picked = {};
        this._added = {};
        this._limit = BATCH;
    }

    createRenderRoot() { return this; }

    connectedCallback() {
        super.connectedCallback();
        this._hooks = ["createItem", "updateItem", "deleteItem", "createActiveEffect", "deleteActiveEffect"].map(name => [name, Hooks.on(name, (doc) => {
            if (doc.actor === this.actor || doc.parent?.actor === this.actor) this.requestUpdate();
        })]);
        this._load();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._hooks.forEach(([name, id]) => Hooks.off(name, id));
    }

    get _isSpells() { return this.category === "spell"; }

    get _memoryKey() { return `${this.actor.uuid}.${this.category}`; }

    async _load() {
        try {
            const entries = await loadEntries(this.category);
            this._groups = this._isSpells ? this._spellGroups(entries) : this._itemGroups(entries);
            const { filters, sort } = remembered.get(this._memoryKey) ?? {};
            this._filters = filters ?? this._defaultFilters(entries);
            this._sort = sort ?? (this._isSpells ? "level" : "name");
            this._entries = entries;
            await this.updateComplete;
            this.querySelector(".ape-browser-search")?.focus();
        } catch (e) {
            console.error("action-pack-enhanced | Could not load the compendiums", e);
            this._failed = true;
        }
    }

    /* -------------------------------------------- */
    /*  Filters                                     */
    /* -------------------------------------------- */

    // A group is { id, label, options: [{ value, label, title }], test(entry, value) }. Entries have to match one of the chosen values in every group, or each chosen value in groups marked `all`.

    _spellGroups(entries) {
        const lists = this._spellLists();
        const levels = [...new Set(entries.map(e => e.level))].sort((a, b) => a - b);
        const castable = Math.max(0, ...Object.entries(this.actor.system.spells ?? {})
            .filter(([, slots]) => slots.max > 0)
            .map(([key, slots]) => slots.level ?? (parseInt(key.replace("spell", "")) || 0)));
        return [
            {
                id: "list", label: localize("browser.class"), options: lists,
                test: (entry, value) => {
                    const list = lists.find(l => l.value === value);
                    return !!list && (list.uuids.has(entry.uuid) || list.identifiers.has(entry.identifier));
                }
            },
            {
                id: "level", label: game.i18n.localize("DND5E.Level"), compact: true,
                options: levels.map(value => ({ value, label: value === 0 ? localize("browser.cantrip") : String(value) })),
                test: (entry, value) => entry.level === value
            },
            {
                id: "options", label: localize("browser.only"), all: true,
                options: [
                    ...(castable ? [{ value: "castable", label: localize("browser.castable"), title: localize("browser.castable-title") }] : []),
                    { value: "new", label: localize("browser.not-known") },
                    { value: "ritual", label: localize("flag.ritual-title") },
                    { value: "concentration", label: localize("flag.concentration-title") }
                ],
                test: (entry, value) => {
                    if (value === "castable") return entry.level <= castable;
                    if (value === "new") return !this._owned(entry);
                    return entry.properties.has(value);
                }
            },
            {
                id: "casting", label: localize("browser.casting-time"),
                options: [
                    ...Object.entries(CASTING_TIMES).map(([value, key]) => ({ value, label: game.i18n.localize(key) })),
                    { value: "longer", label: localize("browser.longer") }
                ],
                test: (entry, value) => entry.casting === value
            },
            {
                id: "school", label: game.i18n.localize("DND5E.School"),
                options: Object.entries(CONFIG.DND5E.spellSchools).map(([value, school]) => ({ value, label: school.label })),
                test: (entry, value) => entry.school === value
            },
            ...this._sourceGroups(entries)
        ];
    }

    _itemGroups(entries) {
        const present = new Set(entries.map(e => e.type));
        return [
            {
                id: "type", label: localize("browser.type"),
                options: TYPE_ORDER.filter(t => present.has(t)).map(value => ({ value, label: game.i18n.localize(`TYPES.Item.${value}`) })),
                test: (entry, value) => entry.type === value
            },
            // Its options depend on the chosen type, see _visibleGroups
            { id: "subtype", options: [], test: (entry, value) => entry.subtype === value },
            {
                id: "options", label: localize("browser.only"), all: true,
                options: [
                    { value: "magical", label: localize("browser.magical") },
                    { value: "no-attunement", label: localize("browser.no-attunement") },
                    { value: "enchantment", label: localize("browser.enchantments"), title: localize("browser.enchantments-title") }
                ],
                test: (entry, value) => {
                    if (value === "magical") return entry.properties.has("mgc") || !!entry.rarity;
                    if (value === "enchantment") return !!entry.enchantment;
                    return !entry.attunement;
                }
            },
            {
                id: "rarity", label: game.i18n.localize("DND5E.Rarity"),
                options: Object.entries(CONFIG.DND5E.itemRarity).map(([value, label]) => ({ value, label: label.capitalize() })),
                test: (entry, value) => entry.rarity === value
            },
            ...this._sourceGroups(entries)
        ];
    }

    _sourceGroups(entries) {
        const rules = [...new Set(entries.map(e => e.rules).filter(Boolean))].sort().reverse();
        const sources = [...new Set(entries.map(e => e.source).filter(Boolean))].sort((a, b) => a.localeCompare(b, game.i18n.lang));
        return [
            {
                id: "rules", label: localize("browser.rules"),
                options: rules.map(value => ({ value, label: value })),
                test: (entry, value) => !entry.rules || entry.rules === value
            },
            {
                id: "source", label: localize("browser.source"),
                options: sources.map(value => ({ value, label: value, title: CONFIG.DND5E.sourceBooks[value] })),
                test: (entry, value) => entry.source === value
            }
        ];
    }

    // The lists of every class, plus those of the actor's own subclass, species, etc.
    _spellLists() {
        const registry = dnd5e.registry.spellLists;
        const owned = new Set([...this.actor.items].map(i => `${i.type}:${this._identifier(i)}`));
        return registry.options
            .filter(({ value }) => value.startsWith("class:") || owned.has(value))
            .map(({ value, label }) => {
                const { identifiers, uuids } = registry.forType(...value.split(":"));
                return { value, label, identifiers, uuids, isOwn: owned.has(value) };
            })
            .filter(list => list.identifiers.size || list.uuids.size);
    }

    // Start with what is most likely wanted: the actor's own spell lists, in the edition the world plays
    _defaultFilters(entries) {
        const filters = {};
        if (this._isSpells) filters.list = new Set(this._spellLists().filter(l => l.isOwn).map(l => l.value));
        const rules = game.settings.get("dnd5e", "rulesVersion") === "legacy" ? "2014" : "2024";
        if (entries.some(e => e.rules === rules)) filters.rules = new Set([rules]);
        return filters;
    }

    _visibleGroups() {
        const types = [...this._filters.type ?? []];
        return this._groups.map(group => {
            if (group.id !== "subtype" || types.length !== 1) return group;
            const [type] = types;
            const subtypes = new Set(this._entries.filter(e => e.type === type).map(e => e.subtype));
            const options = [...subtypes].map(value => ({ value, label: subtypeLabel(type, value) })).filter(o => o.label)
                .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
            return { ...group, label: game.i18n.localize(`TYPES.Item.${type}`), options };
        }).filter(group => group.options.length > 1);
    }

    _matches() {
        const active = this._groups.map(g => ({ ...g, values: [...this._filters[g.id] ?? []] })).filter(g => g.values.length);
        const words = normalize(this._search).split(/\s+/).filter(Boolean);
        const matches = this._entries.filter(entry => words.every(word => entry.search.includes(word))
            && active.every(({ values, all, test }) => values[all ? 'every' : 'some'](value => test(entry, value))));
        const rows = this._mergeVersions(matches);
        const rarities = ["", ...Object.keys(CONFIG.DND5E.itemRarity)];
        const rank = { level: e => e.level, price: e => e.price, rarity: e => rarities.indexOf(e.rarity) }[this._sort];
        // Entries arrive sorted by name, which sorting keeps for equal ranks
        return rank ? rows.sort((a, b) => rank(a) - rank(b)) : rows;
    }

    // One row for each key: the version picked by hand, otherwise the one from the most preferred source.
    // Without a preference that is a published book, then the world's own compendiums, then the SRD.
    _mergeVersions(entries) {
        const preferred = game.settings.get("action-pack-enhanced", "browser-sources");
        const rank = ({ source, isWorld }) => {
            const index = preferred.indexOf(source);
            return index >= 0 ? index - preferred.length : source.startsWith("SRD") ? 2 : Number(isWorld);
        };
        const versions = new Map();
        for (const entry of entries) {
            if (versions.has(entry.key)) versions.get(entry.key).push(entry);
            else versions.set(entry.key, [entry]);
        }
        return [...versions.values()].map(copies => {
            copies.sort((a, b) => rank(a) - rank(b));
            const shown = copies.find(c => c.uuid === this._picked[c.key]) ?? copies[0];
            return { ...shown, versions: copies };
        });
    }

    _change(changes) {
        Object.assign(this, changes, { _limit: BATCH, _open: null });
        remembered.set(this._memoryKey, { filters: this._filters, sort: this._sort });
        this.querySelector(".ape-browser-list")?.scrollTo({ top: 0 });
    }

    _toggle(id, value) {
        const values = new Set(this._filters[id]);
        if (!values.delete(value)) values.add(value);
        const filters = { ...this._filters, [id]: values };
        if (id === "type") delete filters.subtype;
        this._change({ _filters: filters });
    }

    /* -------------------------------------------- */
    /*  Entries                                     */
    /* -------------------------------------------- */

    _identifier(item) {
        return item.identifier ?? item.system.identifier;
    }

    // The actor's items that are the same as this
    _ownedItems(entry) {
        return [...this.actor.items]
            .filter(i => (this._isSpells ? i.type === "spell" : "quantity" in i.system)
                && (i._stats?.compendiumSource === entry.uuid || this._identifier(i) === entry.identifier));
    }

    // How many of this the actor already has
    _owned(entry) {
        return this._ownedItems(entry).reduce((total, i) => total + (i.system.quantity ?? 1), 0);
    }

    _rememberAdded(entry, item) {
        if (item) this._added = { ...this._added, [entry.key]: [item.id, ...this._added[entry.key] ?? []] };
    }

    _toggleOpen(entry) {
        this._open = this._open === entry.key ? null : entry.key;
        if (this._open) this._loadDetails(entry);
    }

    // Shows another version of an entry, and prefers its source from now on
    async _pickVersion(entry) {
        this._picked = { ...this._picked, [entry.key]: entry.uuid };
        this._loadDetails(entry);
        const sources = game.settings.get("action-pack-enhanced", "browser-sources").filter(s => s !== entry.source);
        await game.settings.set("action-pack-enhanced", "browser-sources", [entry.source, ...sources]);
        this.requestUpdate();
    }

    async _loadDetails(entry) {
        this._details = { uuid: entry.uuid };
        this._enchant = { effectId: entry.enchantment?.options[0].id };
        const item = await fromUuid(entry.uuid);
        const description = item ? await foundry.applications.ux.TextEditor.implementation
            .enrichHTML(item.system.description?.value ?? "", { relativeTo: item, secrets: false }) : "";
        // Another entry or version may have been opened in the meantime
        if (this._details.uuid === entry.uuid) this._details = { uuid: entry.uuid, item, description };
    }

    async _add(entry) {
        this._adding = entry.uuid;
        // With a single class chosen, a multiclass character learns the spell for that class
        const classes = [...this._filters.list ?? []].filter(l => l.startsWith("class:"));
        const classId = classes.length === 1 ? classes[0].slice("class:".length) : null;
        try {
            this._rememberAdded(entry, await this.api.addCompendiumItem(this.actor, entry.uuid, classId));
        } finally {
            this._adding = null;
        }
    }

    async _applyEnchantment(entry) {
        const { effectId, target } = this._enchant;
        this._adding = entry.uuid;
        try {
            const item = await this.api.addEnchantedItem(this.actor,
                { uuid: entry.uuid, activityId: entry.enchantment.activityId, effectId }, target);
            if (!item) return;
            this._rememberAdded(entry, item);
            this._open = null;
            ui.notifications.info(game.i18n.format("action-pack-enhanced.browser.enchanted", { item: item.name, name: this.actor.name }));
        } finally {
            this._adding = null;
        }
    }

    _onScroll(e) {
        const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
        if (scrollTop + clientHeight > scrollHeight - 600) this._limit += BATCH;
    }

    /* -------------------------------------------- */
    /*  Rendering                                   */
    /* -------------------------------------------- */

    render() {
        if (this._failed) return html`<p class="ape-browser-message">${localize("browser.failed")}</p>`;
        if (!this._entries) return html`<p class="ape-browser-message"><i class="fas fa-spinner fa-spin"></i> ${localize("browser.loading")}</p>`;

        const matches = this._matches();
        const isFiltered = this._search || Object.values(this._filters).some(values => values.size);
        const sorts = this._isSpells ? ["level", "name"] : ["name", "price", "rarity"];
        return html`
            <div class="ape-browser-bar">
                <input type="search" class="ape-browser-search" placeholder="${localize("browser.search")}" aria-label="${localize("browser.search")}"
                    .value="${this._search}" @input="${(e) => this._change({ _search: e.target.value })}">
                <div class="ape-browser-sort" role="group" aria-label="${localize("browser.sort")}">
                    <span>${localize("browser.sort")}</span>
                    ${sorts.map(sort => html`
                        <button type="button" class="ape-button ${this._sort === sort ? 'active' : ''}" aria-pressed="${this._sort === sort}"
                            @click="${() => this._change({ _sort: sort })}">${localize(`browser.sort-${sort}`)}</button>
                    `)}
                </div>
            </div>
            <div class="ape-browser-main">
                <div class="ape-browser-filters">
                    <div class="ape-browser-count">
                        <span aria-live="polite">${game.i18n.format("action-pack-enhanced.browser.count", { count: matches.length })}</span>
                        <button type="button" class="ape-button" ?disabled="${!isFiltered}"
                            @click="${() => this._change({ _filters: {}, _search: '' })}">${localize("browser.clear")}</button>
                    </div>
                    ${this._visibleGroups().map(group => this._renderGroup(group))}
                </div>
                <div class="ape-browser-list" @scroll="${this._onScroll}">
                    ${matches.length ? this._renderRows(matches.slice(0, this._limit))
                        : html`<p class="ape-browser-message">${localize("browser.empty")}</p>`}
                </div>
            </div>
        `;
    }

    _renderGroup({ id, label, options, compact }) {
        return html`
            <div class="ape-browser-group ${compact ? 'is-compact' : ''}" role="group" aria-label="${label}">
                <span class="ape-browser-label">${label}</span>
                ${options.map(option => {
                    const active = !!this._filters[id]?.has(option.value);
                    return html`<button type="button" class="ape-button ${active ? 'active' : ''}" aria-pressed="${active}" title="${option.title ?? nothing}"
                        @click="${() => this._toggle(id, option.value)}">${option.label}</button>`;
                })}
            </div>
        `;
    }

    _heading(entry) {
        if (this._sort === "level") return CONFIG.DND5E.spellLevels[entry.level];
        if (this._sort === "rarity") return (CONFIG.DND5E.itemRarity[entry.rarity] ?? localize("browser.no-rarity")).capitalize();
        return null;
    }

    _renderRows(entries) {
        let previous = null;
        return repeat(entries, entry => entry.key, entry => {
            const heading = this._heading(entry);
            const isNew = heading && heading !== previous;
            previous = heading;
            return html`
                ${isNew ? html`<h3 class="ape-section-title">${heading}</h3>` : nothing}
                ${this._renderEntry(entry)}
            `;
        });
    }

    _renderEntry(entry) {
        const isSpell = entry.type === "spell";
        const isOpen = this._open === entry.key;
        const others = entry.versions.length - 1;
        const owned = this._owned(entry);
        const flags = isSpell
            ? ["concentration", "ritual"].filter(p => entry.properties.has(p)).map(p => localize(`flag.${p}-title`))
            : entry.attunement ? [game.i18n.localize("DND5E.Attunement")] : [];
        const subline = [isSpell ? CONFIG.DND5E.spellSchools[entry.school]?.label : null, entry.summary].filter(Boolean).join(", ");
        const addTitle = localize(isSpell && owned ? "browser.known-title" : "browser.add");
        return html`
            <div class="ape-item-row">
                <button type="button" class="ape-browser-entry" aria-expanded="${isOpen}" @click="${() => this._toggleOpen(entry)}">
                    <span class="ape-item-icon ${entry.rarity}"><img src="${entry.img}" alt="" loading="lazy"></span>
                    <span class="ape-item-name">
                        <span class="ape-item-title ${entry.rarity}" title="${entry.name}">${entry.name}</span>
                        ${subline ? html`<span class="ape-item-sub">${subline}</span>` : nothing}
                    </span>
                </button>
                ${flags.map(flag => html`<span class="ape-tag">${flag}</span>`)}
                <span class="ape-browser-source" title="${entry.versions.map(v => CONFIG.DND5E.sourceBooks[v.source] ?? v.source).join(", ")}">${entry.source}${others ? ` +${others}` : ''}</span>
                ${entry.enchantment ? html`
                    <button type="button" class="ape-button ape-browser-add" title="${localize("browser.enchant-title")}" aria-label="${localize("browser.enchant-title")}: ${entry.name}"
                            @click="${() => this._toggleOpen(entry)}"><i class="fas fa-wand-magic-sparkles"></i> ${localize("browser.enchant")}</button>
                ` : html`<button type="button" class="ape-button ape-browser-add ${owned ? 'is-owned' : ''}" title="${addTitle}" aria-label="${addTitle}: ${entry.name}"
                        ?disabled="${this._adding === entry.uuid}" @click="${() => this._add(entry)}">
                    ${!owned ? html`<i class="fas fa-plus"></i> ${localize("browser.add")}`
                        : isSpell ? html`<i class="fas fa-check"></i> ${localize("browser.known")}`
                        : html`<i class="fas fa-plus"></i> ${game.i18n.format("action-pack-enhanced.browser.have", { count: owned })}`}
                </button>`}
            </div>
            ${isSpell ? nothing : this._renderEquip(entry, isOpen)}
            ${isOpen ? this._renderDetails(entry) : nothing}
        `;
    }

    // Equip and attune what was just added, or while the entry is open, any the actor has
    _renderEquip(entry, isOpen) {
        const added = (this._added[entry.key] ?? []).map(id => this.actor.items.get(id));
        const items = [...new Set([...added, ...(isOpen ? this._ownedItems(entry) : [])])]
            .filter(i => i && (["weapon", "equipment"].includes(i.type) || i.system.attunement));
        const toggle = (active, on, off, onClick) => html`
            <button type="button" class="ape-button ${active ? 'is-on' : ''}" aria-pressed="${!!active}" @click="${onClick}">
                ${active ? html`<i class="fas fa-check"></i> ` : nothing}${game.i18n.localize(active ? on : off)}
            </button>
        `;
        const { value, max } = this.actor.system.attributes.attunement ?? {};
        return items.map(item => html`
            <div class="ape-browser-equip">
                <span>${item.name}</span>
                ${item.system.attunement && max ? html`<span class="ape-browser-attuned">${game.i18n.localize("DND5E.Attuned")} ${value}/${max}</span>` : nothing}
                ${toggle(item.system.equipped, "DND5E.Equipped", "DND5E.ContextMenuActionEquip", () => this.api.toggleEquipped(item))}
                ${item.system.attunement ? toggle(item.system.attuned, "DND5E.Attuned", "DND5E.ContextMenuActionAttune", () => this.api.toggleAttuned(item)) : nothing}
            </div>
        `);
    }

    // Choose what a template, like a Weapon of Warning, is applied to
    _renderEnchant(entry) {
        const { effectId, target } = this._enchant;
        const { options } = entry.enchantment;
        const owned = [...this.actor.items].filter(i => "quantity" in i.system && fitsEnchantment(entry,
            { type: i.type, subtype: i.system.type?.value ?? "", properties: i.system.properties ?? new Set() }));
        const bases = findBaseItems(entry, this._entries);
        if (!owned.length && !bases.length) return html`
            <div class="ape-browser-enchant">
                <p>${localize("browser.enchant-none")}</p>
                <button type="button" class="ape-button" ?disabled="${this._adding}" @click="${() => this._add(entry)}">${localize("browser.add-as-is")}</button>
            </div>
        `;
        const result = target && options.find(o => o.id === effectId).name.replaceAll("{}", target.name);
        const group = (label, choices) => choices.length ? html`
            <div class="ape-browser-group" role="group" aria-label="${label}">
                <span class="ape-browser-label">${label}</span>
                ${choices.map(({ label, active, choose }) => html`
                    <button type="button" class="ape-button ${active ? 'active' : ''}" aria-pressed="${active}"
                        @click="${() => { this._enchant = { ...this._enchant, ...choose }; }}">${label}</button>
                `)}
            </div>
        ` : nothing;
        return html`
            <div class="ape-browser-enchant">
                ${options.length > 1 ? group(localize("browser.enchantment"), options.map(o => (
                    { label: o.label, active: o.id === effectId, choose: { effectId: o.id } }))) : nothing}
                ${group(localize("browser.enchant-owned"), owned.map(i => (
                    { label: i.name, active: target?.itemId === i.id, choose: { target: { itemId: i.id, name: i.name } } })))}
                ${group(localize("browser.enchant-new"), bases.map(e => (
                    { label: e.name, active: target?.uuid === e.uuid, choose: { target: { uuid: e.uuid, name: e.name } } })))}
                <button type="button" class="ape-button ape-browser-apply" ?disabled="${!target || this._adding}" @click="${() => this._applyEnchantment(entry)}">
                    ${result ? game.i18n.format("action-pack-enhanced.browser.make", { name: result }) : localize("browser.enchant-choose")}
                </button>
            </div>
        `;
    }

    _renderDetails(entry) {
        const { item, description } = this._details;
        if (item === undefined) return html`<div class="ape-item-summary"><i class="fas fa-spinner fa-spin"></i></div>`;
        if (!item) return html`<div class="ape-item-summary">${localize("warning.item-not-found")}</div>`;
        const { duration, materials } = entry.type === "spell" ? getItemDetails(item) : {};
        const properties = [...entry.properties].map(p => CONFIG.DND5E.itemProperties[p]?.label).filter(Boolean);
        return html`
            <div class="ape-item-summary">
                ${entry.versions.length > 1 ? html`
                    <div class="ape-browser-versions" role="group" aria-label="${localize("browser.version")}">
                        <span>${localize("browser.version")}</span>
                        ${entry.versions.map(v => html`
                            <button type="button" class="ape-button ${v.uuid === entry.uuid ? 'active' : ''}" aria-pressed="${v.uuid === entry.uuid}"
                                title="${CONFIG.DND5E.sourceBooks[v.source] ?? nothing}" @click="${() => this._pickVersion(v)}">${v.source || "?"}</button>
                        `)}
                    </div>
                ` : nothing}
                ${entry.enchantment ? this._renderEnchant(entry) : nothing}
                ${duration ? html`<p><strong>${game.i18n.localize("DND5E.Duration")}:</strong> ${duration}</p>` : nothing}
                ${materials ? html`<p><strong>${localize("browser.materials")}:</strong> ${materials}</p>` : nothing}
                <div>${unsafeHTML(description)}</div>
                <div class="ape-item-properties">
                    ${properties.map(p => html`<span class="ape-tag">${p}</span>`)}
                    <button type="button" class="ape-button" @click="${() => item.sheet.render(true)}">${localize("browser.open-sheet")}</button>
                </div>
            </div>
        `;
    }
}
customElements.define('ape-browser', ApeBrowser);
