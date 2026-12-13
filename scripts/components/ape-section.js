import { LitElement, html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import './ape-item.js';

function matchesFilter(entry, filter) {
    return !filter || entry.item.name.toLowerCase().includes(filter);
}

// Keyed by item, so an expanded row stays with its item when the list changes
function renderItems(host, entries) {
    return html`
        <div class="ape-items">
            ${repeat(entries, entry => entry.item.uuid, entry => html`
                <ape-item class="ape-item"
                    data-item-uuid="${entry.item.uuid}"
                    .item="${entry.item}"
                    .uses="${entry.uses}"
                    .api="${host.api}"
                    .masteryIds="${host.actor?.system?.traits?.weaponProf?.mastery?.value}"
                    .showWeaponMastery="${host.showWeaponMastery}"
                    .traySize="${host.traySize}"
                    .manage="${host.manage}">
                </ape-item>
            `)}
        </div>
    `;
}

export class ApeSection extends LitElement {
    static properties = {
        title: { type: String }, // Omitted when the section has a tab to itself
        uses: { type: Object },
        items: { type: Array }, // Array of {item, uses} objects
        weaponSets: { type: Array }, // Array of Weapon Sets
        groups: { type: Object }, // Object of groups
        sectionId: { type: String },
        closedGroups: { type: Object }, // Set of group names, kept by ape-actor
        filter: { type: String },
        api: { type: Object },
        showSpellDots: { type: Boolean },
        showSpellUses: { type: Boolean },
        actor: { type: Object },
        showWeaponMastery: { type: Boolean },
        traySize: { type: String },
        manage: { type: Boolean }
    };

    createRenderRoot() {
        return this;
    }

    _onDrop(e, setIndex, slot) {
        e.preventDefault();
        e.stopPropagation();
        let data;
        try {
            data = JSON.parse(e.dataTransfer.getData("text/plain"));
        } catch {
            return; // Something other than an item was dropped here
        }
        if (data.uuid) {
            this.api.setWeaponSetItem(this.actor, setIndex, slot, data.uuid, data.rarity);
        }
    }

    _onClear(e, setIndex, slot) {
        e.preventDefault();
        this.api.clearWeaponSetItem(this.actor, setIndex, slot);
    }

    _renderWeaponSlot(set, slot, emptyIcon) {
        const item = set[slot];
        return html`
            <span class="ape-weapon-slot ${item ? `filled ${item.rarity ?? ''}` : ''}"
                    title="${item?.name ?? ''}"
                    @drop="${(e) => this._onDrop(e, set.index, slot)}"
                    @dragover="${(e) => e.preventDefault()}"
                    @contextmenu="${(e) => this._onClear(e, set.index, slot)}">
                ${item ? html`<img src="${item.img}" alt="${item.name}" draggable="false">` : html`<i class="fas ${emptyIcon}"></i>`}
            </span>
        `;
    }

    _renderWeaponSets() {
        if (!this.weaponSets || this.filter) return nothing;
        return html`
            <div class="ape-weapon-sets">
                ${this.weaponSets.map(set => html`
                    <div class="ape-weapon-set ${set.active ? 'active' : ''}" @click="${() => this.api.equipWeaponSet(this.actor, set.index)}">
                        ${this._renderWeaponSlot(set, 'main', 'fa-sword')}
                        ${this._renderWeaponSlot(set, 'off', 'fa-shield')}
                    </div>
                `)}
            </div>
        `;
    }

    // Spell points (dnd5e-spellpoints)
    _renderUses() {
        if (!this.uses?.maximum || this.filter) return nothing;
        const setting = (key) => game.settings.get("action-pack-enhanced", key);
        const percent = Math.min(100, Math.max(0, (this.uses.available / this.uses.maximum) * 100));
        return html`
            <div class="ape-section-uses" style="--ape-points-text: ${setting("spellPointsTextColor")}; --ape-points-start: ${setting("spellPointsBarColorStart")}; --ape-points-end: ${setting("spellPointsBarColorEnd")}">
                <div class="ape-section-uses-bar" style="width: ${percent}%"></div>
                <span>${this.uses.available} / ${this.uses.maximum}</span>
            </div>
        `;
    }

    render() {
        const items = (this.items ?? []).filter(entry => matchesFilter(entry, this.filter));
        const groups = Object.entries(this.groups ?? {});
        if (this.filter && !items.length && !groups.some(([, g]) => g.items?.some(entry => matchesFilter(entry, this.filter)))) {
            return nothing;
        }
        return html`
            ${this.title ? html`<h3 class="ape-section-title">${game.i18n.localize(this.title)}</h3>` : nothing}
            ${this._renderUses()}
            ${this._renderWeaponSets()}
            ${items.length ? renderItems(this, items) : nothing}
            ${repeat(groups, ([groupName]) => groupName, ([groupName, group]) => html`
                <ape-group
                    class="ape-group"
                    .group="${group}"
                    .groupName="${groupName}"
                    .isOpen="${!this.closedGroups?.has(groupName)}"
                    .filter="${this.filter}"
                    .api="${this.api}"
                    .actor="${this.actor}"
                    .showSpellDots="${this.showSpellDots}"
                    .showSpellUses="${this.showSpellUses}"
                    .showWeaponMastery="${this.showWeaponMastery}"
                    .traySize="${this.traySize}"
                    .manage="${this.manage}">
                </ape-group>
            `)}
        `;
    }
}
customElements.define('ape-section', ApeSection);

export class ApeGroup extends LitElement {
    static properties = {
        group: { type: Object },
        groupName: { type: String },
        filter: { type: String },
        api: { type: Object },
        actor: { type: Object },
        showSpellDots: { type: Boolean },
        showSpellUses: { type: Boolean },
        showWeaponMastery: { type: Boolean },
        traySize: { type: String },
        isOpen: { type: Boolean },
        manage: { type: Boolean }
    };

    constructor() {
        super();
        this.isOpen = true;
        this.showCost = !!game.modules.get("dnd5e-spellpoints")?.active;
    }

    createRenderRoot() { return this; }

    _toggle() {
        this.dispatchEvent(new CustomEvent('ape-group-toggle', { detail: this.groupName, bubbles: true }));
    }

    render() {
        if (!this.group) return nothing;
        const { uses, title, cost } = this.group;
        const items = (this.group.items ?? []).filter(entry => matchesFilter(entry, this.filter));
        const hasSlots = !!uses?.maximum;
        if (!items.length && (!hasSlots || this.filter)) return nothing;

        const isOpen = this.isOpen || !!this.filter;
        return html`
            <div class="ape-group-header">
                <button type="button" class="ape-group-title" aria-expanded="${isOpen}" @click="${this._toggle}">
                    <i class="fas fa-chevron-down ${isOpen ? '' : 'is-closed'}"></i>
                    <span>${game.i18n.localize(title)}</span>
                </button>
                ${hasSlots && this.showSpellDots ? this._renderSlots(uses) : nothing}
                ${hasSlots && this.showSpellUses ? html`<span class="ape-group-uses">${uses.available}/${uses.maximum}</span>` : nothing}
                ${cost && this.showCost ? html`<span class="ape-group-uses">${game.i18n.format("action-pack-enhanced.ui.spell-point-cost", { cost })}</span>` : nothing}
            </div>
            ${isOpen && items.length ? renderItems(this, items) : nothing}
        `;
    }

    _renderSlots(uses) {
        return html`
            <span class="ape-slots">
                ${Array.from({ length: uses.maximum }).map((_, i) => html`
                    <button type="button" class="ape-slot ${i < uses.available ? 'filled' : ''}"
                        aria-label="${game.i18n.format("action-pack-enhanced.ui.spell-slot", { number: i + 1 })}"
                        aria-pressed="${i < uses.available}"
                        @click="${() => this.api.adjustSpellSlot(this.actor, this.groupName, i)}"></button>
                `)}
            </span>
        `;
    }
}
customElements.define('ape-group', ApeGroup);
