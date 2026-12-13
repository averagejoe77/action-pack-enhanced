import { LitElement, html, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { getItemDetails, getItemActivationTypes, getItemSummary, getRitualAdeptClasses, getUsableActivities, isRitualAdeptSpell } from '../utils.js';
import { startItemDrag, endItemDrag } from '../drag-target.js';

const speciesTraits = [
    {name: "Elf", type: "Elf Lineage",  values: [ "Drow", "High", "Wood"]},
    {name: "Tiefling", type: "Fiendish Legacy", values: ["Abyssal", "Chthonic", "Infernal"]}
];

const localize = (key) => game.i18n.localize(`action-pack-enhanced.${key}`);

export class ApeItem extends LitElement {
    static properties = {
        // Foundry mutates Item documents in place, so the reference passed down never
        // changes even when system.prepared/quantity/etc. do. Force a re-render on every
        // reassignment instead of relying on Lit's default reference-equality check.
        item: { type: Object, hasChanged: () => true },
        uses: { type: Object },
        api: { type: Object },
        masteryIds: { type: Array },
        expanded: { type: Boolean, state: true },
        description: { type: Object, state: true },
        showWeaponMastery: { type: Boolean },
        traySize: { type: String },
        manage: { type: Boolean } // manage mode is on (only possible when unlocked)
    };

    // Use Light DOM to inherit global styles
    createRenderRoot() {
        return this;
    }

    // Used on click rather than mousedown, so that pressing down can also begin a drag
    _onRoll(e) {
        e.preventDefault();
        e.stopPropagation();
        this.api.rollItem(this.item, e);
    }

    _onChoose(e) {
        e.preventDefault();
        e.stopPropagation();
        this.api.rollItem(this.item, e, { choose: true });
    }

    _onRecharge(e) {
        e.stopPropagation();
        this.api.rollRecharge(this.item);
    }

    async _onToggleExpand() {
        this.expanded = !this.expanded;
        if (this.expanded && !this.description) {
            this.description = await this.api.getItemDescription(this.item);
        }
    }

    // The icon and name are divs, not buttons: Firefox can't start a drag from inside a button
    _onKey(e, action) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        action.call(this, e);
    }

    _onEquip(e) {
        e.stopPropagation();
        this.item.update({ "system.equipped": true });
    }

    _getMastery() {
        if (!this.showWeaponMastery || this.item.type !== 'weapon') return null;
        const mastery = this.item.system.mastery;
        if (!mastery) return null;
        const baseItem = this.item.system.type?.baseItem;
        const known = new Set(this.masteryIds || []);
        return { label: localize(`masteries.${mastery}`), active: !!baseItem && known.has(baseItem) };
    }

    // Ammunition count for weapons that require a specific ammo type (e.g. Shortbow -> arrow)
    _getAmmo() {
        const sys = this.item.system;
        if (this.item.type !== "weapon" || !sys.ammunition?.type) return null;
        const total = (sys.ammunitionOptions ?? []).reduce((sum, o) => sum + (o.item.system.quantity || 0), 0);
        const typeKey = CONFIG.DND5E.consumableTypes?.ammo?.subtypes?.[sys.ammunition.type];
        return `${typeKey ? game.i18n.localize(typeKey) : sys.ammunition.type}: ${total}`;
    }

    render() {
        if (!this.item) return nothing;
        const item = this.item;
        const sys = item.system;
        const isSpell = item.type === 'spell';
        const isLarge = this.traySize === 'large';
        const isSmall = this.traySize === 'small';
        const rarity = sys.rarity || '';

        const activationTypes = getItemActivationTypes(item);
        const tags = [];
        if (activationTypes.has('bonus')) tags.push(localize("tag.bonus"));
        if (activationTypes.has('reaction')) tags.push(localize("tag.reaction"));
        const flags = [];
        if (sys.properties?.has("ritual")) flags.push(localize("tag.ritual"));
        if (sys.properties?.has("concentration")) flags.push(localize("tag.concentration"));
        const mastery = this._getMastery();
        const ammo = this._getAmmo();

        // There is room for labels beside the name on a large tray; otherwise they go under it
        const details = [];
        if (!isLarge) details.push(...tags, ...flags, mastery?.active ? mastery.label : null);
        if (!isSmall) details.push(getItemSummary(item));
        if (ammo) details.push(ammo);
        const subline = details.filter(Boolean).join(', ');

        // Ritual Adept rituals are castable while unprepared, so they aren't dimmed, but
        // the prepare toggle still reflects their real state.
        const isUnprepared = isSpell && sys.prepared === 0;
        const isRitualAdept = isUnprepared && isRitualAdeptSpell(item, getRitualAdeptClasses(item.actor));
        const isDimmed = isUnprepared && !isRitualAdept && !this.manage;

        const showUses = this.uses && (!isSpell || sys.method === 'innate');
        const isShield = item.type === "equipment" && ((sys.identified && sys.identifier === "shield") || item.name.includes("Shield"));
        const canEquip = (item.type === "weapon" || isShield) && !sys.equipped && item.name !== "Unarmed Strike";
        const hasQuantity = sys.quantity !== undefined;
        const canTogglePrepared = isSpell && sys.method === 'spell' && sys.prepared !== 2;
        const canToggleEquipped = (["weapon", "equipment"].includes(item.type) || !!sys.attunement) && item.name !== "Unarmed Strike";
        // Manage controls go under the name where they would leave it no room
        const isStacked = this.manage && (isLarge ? canToggleEquipped : hasQuantity || (isSmall && canTogglePrepared));

        const useLabel = game.i18n.format("action-pack-enhanced.ui.use-item", { item: item.name });
        return html`
            <div class="ape-item-row ${isDimmed ? 'is-dimmed' : ''} ${isStacked ? 'is-stacked' : ''}"
                    draggable="true"
                    title="${isDimmed ? localize("flag.unprepared-title") : ''}"
                    @dragstart="${(e) => startItemDrag(e, item)}"
                    @dragend="${endItemDrag}">
                <div class="ape-item-icon ${rarity}" role="button" tabindex="0"
                        title="${useLabel}. ${localize("drag-to-target")}${getUsableActivities(item).length > 1 ? `. ${localize("ui.choose-activity")}` : ''}" aria-label="${useLabel}"
                        @click="${this._onRoll}"
                        @contextmenu="${this._onChoose}"
                        @keydown="${(e) => this._onKey(e, this._onRoll)}">
                    <img src="${item.img}" alt="" draggable="false">
                    <i class="fas fa-dice-d20"></i>
                </div>
                <div class="ape-item-name" role="button" tabindex="0" aria-expanded="${this.expanded ? 'true' : 'false'}"
                        @click="${this._onToggleExpand}"
                        @keydown="${(e) => this._onKey(e, this._onToggleExpand)}">
                    <span class="ape-item-title ${rarity}" title="${item.name}">${item.name}</span>
                    ${subline ? html`<span class="ape-item-sub">${subline}</span>` : nothing}
                </div>
                ${this.manage ? this._renderManage({ hasQuantity, canToggleEquipped, canTogglePrepared, isUnprepared, isRitualAdept }) : html`
                    ${isLarge && flags.length ? html`<span class="ape-item-flags">${flags.join(', ')}</span>` : nothing}
                    ${isLarge ? tags.map(tag => html`<span class="ape-tag">${tag}</span>`) : nothing}
                    ${isLarge && mastery ? html`<span class="ape-tag ${mastery.active ? '' : 'is-inactive'}">${mastery.label}</span>` : nothing}
                    ${item.hasRecharge ? this._renderRecharge() : nothing}
                    ${showUses ? html`<span class="ape-item-uses">${this.uses.available}${this.uses.maximum ? `/${this.uses.maximum}` : ''}</span>` : nothing}
                    ${canEquip ? html`<button type="button" class="ape-button" title="${localize("flag.unequipped-title")}" @click="${this._onEquip}">${localize("flag.unequipped")}</button>` : nothing}
                `}
            </div>
            ${this.expanded ? html`
                <div class="ape-item-summary">
                    ${this._renderItemDetails()}
                    ${this.description ? html`<div>${unsafeHTML(this.description.description)}</div>` : html`<i class="fas fa-spinner fa-spin"></i>`}
                    <div class="ape-item-properties">${this._renderItemProperties()}</div>
                </div>
            ` : nothing}
        `;
    }

    _renderRecharge() {
        if (!this.item.isOnCooldown) return html`<span class="ape-item-uses"><i class="fas fa-bolt"></i></span>`;
        const formula = this.item.system.uses?.recovery?.find(r => r.period === "recharge")?.formula;
        return html`<button type="button" class="ape-button" @click="${this._onRecharge}"><i class="fas fa-dice-six"></i> ${formula}+</button>`;
    }

    _renderManage({ hasQuantity, canToggleEquipped, canTogglePrepared, isUnprepared, isRitualAdept }) {
        const { equipped, attuned, attunement } = this.item.system;
        const toggle = (active, on, off, onClick) => html`
            <button type="button" class="ape-button ape-toggle ${active ? 'is-on' : ''}" aria-pressed="${!!active}" @click="${onClick}">
                ${game.i18n.localize(active ? on : off)}
            </button>
        `;
        const quantity = this.item.system.quantity;
        const prepareTitle = !isUnprepared ? "manage.prepared-title"
            : isRitualAdept ? "manage.ritual-adept-toggle-title" : "manage.unprepared-toggle-title";
        const controls = html`
            ${hasQuantity ? html`
                <span class="ape-item-quantity" title="${localize("manage.quantity-title")}">
                    <button type="button" class="ape-button" aria-label="-1" ?disabled="${quantity <= 0}" @click="${() => this.api.updateItemQuantity(this.item, quantity - 1)}">−</button>
                    <input type="text" inputmode="numeric" aria-label="${localize("manage.quantity-title")}" .value="${String(quantity)}"
                        @keydown="${(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}"
                        @change="${(e) => this.api.updateItemQuantity(this.item, parseInt(e.target.value))}">
                    <button type="button" class="ape-button" aria-label="+1" @click="${() => this.api.updateItemQuantity(this.item, quantity + 1)}">+</button>
                </span>
            ` : nothing}
            ${canToggleEquipped ? toggle(equipped, "DND5E.Equipped", "DND5E.ContextMenuActionEquip", () => this.api.toggleEquipped(this.item)) : nothing}
            ${canToggleEquipped && attunement ? toggle(attuned, "DND5E.Attuned", "DND5E.ContextMenuActionAttune", () => this.api.toggleAttuned(this.item)) : nothing}
            ${canTogglePrepared ? html`
                <button type="button" class="ape-button ape-toggle ${isUnprepared ? '' : 'is-on'}" aria-pressed="${!isUnprepared}"
                        title="${localize(prepareTitle)}" @click="${() => this.api.toggleSpellPrepared(this.item)}">
                    ${localize(isUnprepared ? "ui.prepare" : "manage.prepared-title")}
                </button>
            ` : nothing}
        `;
        return html`
            ${hasQuantity || canToggleEquipped || canTogglePrepared ? html`<div class="ape-item-controls">${controls}</div>` : nothing}
            <button type="button" class="ape-icon-button ape-delete" title="${localize("manage.delete-item-title")}" aria-label="${localize("manage.delete-item-title")}"
                    @click="${() => this.api.deleteItem(this.item)}">
                <i class="fas fa-trash"></i>
            </button>
        `;
    }

    _renderItemDetails() {
        const item = this.item;
        const details = getItemDetails(item);
        const source = item.type === "spell" && item.getFlag('dnd5e', 'advancementOrigin')
            ? this._getItemSource(item, item.actor) : null;

        return html`
            ${source ? html`<p><strong>Source:</strong> ${source.name} (${source.type})</p>` : nothing}
            ${details.school ? html`<p><strong>School:</strong> ${details.school}</p>` : nothing}
            ${details.castingTime ? html`<p><strong>Casting Time:</strong> ${details.castingTime}</p>` : nothing}
            ${details.range ? html`<p><strong>Range:</strong> ${details.range}</p>` : nothing}
            ${details.duration ? html`<p><strong>Duration:</strong> ${details.duration}</p>` : nothing}
            ${details.materials ? html`<p><strong>Materials:</strong> ${details.materials}</p>` : nothing}
        `;
    }

    _renderItemProperties() {
        const labels = this.item.labels ?? {};
        const damageTypes = labels.damageTypes ? labels.damageTypes.split(',').map(t => t.trim()) : [];
        const properties = (labels.properties ?? []).map(p => p.label)
            .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
        return [...damageTypes, ...properties].map(p => html`<span class="ape-tag">${p}</span>`);
    }

    _getItemSource(item, actor) {
        const originString = item.flags?.dnd5e?.advancementOrigin;
        if (!originString) return null;
        const originItem = actor.items.get(originString.split('.')[0]);
        if (originItem?.type === "feat") {
            return { name: originItem.name, type: originItem.system.type.label };
        }
        if (originItem?.type === "race") {
            const [species, trait] = originItem.name.split(', ');
            const traitData = speciesTraits.find(st => st.name === species && st.values.includes(trait));
            return { name: species, type: traitData ? `${trait} ${traitData.type}` : "Species Trait" };
        }
        return null;
    }
}
customElements.define('ape-item', ApeItem);
