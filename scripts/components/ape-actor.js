import { LitElement, html, svg, nothing } from 'lit';
import { formatNumber, generateRaceClassDisplay, getActorIdentity, getWalkingSpeed } from '../utils.js';
import './ape-section.js';

const MODULE_ID = "action-pack-enhanced";
const localize = (key) => game.i18n.localize(`${MODULE_ID}.${key}`);
const setting = (key) => game.settings.get(MODULE_ID, key);

// Which data-builder sections each tab holds
const TAB_SECTIONS = {
    actions: ['equipped', 'feature', 'legendary', 'lair', 'passive'],
    spells: ['spell'],
    items: ['inventory']
};

export class ApeActor extends LitElement {
    static properties = {
        actorData: { type: Object }, // The object returned by data-builder
        globalData: { type: Object }, // Global settings/options
        api: { type: Object },
        tab: { type: String },
        _hpOpen: { state: true },
        _hpAmount: { state: true },
        _xpOpen: { state: true },
        _conditionsOpen: { state: true },
        _hitDiceCounts: { state: true }, // { [classId]: number of hit dice to roll }
        _filter: { state: true },
        _manage: { state: true },
        _coinDrafts: { state: true }, // { [`${actorUuid}.${key}`]: number or typed text } not yet saved to the actor
        _closedGroups: { state: true } // Set of group names; they are unique across tabs
    };

    constructor() {
        super();
        this._hpAmount = '';
        this._filter = '';
        this._closedGroups = new Set();
    }

    createRenderRoot() { return this; }

    updated(changedProperties) {
        if (changedProperties.has('actorData') && this.actorData) {
            this.dataset.actorUuid = this.actorData.actor.uuid;
        }
    }

    get _traySize() {
        return this.globalData.traySize;
    }

    // Remembered separately for each tray size; a small tray starts collapsed
    get _isCollapsed() {
        return setting("header-collapsed")?.[this._traySize] ?? (this._traySize === 'small');
    }

    async _toggleCollapsed() {
        const value = { ...setting("header-collapsed"), [this._traySize]: !this._isCollapsed };
        await game.settings.set(MODULE_ID, "header-collapsed", value);
        this.requestUpdate();
    }

    _selectTab(tab) {
        this._filter = '';
        this.dispatchEvent(new CustomEvent('ape-tab', { detail: tab, bubbles: true }));
    }

    render() {
        if (!this.actorData) return nothing;
        const { actor, sections } = this.actorData;
        const canManage = this.globalData.canManage;
        const tabs = ['actions', 'spells', 'items', 'skills', 'info'].filter(id =>
            id === 'actions' || !TAB_SECTIONS[id] || canManage || TAB_SECTIONS[id].some(s => sections[s]));
        const tab = tabs.includes(this.tab) ? this.tab : 'actions';

        return html`
            <header class="ape-header">
                ${this._isCollapsed ? this._renderCompactHeader(actor) : this._renderFullHeader(actor)}
                ${this._isDying(actor) ? this._renderDeathSaves(actor) : nothing}
                ${this._hpOpen ? this._renderHpEditor(actor) : nothing}
                ${this._renderLegendary(actor)}
                ${this._renderConditions(actor)}
            </header>
            <nav class="ape-tabs">
                ${tabs.map(id => html`
                    <button type="button" class="${id === tab ? 'active' : ''}" aria-pressed="${id === tab}" @click="${() => this._selectTab(id)}">${localize(`tab.${id}`)}</button>
                `)}
            </nav>
            <div class="ape-body">
                ${tab === 'skills' ? this._renderSkills(actor)
                    : tab === 'info' ? this._renderInfo(actor)
                    : this._renderList(actor, sections, tab, canManage)}
            </div>
        `;
    }

    /* -------------------------------------------- */
    /*  Header                                      */
    /* -------------------------------------------- */

    _renderName(actor) {
        const identity = getActorIdentity(actor);
        return html`
            <a class="ape-name" title="${localize("ui.open-sheet")}" @click="${() => this.api.openSheet(actor)}">
                <span class="ape-name-text">${this.actorData.name}</span>
                ${identity ? html`<span class="ape-identity" title="${identity}">${identity}</span>` : nothing}
            </a>
        `;
    }

    _renderCollapseToggle() {
        const label = localize(this._isCollapsed ? "ui.expand-header" : "ui.collapse-header");
        return html`
            <button type="button" class="ape-icon-button" title="${label}" aria-label="${label}" aria-expanded="${!this._isCollapsed}" @click="${this._toggleCollapsed}">
                <i class="fas ${this._isCollapsed ? 'fa-chevron-down' : 'fa-chevron-up'}"></i>
            </button>
        `;
    }

    _renderInspiration(actor) {
        if (actor.type !== "character") return nothing;
        const inspired = !!actor.system.attributes.inspiration;
        const label = localize(inspired ? "ui.inspired" : "ui.not-inspired");
        const animated = inspired && setting("show-inspiration-animation");
        return html`
            <button type="button" class="ape-inspiration ${inspired ? 'active' : ''} ${animated ? 'animated' : ''}"
                    title="${label}" aria-label="${label}" aria-pressed="${inspired}"
                    @click="${() => this.api.toggleInspiration(actor)}">
                <svg viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"></path>`}</svg>
            </button>
        `;
    }

    _renderPortrait(actor) {
        return html`<img src="${actor.img}" alt="" @click="${() => this.api.openSheet(actor)}">`;
    }

    _renderCompactHeader(actor) {
        return html`
            <div class="ape-compact">
                ${this._traySize !== 'small' ? html`<div class="ape-portrait">${this._renderPortrait(actor)}</div>` : nothing}
                ${this._renderName(actor)}
                <span class="ape-compact-ac" title="${game.i18n.localize("DND5E.ArmorClass")}"><b>${actor.system.attributes.ac.value}</b>${localize("stat.ac")}</span>
                ${this.actorData.needsInitiative ? this._renderInitiativeButton(actor) : nothing}
                ${this._renderCollapseToggle()}
            </div>
            ${this._isDying(actor) ? nothing : this._renderHp(actor)}
        `;
    }

    _renderFullHeader(actor) {
        const [left, right] = this.globalData.abilityColumns;
        return html`
            <div class="ape-title">
                ${this._renderName(actor)}
                ${this._renderCollapseToggle()}
            </div>
            <div class="ape-sheet">
                <div class="ape-abilities">${left.map(a => this._renderAbility(actor, a))}</div>
                <div class="ape-sheet-center">
                    <div class="ape-portrait">
                        ${this._renderPortrait(actor)}
                        ${this._renderInspiration(actor)}
                    </div>
                    ${this._isDying(actor) ? nothing : this._renderHp(actor)}
                </div>
                <div class="ape-abilities">${right.map(a => this._renderAbility(actor, a))}</div>
            </div>
            ${this._renderStats(actor)}
        `;
    }

    _renderAbility(actor, { key, label, abbreviation }) {
        const ability = actor.system.abilities?.[key];
        if (!ability) return nothing;
        const proficient = ability.proficient >= 1;
        const save = typeof ability.save === "object" ? ability.save.value : ability.save;
        return html`
            <div class="ape-ability">
                <button type="button" class="ape-ability-check" title="${label} ${localize("roll-check")} (${ability.value})" @click="${(e) => this.api.rollAbilityCheck(actor, key, e)}">
                    <span>${abbreviation}</span>
                    <b>${formatNumber(ability.mod)}</b>
                </button>
                <button type="button" class="ape-ability-save ${proficient ? 'proficient' : ''}" title="${label} ${localize("roll-save")}" @click="${(e) => this.api.rollSavingThrow(actor, key, e)}">
                    <i class="fas fa-shield-halved"></i>${formatNumber(save)}
                </button>
            </div>
        `;
    }

    // Stands in for the plain initiative stat while the actor still has to roll for the current combat
    _renderInitiativeButton(actor) {
        const { init } = actor.system.attributes;
        const label = localize("roll-initiative");
        return html`
            <button type="button" class="ape-initiative" title="${label}" aria-label="${label}" @click="${() => this.api.rollInitiative(actor)}">
                <b>${formatNumber(init?.total ?? init?.mod)}</b><span>${localize("stat.init")}</span>
            </button>
        `;
    }

    _renderStats(actor) {
        const { ac, init, prof, spell } = actor.system.attributes;
        const casts = Object.keys(actor.spellcastingClasses ?? {}).length > 0
            || (actor.type === "npc" && !!actor.system.attributes.spellcasting);
        const speed = getWalkingSpeed(actor);
        const stats = [
            { label: localize("stat.ac"), value: ac.value, title: game.i18n.localize("DND5E.ArmorClass") },
            { label: localize("stat.init"), value: formatNumber(init?.total ?? init?.mod), title: game.i18n.localize("DND5E.Initiative"), button: this.actorData.needsInitiative },
            { label: localize("stat.speed"), value: speed.value, title: speed.title },
            { label: localize("stat.prof"), value: formatNumber(prof), title: game.i18n.localize("DND5E.ProficiencyBonus") }
        ];
        if (casts) stats.push({ label: localize("stat.dc"), value: spell?.dc, title: localize("stat.dc-title") });
        return html`
            <div class="ape-stats">
                ${stats.map(s => s.button
                    ? this._renderInitiativeButton(actor)
                    : html`<div title="${s.title}"><b>${s.value}</b><span>${s.label}</span></div>`)}
            </div>
        `;
    }

    _isDying(actor) {
        return actor.type === "character" && actor.system.attributes.hp.value <= 0 && !setting("show-death-saves");
    }

    _renderHp(actor) {
        const hp = actor.system.attributes.hp;
        const max = Math.max(1, hp.effectiveMax ?? hp.max ?? 1);
        const percent = Math.min(100, Math.max(0, (hp.value / max) * 100));
        const tempPercent = Math.min(100 - percent, ((hp.temp || 0) / max) * 100);
        const state = percent > 50 ? '' : percent > 25 ? 'is-hurt' : 'is-critical';
        return html`
            <button type="button" class="ape-hp ${state}" title="${localize("ui.change-hp")}" aria-expanded="${!!this._hpOpen}" @click="${() => { this._hpOpen = !this._hpOpen; }}">
                <span class="ape-hp-fill" style="width: ${percent}%"></span>
                <span class="ape-hp-temp" style="left: ${percent}%; width: ${tempPercent}%"></span>
                <span class="ape-hp-text"><b>${hp.value}/${max}</b>${hp.temp ? html`<span>+${hp.temp}</span>` : nothing}</span>
            </button>
        `;
    }

    // One amount for everything: positive heals, negative damages. Temp only takes zero or more.
    _renderHpEditor(actor) {
        const amount = parseInt(this._hpAmount) || 0;
        const isDamage = this._hpAmount.trim().startsWith('-');
        const run = async (action) => {
            await action();
            this._hpAmount = '';
        };
        const apply = () => {
            if (amount) run(() => isDamage ? this.api.damage(actor, -amount) : this.api.heal(actor, amount));
        };
        // Only while the box has focus, so scrolling past it never changes the amount
        const onWheel = (e) => {
            if (document.activeElement !== e.currentTarget || !e.deltaY) return;
            e.preventDefault();
            this._hpAmount = String(amount - Math.sign(e.deltaY));
        };
        return html`
            <div class="ape-hp-editor">
                <input type="text" placeholder="0" aria-label="${localize("ui.amount")}" title="${localize("ui.amount-title")}" .value="${this._hpAmount}"
                    @input="${(e) => { this._hpAmount = e.target.value; }}"
                    @wheel="${onWheel}"
                    @keydown="${(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }}">
                <button type="button" class="${isDamage ? 'ape-damage' : 'ape-heal'}" ?disabled="${!amount}" @click="${apply}">${localize(isDamage ? "ui.damage" : "ui.heal")}</button>
                <button type="button" class="ape-temp" title="${localize("ui.temp-title")}" ?disabled="${isDamage || this._hpAmount.trim() === ''}" @click="${() => run(() => this.api.updateTempHP(actor, amount))}">${localize("ui.temp")}</button>
            </div>
        `;
    }

    _renderDeathSaves(actor) {
        const { failure, success } = actor.system.attributes.death;
        const dots = (count) => [0, 1, 2].map(i => html`<span class="ape-dot ${i < count ? 'filled' : ''}"></span>`);
        return html`
            <div class="ape-death">
                <div class="ape-death-counts">
                    <span>${localize("ui.saved")}</span><span class="ape-death-saved">${dots(success)}</span>
                    <span>${localize("ui.failed")}</span><span class="ape-death-failed">${dots(failure)}</span>
                </div>
                <button type="button" ?disabled="${failure >= 3 || success >= 3}" @click="${(e) => this.api.rollDeathSave(actor, e)}">${localize("ui.roll-death-save")}</button>
                <button type="button" class="ape-button" @click="${() => { this._hpOpen = !this._hpOpen; }}">${localize("ui.heal")}</button>
            </div>
        `;
    }

    // In the header rather than with the actions, as resistances are spent while looking at any tab
    _renderLegendary(actor) {
        const { legact, legres } = actor.system.resources ?? {};
        const pools = [
            { key: "legact", pool: legact, label: localize("ui.legendary-actions") },
            { key: "legres", pool: legres, label: localize("ui.legendary-resistances") }
        ].filter(({ pool }) => pool?.max > 0);
        if (!pools.length) return nothing;
        return html`
            <div class="ape-legendary">
                ${pools.map(({ key, pool, label }) => {
                    const left = Math.min(pool.max, Math.max(0, pool.max - pool.spent));
                    return html`
                        <div class="ape-${key} ${left ? '' : 'is-spent'}" role="group" aria-label="${label}: ${left}/${pool.max}">
                            <span class="ape-legendary-label">${label}</span>
                            <span class="ape-pips">
                                ${Array.from({ length: pool.max }, (_, i) => html`
                                    <button type="button" class="ape-pip ${i < left ? 'filled' : ''}"
                                        title="${localize(i < left ? "ui.legendary-spend" : "ui.legendary-regain")}"
                                        aria-label="${label} ${i + 1}" aria-pressed="${i < left}"
                                        @click="${() => this.api.adjustLegendary(actor, key, i)}"></button>
                                `)}
                            </span>
                        </div>
                    `;
                })}
            </div>
        `;
    }

    _renderConditions(actor) {
        const conditions = Object.entries(CONFIG.DND5E.conditionTypes)
            .filter(([id, c]) => !c.pseudo && id !== 'exhaustion')
            .map(([id, c]) => ({ id, label: game.i18n.localize(c.name), img: c.img, active: actor.statuses.has(id) }));
        const exhaustion = actor.system.attributes.exhaustion ?? 0;
        const exhaustionLabel = game.i18n.localize(CONFIG.DND5E.conditionTypes.exhaustion?.name ?? "Exhaustion");
        const chip = (label, onClick) => html`
            <button type="button" class="ape-chip" title="${localize("ui.remove-condition")}" @click="${onClick}">${label} <span aria-hidden="true">×</span></button>
        `;
        return html`
            <div class="ape-conditions">
                ${actor.statuses.has("concentrating") ? chip(localize("ui.concentrating"), () => this.api.endConcentration(actor)) : nothing}
                ${conditions.filter(c => c.active).map(c => chip(c.label, () => this.api.toggleCondition(actor, c.id)))}
                ${exhaustion ? chip(`${exhaustionLabel} ${exhaustion}`, () => this.api.updateExhaustion(actor, exhaustion - 1)) : nothing}
                <button type="button" class="ape-add-condition" aria-expanded="${!!this._conditionsOpen}" @click="${() => { this._conditionsOpen = !this._conditionsOpen; }}">
                    ${this._conditionsOpen ? localize("ui.done") : `+ ${localize("ui.condition")}`}
                </button>
            </div>
            ${this._conditionsOpen ? html`
                <div class="ape-condition-picker">
                    ${conditions.map(c => html`
                        <button type="button" class="${c.active ? 'active' : ''}" aria-pressed="${c.active}" title="${c.label}" @click="${() => this.api.toggleCondition(actor, c.id)}">
                            <img src="${c.img}" alt=""><span>${c.label}</span>
                        </button>
                    `)}
                </div>
                ${actor.system.attributes.exhaustion !== undefined ? html`
                    <div class="ape-exhaustion">
                        <span>${exhaustionLabel}</span>
                        ${[1, 2, 3, 4, 5, 6].map(level => html`
                            <button type="button" class="${level <= exhaustion ? 'active' : ''}" aria-pressed="${level <= exhaustion}"
                                @click="${() => this.api.updateExhaustion(actor, level === exhaustion ? level - 1 : level)}">${level}</button>
                        `)}
                    </div>
                ` : nothing}
            ` : nothing}
        `;
    }

    /* -------------------------------------------- */
    /*  Tabs                                        */
    /* -------------------------------------------- */

    _setGroups(names, isOpen) {
        const closed = new Set(this._closedGroups);
        for (const name of names) isOpen ? closed.delete(name) : closed.add(name);
        this._closedGroups = closed;
    }

    // Collapses every group on the tab, or expands them once all are collapsed
    _renderCollapseAll(sections, filter) {
        const names = sections.flatMap(s => Object.entries(s.groups ?? {}))
            .filter(([, group]) => group.items?.length || group.uses?.maximum)
            .map(([name]) => name);
        if (!names.length) return nothing;
        const isOpen = names.some(name => !this._closedGroups.has(name));
        const label = localize(isOpen ? "ui.collapse-all" : "ui.expand-all");
        return html`
            <button type="button" class="ape-button ape-collapse-all" title="${label}" aria-label="${label}" ?disabled="${!!filter}"
                    @click="${() => this._setGroups(names, !isOpen)}">
                <i class="fas ${isOpen ? 'fa-angles-up' : 'fa-angles-down'}"></i>
            </button>
        `;
    }

    _renderList(actor, sections, tab, canManage) {
        const manage = canManage && !!this._manage;
        if (manage && tab === 'items') sections = { inventory: { groups: this.actorData.carried } };
        if (manage && tab === 'spells' && this.actorData.allSpells) sections = { spell: this.actorData.allSpells };
        const ids = TAB_SECTIONS[tab].filter(id => sections[id]);
        const category = tab === 'spells' ? 'spell' : 'inventory';
        const filter = this._filter.trim().toLowerCase();
        const { showSpellDots, showSpellUses, showWeaponMastery } = this.globalData;
        return html`
            <div class="ape-toolbar">
                <input type="search" placeholder="${localize("ui.filter")}" aria-label="${localize("ui.filter")}" .value="${this._filter}" @input="${(e) => { this._filter = e.target.value; }}">
                ${this._renderCollapseAll(ids.map(id => sections[id]), filter)}
                ${canManage ? html`
                    <button type="button" class="ape-button ${manage ? 'active' : ''}" aria-pressed="${manage}" @click="${() => { this._manage = !manage; }}">${localize(manage ? "ui.done" : "ui.manage")}</button>
                ` : nothing}
            </div>
            ${manage && tab !== 'actions' ? html`
                <button type="button" class="ape-add-item" title="${localize(category === 'spell' ? "manage.add-spell-title" : "manage.add-item-title")}" @click="${() => this.api.addItemFromCompendium(actor, category)}">
                    + ${localize(category === 'spell' ? "ui.add-spell" : "ui.add-item")}
                </button>
            ` : nothing}
            ${tab === 'items' ? this._renderCurrency(actor) : nothing}
            ${manage && tab === 'items' ? this._renderAttunement(actor) : nothing}
            ${tab === 'spells' ? this._renderSpellInfo(actor, sections.spell?.prepared) : nothing}
            ${ids.map(id => html`
                <ape-section
                    class="ape-section"
                    .title="${tab === 'actions' ? sections[id].title : ''}"
                    .uses="${sections[id].uses}"
                    .items="${sections[id].items}"
                    .weaponSets="${sections[id].weaponSets}"
                    .groups="${sections[id].groups}"
                    .sectionId="${id}"
                    .closedGroups="${this._closedGroups}"
                    @ape-group-toggle="${(e) => this._setGroups([e.detail], this._closedGroups.has(e.detail))}"
                    .filter="${filter}"
                    .api="${this.api}"
                    .actor="${actor}"
                    .showSpellDots="${showSpellDots}"
                    .showSpellUses="${showSpellUses}"
                    .showWeaponMastery="${showWeaponMastery}"
                    .traySize="${this._traySize}"
                    .manage="${manage}">
                </ape-section>
            `)}
        `;
    }

    /* -------------------------------------------- */
    /*  Purse                                       */
    /* -------------------------------------------- */

    _setCoinDraft(id, value) {
        const { [id]: _, ...drafts } = this._coinDrafts ?? {};
        this._coinDrafts = value === undefined ? drafts : { ...drafts, [id]: value };
    }

    // Saves after `delay` ms, restarting the wait on each call, so a quick run of wheel steps is one update
    _saveCoin(actor, key, value, delay = 0) {
        const id = `${actor.uuid}.${key}`;
        this._coinTimers ??= {};
        clearTimeout(this._coinTimers[id]);
        this._coinTimers[id] = setTimeout(async () => {
            delete this._coinTimers[id];
            try {
                await this.api.updateCurrency(actor, key, value);
            } finally {
                // Kept if the value changed again while saving, as that change has its own save coming
                if (this._coinDrafts?.[id] === value) this._setCoinDraft(id, undefined);
            }
        }, delay);
    }

    // A plain number sets the coin; +n or -n adds to or takes from what is saved
    _parseCoin(text, saved) {
        const match = String(text).trim().match(/^([+-]?)(\d+)$/);
        if (!match) return null;
        const n = parseInt(match[2], 10);
        return Math.max(0, match[1] === '+' ? saved + n : match[1] === '-' ? saved - n : n);
    }

    _renderCurrency(actor) {
        const currency = actor.system.currency;
        if (!currency) return nothing;
        const coins = Object.entries(CONFIG.DND5E.currencies).filter(([key]) => key in currency);
        if (!coins.length) return nothing;
        const editable = actor.isOwner;
        const lang = game.i18n.lang;

        const draftOf = (key) => this._coinDrafts?.[`${actor.uuid}.${key}`];
        // Includes changes not yet saved, so the total keeps up with the wheel
        const valueOf = (key) => {
            const draft = draftOf(key);
            if (typeof draft === 'number') return draft;
            return (draft !== undefined ? this._parseCoin(draft, currency[key]) : null) ?? currency[key] ?? 0;
        };

        const total = coins.reduce((sum, [key, c]) => sum + valueOf(key) / (c.conversion || 1), 0);
        const gold = CONFIG.DND5E.currencies.gp ? game.i18n.localize(CONFIG.DND5E.currencies.gp.abbreviation) : '';
        let weight = '';
        if (game.settings.get("dnd5e", "currencyWeight")) {
            const metric = game.settings.get("dnd5e", "metricWeightUnits");
            const perUnit = CONFIG.DND5E.encumbrance?.currencyPerWeight?.[metric ? "metric" : "imperial"] || 50;
            const unit = CONFIG.DND5E.weightUnits?.[metric ? "kg" : "lb"]?.abbreviation ?? (metric ? "kg" : "lb");
            const count = coins.reduce((sum, [key]) => sum + valueOf(key), 0);
            weight = ` · ${(count / perUnit).toLocaleString(lang, { maximumFractionDigits: 1 })} ${game.i18n.localize(unit)}`;
        }

        const renderCoin = ([key, c]) => {
            const id = `${actor.uuid}.${key}`;
            const saved = currency[key] ?? 0;
            const draft = draftOf(key);
            const label = game.i18n.localize(c.label);
            // Only while the box has focus, so scrolling past it never changes the coins
            const step = (e, dir) => {
                e.preventDefault();
                const next = Math.max(0, valueOf(key) + dir);
                this._setCoinDraft(id, next);
                this._saveCoin(actor, key, next, 300);
            };
            const onWheel = (e) => {
                if (document.activeElement !== e.currentTarget || !e.deltaY) return;
                step(e, -Math.sign(e.deltaY));
            };
            const onKeydown = (e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') step(e, e.key === 'ArrowUp' ? 1 : -1);
                else if (e.key === 'Escape' && typeof draft === 'string') {
                    e.preventDefault();
                    this._setCoinDraft(id, undefined);
                }
            };
            // Fires on Enter or when the box loses focus
            const onChange = (e) => {
                const value = this._parseCoin(e.target.value, saved);
                if (value === null || value === saved) {
                    this._setCoinDraft(id, undefined);
                    e.target.value = String(saved);
                    return;
                }
                this._setCoinDraft(id, value);
                this._saveCoin(actor, key, value);
            };
            return html`
                <label class="ape-coin ape-coin-${key}" title="${game.i18n.format(`${MODULE_ID}.currency.coin-title`, { name: label })}">
                    <span class="ape-coin-dot" aria-hidden="true"></span>
                    <input type="text" inputmode="numeric" autocomplete="off" aria-label="${label}"
                        .value="${String(draft ?? saved)}"
                        ?disabled="${!editable}"
                        @input="${(e) => this._setCoinDraft(id, e.target.value)}"
                        @change="${onChange}"
                        @wheel="${onWheel}"
                        @keydown="${onKeydown}">
                    <span class="ape-coin-abbr">${game.i18n.localize(c.abbreviation)}</span>
                </label>
            `;
        };

        return html`
            <section class="ape-currency" aria-label="${localize("currency.title")}">
                <div class="ape-currency-header">
                    <span class="ape-currency-title">${localize("currency.title")}</span>
                    <span class="ape-currency-total" title="${localize("currency.total-title")}">≈ <b>${total.toLocaleString(lang, { maximumFractionDigits: 2 })}</b> ${gold}${weight}</span>
                    ${editable ? html`
                        <button type="button" class="ape-button" title="${localize("currency.consolidate-title")}" aria-label="${localize("currency.consolidate")}"
                                @click="${() => this.api.consolidateCurrency(actor)}">
                            <i class="fas fa-angles-up"></i>
                        </button>
                    ` : nothing}
                </div>
                <div class="ape-coins">${coins.map(renderCoin)}</div>
            </section>
        `;
    }

    _renderAttunement(actor) {
        const { value, max } = actor.system.attributes.attunement ?? {};
        if (!max) return nothing;
        return html`<div class="ape-spell-info"><span>${game.i18n.localize("DND5E.Attuned")} <b>${value} / ${max}</b></span></div>`;
    }

    _renderSpellInfo(actor, prepared) {
        const attack = actor.system.attributes.spell?.attack;
        return html`
            <div class="ape-spell-info">
                ${attack !== undefined ? html`<span>${localize("ui.spell-attack")} <b>${formatNumber(attack)}</b></span>` : nothing}
                ${(prepared ?? []).map(p => html`
                    <span title="${game.i18n.format(`${MODULE_ID}.manage.prepared-count-title`, { class: p.name })}">
                        ${prepared.length > 1 ? p.name : localize("manage.prepared-title")} <b>${p.value} / ${p.max}</b>
                    </span>
                `)}
            </div>
        `;
    }

    _renderSkills(actor) {
        const config = this.actorData.skills;
        return html`
            <div class="ape-skills">
                ${Object.entries(actor.system.skills ?? {}).filter(([key]) => config[key]).map(([key, skill]) => {
                    const level = { 0.5: 'half', 1: 'proficient', 2: 'expert' }[skill.proficient] ?? '';
                    return html`
                        <button type="button" class="ape-skill ${level}" title="${config[key].label} (${skill.ability}). ${localize("ui.passive")} ${skill.passive}"
                                @click="${(e) => this.api.rollSkill(actor, key, e)}"
                                @contextmenu="${(e) => { e.preventDefault(); this.api.rollSkill(actor, key, e, true); }}">
                            <span class="ape-skill-dot"></span>
                            <span class="ape-skill-name">${config[key].label}</span>
                            <b>${formatNumber(skill.total)}</b>
                            <span class="ape-skill-passive">${skill.passive}</span>
                        </button>
                    `;
                })}
            </div>
        `;
    }

    _renderInfo(actor) {
        const isCharacter = actor.type === "character";
        return html`
            <div class="ape-rests">
                <button type="button" class="ape-button" @click="${() => this.api.shortRest(actor)}"><i class="fas fa-utensils"></i> ${localize("ui.short-rest")}</button>
                <button type="button" class="ape-button" @click="${() => this.api.longRest(actor)}"><i class="fas fa-campground"></i> ${localize("ui.long-rest")}</button>
            </div>
            ${this._renderHitDice(actor)}
            ${isCharacter && setting("show-xp-info") ? this._renderExperience(actor) : nothing}
            ${isCharacter ? html`<div class="ape-race-class" .innerHTML="${generateRaceClassDisplay(actor)}"></div>` : nothing}
            ${setting("show-detailed-info") ? this._renderDetails(actor) : nothing}
        `;
    }

    _renderHitDice(actor) {
        const classes = Array.from(actor.system.attributes.hd?.classes ?? [])
            .sort((a, b) => parseInt(b.system.hd.denomination.slice(1)) - parseInt(a.system.hd.denomination.slice(1)));
        if (actor.type !== "character" || classes.length === 0) return nothing;
        return html`
            <div class="ape-hit-dice">
                <h3 class="ape-section-title">${game.i18n.localize("DND5E.HitDice")}</h3>
                ${classes.map(cls => {
                    const { value, max, denomination } = cls.system.hd;
                    const count = Math.clamp(this._hitDiceCounts?.[cls.id] ?? 1, Math.min(1, value), value);
                    const setCount = (n) => {
                        this._hitDiceCounts = { ...this._hitDiceCounts, [cls.id]: Math.clamp(n, 1, Math.max(1, value)) };
                    };
                    return html`
                        <div class="ape-hit-dice-row">
                            <span>${cls.name} <b>${value}/${max}</b></span>
                            <button type="button" class="ape-button" aria-label="-1" ?disabled="${count <= 1}" @click="${() => setCount(count - 1)}">−</button>
                            <button type="button" class="ape-button" aria-label="+1" ?disabled="${count >= value}" @click="${() => setCount(count + 1)}">+</button>
                            <button type="button" class="ape-button"
                                title="${game.i18n.localize("DND5E.HitDiceRoll")}: ${cls.name} (${count}${denomination})"
                                ?disabled="${!value}"
                                @click="${() => this.api.rollHitDice(actor, cls, count)}">
                                <i class="fas fa-dice-d20"></i> ${count}${denomination}
                            </button>
                        </div>
                    `;
                })}
            </div>
        `;
    }

    _renderExperience(actor) {
        const { value, min, max, pct } = actor.system.details.xp;
        const change = (delta) => this.api.updateXP(actor, Math.clamp(value + delta, min ?? 0, max));
        const steps = [1, 10, 100, 1000];
        return html`
            <div class="ape-xp">
                <button type="button" class="ape-xp-label" title="${localize("ui.change-xp")}" aria-expanded="${!!this._xpOpen}" @click="${() => { this._xpOpen = !this._xpOpen; }}">
                    <span>${localize("ui.experience")}</span><b>${value} / ${max}</b>
                </button>
                <div class="ape-xp-track"><div style="width: ${pct}%"></div></div>
                ${this._xpOpen ? html`
                    <div class="ape-xp-steps">
                        ${steps.map(n => html`<button type="button" class="ape-button" ?disabled="${value >= max}" @click="${() => change(n)}">+${n}</button>`)}
                        ${steps.map(n => html`<button type="button" class="ape-button" ?disabled="${value <= min}" @click="${() => change(-n)}">−${n}</button>`)}
                    </div>
                    <button type="button" class="ape-button" ?disabled="${value >= max}" @click="${() => this.api.updateXP(actor, max)}">${localize("ui.next-level")}</button>
                ` : nothing}
            </div>
        `;
    }

    _renderDetails(actor) {
        const traits = actor.system.traits ?? {};
        const senses = actor.system.attributes?.senses ?? {};

        // Resolve a SimpleTraitField/DamageTraitField (picklist Set + free-text "custom") into display labels.
        const resolveTrait = (traitKey, category) => {
            const data = traits[traitKey];
            const keyed = Array.from(data?.value ?? []).map(key => dnd5e.documents.Trait.keyLabel(key, { trait: category }));
            const custom = dnd5e.utils.splitSemicolons(data?.custom ?? "");
            return [...keyed, ...custom];
        };

        const senseUnits = senses.units ?? "ft";
        const senseLabels = Object.entries(senses.ranges ?? {})
            .filter(([, range]) => range > 0)
            .map(([key, range]) => `${CONFIG.DND5E.senses[key]?.label ?? CONFIG.DND5E.senses[key] ?? key}: ${range}${senseUnits}`);

        const movement = actor.system.attributes?.movement ?? {};
        const moveUnits = movement.units ?? "ft";
        const speedLabels = Object.entries(CONFIG.DND5E.movementTypes)
            .filter(([key, config]) => !config.hidden && (movement[key] || key === "walk"))
            .map(([key, config]) => {
                // dnd5e 5.x labels walking speed just "Speed", which the heading already says
                if (key === "walk") return `${movement.walk ?? 0}${moveUnits}`;
                const label = (key === "fly" && movement.hover)
                    ? game.i18n.format("DND5E.MOVEMENT.HoverSpeed", { speed: config.label })
                    : config.label;
                return `${label}: ${movement[key] ?? 0}${moveUnits}`;
            });

        // traits.weaponProf.mastery.value holds weapon base-item keys (e.g. "handaxe"), not mastery keys.
        // The actual mastery (e.g. "Vex") lives on the actor's own weapon item of that base type.
        const weaponsByBaseType = new Map();
        for (const item of actor.itemTypes.weapon) {
            const baseItem = item.system.type?.baseItem;
            if (baseItem && !weaponsByBaseType.has(baseItem)) weaponsByBaseType.set(baseItem, item);
        }
        const masteryLabels = Array.from(traits.weaponProf?.mastery?.value ?? []).map(key => {
            const weaponName = dnd5e.documents.Trait.keyLabel(key, { trait: "weapon" });
            const masteryKey = weaponsByBaseType.get(key)?.system.mastery;
            if (!masteryKey) return weaponName;
            return `${weaponName}: ${game.i18n.localize(CONFIG.DND5E.weaponMasteries[masteryKey]?.label ?? masteryKey)}`;
        });

        const rows = [
            ["speed", speedLabels],
            ["resistances", resolveTrait("dr", "dr")],
            ["immunities", resolveTrait("di", "di")],
            ["vulnerabilities", resolveTrait("dv", "dv")],
            ["condition-immunities", resolveTrait("ci", "ci")],
            ["senses", senseLabels],
            ["languages", resolveTrait("languages", "languages")],
            ["armor", resolveTrait("armorProf", "armor")],
            ["weapons", resolveTrait("weaponProf", "weapon")],
            ["masteries", masteryLabels]
        ].filter(([, values]) => values.length);

        return html`
            <dl class="ape-details">
                ${rows.map(([key, values]) => html`<div><dt>${localize(`info.${key}`)}</dt><dd>${values.join(', ')}</dd></div>`)}
            </dl>
        `;
    }
}
customElements.define('ape-actor', ApeActor);
