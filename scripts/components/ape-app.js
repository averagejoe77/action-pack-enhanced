import { LitElement, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import './ape-actor.js';
import './ape-premium-badge.js';
import './ape-version-badge.js';
import { versionCheck } from '../version-check.js';
import { highlightActor } from '../token-highlight.js';

export class ApeApp extends LitElement {
    static properties = {
        data: { type: Object }, // Contains actors
        globalData: { type: Object }, // Contains tray size, abilityColumns, display settings
        api: { type: Object },
        _activeUuid: { state: true }, // Which of several selected actors is shown
        _tab: { state: true } // Kept here so it survives switching actors
    };

    constructor() {
        super();
        this._tab = 'actions';
    }

    createRenderRoot() { return this; }

    get _active() {
        const actors = this.data?.actors ?? [];
        return actors.find(a => a.actor.uuid === this._activeUuid) ?? actors[0];
    }

    updated() {
        this.updateHighlight();
    }

    // Also called when the tray is opened or closed by hand
    updateHighlight() {
        const isSwitching = this.data?.actors?.length > 1 && this.classList.contains("is-open");
        highlightActor(isSwitching ? this._active.actor : null);
    }

    render() {
        if (!this.data || !this.globalData) return nothing;
        const actors = this.data.actors ?? [];
        const active = this._active;

        return html`
            <div class="ape-wrapper" @ape-tab="${(e) => { this._tab = e.detail; }}">
                ${actors.length > 1 ? this._renderSwitcher(actors, active) : nothing}
                ${active ? keyed(active.actor.uuid, html`
                    <ape-actor
                        class="ape-actor"
                        .actorData="${active}"
                        .globalData="${this.globalData}"
                        .api="${this.api}"
                        .tab="${this._tab}">
                    </ape-actor>
                `) : html`
                    <div class="ape-empty-tray">
                        <i class="fas fa-dice-d20"></i>
                    </div>
                `}
                <footer class="ape-footer">
                    <button type="button" class="ape-end-turn" @click="${() => this.api.endTurn()}">
                        ${game.i18n.localize("action-pack-enhanced.end-turn")}
                    </button>
                    ${this._renderBadges()}
                </footer>
            </div>
        `;
    }

    // One actor at a time, with arrows that wrap around at either end
    _renderSwitcher(actors, active) {
        const { actor, name } = active;
        const hp = actor.system.attributes.hp;
        const percent = Math.min(100, Math.max(0, (hp.value / (hp.effectiveMax || hp.max || 1)) * 100));
        const index = actors.indexOf(active);
        const arrow = (step, icon, key) => {
            const target = actors[(index + step + actors.length) % actors.length];
            const label = game.i18n.format(`action-pack-enhanced.ui.${key}`, { name: target.name });
            return html`
                <button type="button" class="ape-switcher-arrow" title="${label}" aria-label="${label}" @click="${() => { this._activeUuid = target.actor.uuid; }}">
                    <i class="fas ${icon}"></i>
                </button>
            `;
        };
        return html`
            <div class="ape-switcher">
                ${arrow(-1, "fa-chevron-left", "previous-token")}
                <div class="ape-switcher-current" title="${name}" aria-live="polite">
                    <span class="ape-switcher-name">${name}</span>
                    <span class="ape-switcher-count">${index + 1} / ${actors.length}</span>
                    <span class="ape-switcher-hp"><span style="width: ${percent}%"></span></span>
                </div>
                ${arrow(1, "fa-chevron-right", "next-token")}
            </div>
        `;
    }

    _renderBadges() {
        return html`
            <div class="ape-badges">
                <ape-version-badge
                    .installedVersion="${versionCheck.installedVersion}"
                    .hasUpdate="${versionCheck.hasUpdate}"
                    .latestVersion="${versionCheck.latestVersion}">
                </ape-version-badge>
                <ape-premium-badge
                    .authData="${game.settings.get("action-pack-enhanced", "patreon-auth-data")}"
                    .tableEntitlement="${game.settings.get("action-pack-enhanced", "patreon-gm-entitlement")}">
                </ape-premium-badge>
            </div>
        `;
    }
}
customElements.define('ape-app', ApeApp);
