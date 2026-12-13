// Choosing an item's targets on the canvas after dropping it there, instead of before.

import { html, nothing, render } from "lit";

const localize = (key) => game.i18n.localize(`action-pack-enhanced.targeting.${key}`);

let previewElement = null;
let picker = null; // The one being shown, if any

/**
 * The token under a canvas point, or null. Tokens the user can't see are never returned.
 * Where tokens overlap the smallest wins, so a creature standing on or inside a
 * larger one can still be picked; after that, the one drawn on top.
 * @param {{x: number, y: number}} point
 * @returns {Token|null}
 */
export function getTokenAt(point) {
    const hits = (canvas.tokens?.placeables ?? []).filter(token =>
        token.visible && !token.isPreview && !token.document.isSecret && token.bounds.contains(point.x, point.y));
    hits.sort((a, b) =>
        (a.bounds.width * a.bounds.height) - (b.bounds.width * b.bounds.height)
        || (b.document.elevation ?? 0) - (a.document.elevation ?? 0)
        || (b.document.sort ?? 0) - (a.document.sort ?? 0));
    return hits[0] ?? null;
}

/**
 * The token under the mouse, or null when it isn't over the canvas
 * @param {MouseEvent} event
 * @returns {Token|null}
 */
export function getTokenUnderMouse(event) {
    if (event.target?.id !== "board" || !canvas.ready) return null;
    return getTokenAt(canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY }));
}

/**
 * Outline the token that is about to be targeted
 * @param {Token|null} token
 * @param {object} [options]
 * @param {boolean} [options.showName]   Off when the mouse hovers the token, as Foundry then shows its nameplate
 */
export function previewTarget(token, { showName = true } = {}) {
    if (!token) {
        previewElement?.remove();
        previewElement = null;
        return;
    }
    if (!previewElement) {
        previewElement = document.createElement("div");
        previewElement.id = "ape-target-preview";
        previewElement.append(document.createElement("span"));
        document.body.append(previewElement);
    }
    const { x, y, width, height } = token.bounds;
    const start = canvas.clientCoordinatesFromCanvas({ x, y });
    const end = canvas.clientCoordinatesFromCanvas({ x: x + width, y: y + height });
    Object.assign(previewElement.style, {
        left: `${start.x}px`,
        top: `${start.y}px`,
        width: `${end.x - start.x}px`,
        height: `${end.y - start.y}px`
    });
    // token.name is only shown to users who could already read the nameplate
    const canSeeName = showName && (token.document.isOwner || [
        CONST.TOKEN_DISPLAY_MODES.HOVER, CONST.TOKEN_DISPLAY_MODES.ALWAYS
    ].includes(token.document.displayName));
    previewElement.firstChild.textContent = canSeeName ? token.document.name : "";
}

class TargetPicker {
    /**
     * @param {Item} item
     * @param {object} options
     * @param {number} options.max        How many creatures the item can target, or Infinity
     * @param {boolean} options.canExceed A higher spell slot would allow more than that
     * @param {Token|null} options.token  The first target
     * @param {Function} options.onUse    Called once the targets are chosen
     */
    constructor(item, { max, canExceed, token, onUse }) {
        Object.assign(this, { item, max, canExceed, onUse });
        this.previous = [...game.user.targets].map(t => t.id);
        // Choosing targets first still works: they are kept when the item lands on one of
        // them or on the open canvas, as long as it can have that many
        const keep = (!token || game.user.targets.has(token)) && (canExceed || game.user.targets.size <= max);
        if (!keep) canvas.tokens.setTargets(token ? [token.id] : []);

        this.element = document.createElement("div");
        this.element.id = "ape-target-picker";
        document.body.append(this.element);

        this.abort = new AbortController();
        const listen = (type, handler) => window.addEventListener(type, handler, { capture: true, signal: this.abort.signal });
        listen("pointerdown", (e) => this._onPointerDown(e));
        listen("pointermove", (e) => previewTarget(getTokenUnderMouse(e), { showName: false }));
        listen("keydown", (e) => this._onKeyDown(e));
        this.hooks = [
            ["targetToken", Hooks.on("targetToken", () => this.render())],
            ["canvasTearDown", Hooks.on("canvasTearDown", () => this.close())]
        ];
        this.render();
    }

    // Only left clicks on the canvas are taken over, so it can still be panned and zoomed
    _onPointerDown(event) {
        if (event.button !== 0 || event.target?.id !== "board") return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const token = getTokenUnderMouse(event);
        if (!token) return;

        const targets = game.user.targets;
        if (this.max === 1 && !this.canExceed) {
            canvas.tokens.setTargets([token.id]);
            return this.use();
        }
        if (targets.has(token)) canvas.tokens.setTargets([token.id], { mode: "release" });
        else if (this.canExceed || targets.size < this.max) canvas.tokens.setTargets([token.id], { mode: "acquire" });
        this.render();
    }

    _onKeyDown(event) {
        if (event.target?.closest?.("input, textarea, select, [contenteditable], prose-mirror")) return;
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.key === "Enter") this.use();
        else this.cancel();
    }

    use() {
        this.close();
        this.onUse();
    }

    cancel() {
        this.close();
        canvas.tokens.setTargets(this.previous);
    }

    close() {
        this.abort.abort();
        this.hooks.forEach(([name, id]) => Hooks.off(name, id));
        this.element.remove();
        previewTarget(null);
        if (picker === this) picker = null;
    }

    render() {
        const count = game.user.targets.size;
        const isSingle = this.max === 1 && !this.canExceed;
        const limit = Number.isFinite(this.max) ? ` / ${this.max}` : "";
        render(html`
            <img src="${this.item.img}" alt="">
            <div class="ape-picker-text">
                <b>${this.item.name}</b>
                <span>${localize(isSingle ? "pick-one" : "pick-several")}</span>
                ${this.canExceed && count > this.max ? html`<span class="ape-picker-over">${localize("needs-higher-slot")}</span>` : nothing}
            </div>
            ${isSingle ? nothing : html`<b class="ape-picker-count ${count > this.max ? "is-over" : ""}" title="${localize("targets")}"><i class="fas fa-bullseye"></i> ${count}${limit}</b>`}
            <button type="button" class="ape-button active" title="Enter" @click="${() => this.use()}">${localize(count ? "use" : "use-without")}</button>
            <button type="button" class="ape-button" title="Esc" @click="${() => this.cancel()}">${game.i18n.localize("Cancel")}</button>
        `, this.element);
    }
}

/** Ask for an item's targets. Replaces a picker that is already open. */
export function pickTargets(item, options) {
    picker?.cancel();
    picker = new TargetPicker(item, options);
}
