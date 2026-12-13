// With several tokens selected, marks the one whose actor the tray is showing. Only
// drawn on this client, like the border around selected tokens.

const COLOR = 0xffe27a;

let highlightedActor = null;
const rings = new Map(); // Token -> PIXI.Graphics

function draw(token) {
    let ring = rings.get(token);
    if (!ring || ring.destroyed) {
        ring = new PIXI.Graphics();
        ring.eventMode = "none";
        rings.set(token, token.addChildAt(ring, 0)); // Under the token's bars, nameplate and effects
    }
    const scale = canvas.dimensions.uiScale ?? 1;
    const line = (width, color, alpha) => {
        ring.lineStyle({ width: width * scale, color, alpha, alignment: 1, join: PIXI.LINE_JOIN.MITER });
        ring.drawShape(token.shape);
    };
    ring.clear();
    // Widest first: a soft glow, a dark edge for contrast on any map, then the ring
    // line(20, COLOR, 0.2);
    // line(15, COLOR, 0.25);
    line(11, 0x000000, 0.9);
    line(5, COLOR, 1);
}

/**
 * Mark an actor's selected tokens, and unmark any others.
 * @param {Actor|null} actor
 */
export function highlightActor(actor) {
    highlightedActor = actor;
    const tokens = actor ? canvas.tokens?.controlled.filter(token => token.actor === actor) ?? [] : [];
    for (const [token, ring] of rings) {
        if (tokens.includes(token)) continue;
        if (!ring.destroyed) ring.destroy();
        rings.delete(token);
    }
    for (const token of tokens) if (token.shape) draw(token);
}

export function registerTokenHighlight() {
    // Tokens change shape when resized, and lose the ring when they are redrawn
    Hooks.on("refreshToken", (token, flags) => {
        if (!highlightedActor || token.actor !== highlightedActor || !token.controlled || !token.shape) return;
        if (flags.refreshShape || !rings.has(token) || rings.get(token).destroyed) draw(token);
    });
}
