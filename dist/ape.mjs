// scripts/utils.js
function e(e) {
	return e == null ? "0" : `${e >= 0 ? "+" : ""}${e}`;
}
function t(e) {
	let t = e.system?.activities;
	return t ? new Set(Array.from(t, (e) => e.activation?.type).filter(Boolean)) : /* @__PURE__ */ new Set();
}
function n(e) {
	return e.itemTypes.feat.some((e) => ["weapon-mastery", "weapon-master"].includes(e.identifier) || ["Weapon Mastery", "Weapon Master"].includes(e.name));
}
function r(e) {
	let t = e.flags?.dnd5e?.riders?.activity ?? [];
	return Array.from(e.system?.activities ?? []).filter((e) => e.canUse !== !1 && !t.includes(e.id) && !e.midiProperties?.automationOnly);
}
var i = /* @__PURE__ */ new Set([
	"bonus",
	"reaction",
	"minute",
	"hour",
	"day",
	"longRest",
	"shortRest",
	"encounter",
	"turnStart",
	"turnEnd",
	"legendary",
	"mythic",
	"lair"
]);
function a(e) {
	let t = r(e), n = t.filter((e) => e.type !== "attack");
	return t.length === 2 && n.length === 1 && i.has(n[0].activation?.type);
}
function o(e) {
	return !!(e?.shiftKey || e?.altKey || e?.ctrlKey || e?.metaKey);
}
function s(e) {
	let t = /* @__PURE__ */ new Set(), n = e?.itemTypes?.feat?.filter((e) => e.identifier === "ritual-adept" || e.name?.trim().toLowerCase() === "ritual adept") ?? [];
	for (let r of n) {
		let [n] = (r.getFlag("dnd5e", "advancementOrigin") ?? "").split("."), i = n ? e.items.get(n) : null;
		i?.type === "class" ? t.add(i.identifier) : i?.type === "subclass" && i.system.classIdentifier ? t.add(i.system.classIdentifier) : t.add("*");
	}
	return t;
}
function c(e, t) {
	let n = e.system;
	if (!t?.size || e.type !== "spell" || n.method !== "spell" || !n.properties?.has("ritual") || n.level < 1) return !1;
	let r = n.classIdentifier;
	return t.has("*") || !r || t.has(r);
}
function l(t) {
	let n = t.labels ?? {}, r = [];
	if (n.toHit) {
		let t = Number.isNumeric(n.modifier) ? e(Number(n.modifier)) : n.toHit;
		r.push(game.i18n.format("action-pack-enhanced.ui.to-hit", { bonus: t }));
	}
	let i = Array.from(t.system?.activities ?? []).find((e) => e.save?.dc?.value)?.save;
	if (i) {
		let e = Array.from(i.ability ?? []).map((e) => CONFIG.DND5E.abilities[e]?.label ?? e).join("/");
		r.push(game.i18n.format("action-pack-enhanced.ui.save-dc", {
			dc: i.dc.value,
			ability: e
		}));
	}
	let a = (Array.from(t.system?.activities ?? []).map((e) => e.labels?.damages).find((e) => e?.length) ?? n.damages ?? []).slice(0, 2).map((e) => e.label).filter(Boolean).join(" + ");
	return a && r.push(a), n.range && r.push(n.range), r.join(", ");
}
function u(e) {
	if (e.type === "character") return [e.itemTypes.race[0]?.name, e.itemTypes.class.map((e) => `${e.name} ${e.system.levels}`).join(" / ")].filter(Boolean).join(" ");
	let { type: t, cr: n } = e.system.details ?? {}, r = CONFIG.DND5E.actorSizes[e.system.traits?.size]?.label, i = t?.value === "custom" ? t.custom : CONFIG.DND5E.creatureTypes[t?.value]?.label, a = n == null ? "" : `CR ${dnd5e.utils.formatCR(n, { narrow: !1 })}`;
	return [[r, i].filter(Boolean).join(" "), a].filter(Boolean).join(", ");
}
function d(e) {
	let t = e.system.attributes?.movement ?? {}, n = t.units ?? "ft", r = Object.entries(CONFIG.DND5E.movementTypes).map(([e, n]) => ({
		key: e,
		label: n.label ?? n,
		value: Number(t[e]) || 0
	})), i = r.find((e) => e.key === "walk"), a = i?.value ? i : r.reduce((e, t) => t.value > e.value ? t : e, {
		value: 0,
		label: i?.label ?? ""
	});
	return {
		value: a.value,
		title: `${a.label} ${a.value} ${n}`.trim()
	};
}
function f(e) {
	return {
		school: e.type === "spell" ? ee(e) : "",
		castingTime: p(e),
		range: m(e),
		duration: h(e),
		materials: e.type === "spell" ? g(e) : ""
	};
}
function p(e) {
	let t = e.system?.activation?.type || "", n = e.system?.activation?.value || "";
	return n === "" && t !== "" ? game.i18n.localize(`action-pack-enhanced.action-type.${t}`) : n && t ? `${n} ${t.charAt(0).toUpperCase() + t.slice(1)}` : "";
}
function m(e) {
	let t = e.system?.range?.long || null, n = e.system?.range?.units, r;
	return r = n !== "touch" && n !== "self" ? e.system?.range?.value || e.system?.range?.reach || 5 : null, r && t && n ? `${r} ${n} / ${t} ${n}` : r && n ? `${r} ${n}` : n ? game.i18n.localize(`action-pack-enhanced.range.${n}`) : "";
}
function h(e) {
	let t = e.system?.duration?.value, n = e.system?.duration?.units;
	return t && n ? `${t} ${t > 1 ? n + "s" : n}` : n ? game.i18n.localize(`action-pack-enhanced.duration.${n}`) : "";
}
function g(e) {
	return e.system?.materials?.value || "";
}
function ee(e) {
	if (e.labels?.school) return e.labels.school;
	let t = e.system?.school;
	if (t) {
		let e = CONFIG.DND5E.spellSchools[t];
		return e ? e.label || e : t;
	}
	return "";
}
function te(e) {
	let t = {}, n = e.itemTypes.race, r = e.itemTypes.class, i = e.itemTypes.subclass, a = e.system.details.level;
	if (r.length === i.length) {
		let e = {
			race: `<span>${n[0]?.name} - ${a}</span>` || "Unknown",
			classes: []
		};
		for (let t = 0; t < r.length; t++) e.classes[t] = {
			name: r[t].name,
			level: r[t].system.levels,
			subclass: { name: i[t].name }
		};
		t = e;
	} else {
		let e = {
			race: `<span>${n[0]?.name} - ${a}</span>` || "Unknown",
			classes: []
		};
		for (let t = 0; t < r.length; t++) {
			e.classes[t] = {
				name: r[t].name,
				level: r[t].system.levels,
				subclass: { name: "" }
			};
			for (let n = 0; n < i.length; n++) i[n].system.class === r[t].name && (e.classes[t].subclass.name = i[n].name);
		}
		t = e;
	}
	r.length === i.length ? r.forEach((e, n) => {
		t.classes[n].icon = e.img, t.classes[n].subclass.icon = e.subclass.img;
	}) : r.forEach((e, n) => {
		t.classes[n].icon = e.img, t.classes[n].subclass.name !== "" && i.forEach((r) => {
			r.system.class === e.name && (t.classes[n].subclass.icon = r.img);
		});
	});
	let o = `${t.race}`, s = [];
	for (let e = 0; e < t.classes.length; e++) {
		let n = "", r = "";
		t.classes[e].subclass.name === "" ? (n = t.classes[e].icon, r = `${t.classes[e].name} (${t.classes[e].level})`) : (n = t.classes[e].subclass.icon, r = `${t.classes[e].subclass.name} ${t.classes[e].name} (${t.classes[e].level})`), s.push(`<img class="ape-actor-class-icon" src="${n}" title="${r}">`);
	}
	return o + `<span class="ape-actor-class-icons">${s.join("")}</span>`;
}
var _ = (e) => {
	let t = e.system, n = t.consume;
	if (n && n.target) return ne(e.actor, n);
	let r = t.uses;
	if (r && (r.max > 0 || r.value > 0)) return re(t);
	let i = e.type;
	return i === "feat" ? ie(t) : i === "consumable" ? { available: t.quantity } : i === "weapon" ? ae(t) : null;
};
function ne(e, t) {
	let n = null, r = null;
	if (t.type === "attribute") {
		let r = getProperty(e.system, t.target);
		n = typeof r == "number" ? r : 0;
	} else if (t.type === "ammo" || t.type === "material") {
		let r = e.items.get(t.target);
		n = r ? r.system.quantity : 0;
	} else if (t.type === "charges") {
		let i = e.items.get(t.target);
		i ? {available: n, maximum: r} = re(i.system) : n = 0;
	}
	return n === null ? null : (t.amount > 1 && (n = Math.floor(n / t.amount), r !== null && (r = Math.floor(r / t.amount))), {
		available: n,
		maximum: r
	});
}
function re(e) {
	let t = e.uses.value, n = e.uses.max, r = e.quantity;
	return r && (t += (r - 1) * n, n *= r), {
		available: t,
		maximum: n
	};
}
function ie(e) {
	return null;
}
function ae(e) {
	return e.properties.thr && !e.properties.ret ? {
		available: e.quantity,
		maximum: null
	} : null;
}
// scripts/data-builder.js
var oe = class {
	constructor() {}
	build(e, t) {
		return this.settingShowNoUses = game.settings.get("action-pack-enhanced", "show-no-uses"), this.settingShowUnpreparedCantrips = game.settings.get("action-pack-enhanced", "show-unprepared-cantrips"), this.settingShowUnpreparedSpells = game.settings.get("action-pack-enhanced", "show-unprepared-spells"), this.settingSortAlphabetically = game.settings.get("action-pack-enhanced", "sort-alphabetic"), this.settingShowWeaponMastery = game.settings.get("action-pack-enhanced", "show-weapon-mastery"), e.map((e) => this.prepareActor(e, t));
	}
	prepareActor(e, t) {
		let n = e.system, r = s(e), i = e.getFlag("action-pack-enhanced", "weaponSets") || [], a = [];
		for (let e = 0; e < 3; e++) {
			let t = i[e] || {
				main: null,
				off: null,
				active: !1
			}, n = {
				index: e,
				main: null,
				off: null,
				active: t.active
			};
			if (t.main) {
				let e = fromUuidSync(t.main);
				e && (n.main = {
					uuid: t.main,
					img: e.img,
					rarity: e.system.rarity,
					name: e.name
				});
			}
			if (t.off) {
				let e = fromUuidSync(t.off);
				e && (n.off = {
					uuid: t.off,
					img: e.img,
					rarity: e.system.rarity,
					name: e.name
				});
			}
			a.push(n);
		}
		let o = {
			equipped: {
				items: [],
				title: "action-pack-enhanced.category.weapon",
				weaponSets: a,
				groups: {
					unequipped: {
						items: [],
						title: "action-pack-enhanced.flag.unequipped-title"
					},
					shield: {
						items: [],
						title: "action-pack-enhanced.flag.shield-title"
					}
				}
			},
			inventory: {
				title: "action-pack-enhanced.category.inventory",
				groups: {
					equipment: {
						items: [],
						title: "action-pack-enhanced.category.equipment"
					},
					consumable: {
						items: [],
						title: "action-pack-enhanced.category.consumable"
					},
					other: {
						items: [],
						title: "action-pack-enhanced.category.other"
					}
				}
			},
			feature: {
				items: [],
				title: "action-pack-enhanced.category.feature",
				groups: this.systemFeatureGroups()
			},
			legendary: {
				items: [],
				title: "action-pack-enhanced.category.legendary"
			},
			lair: {
				items: [],
				title: "action-pack-enhanced.category.lair"
			},
			spell: {
				title: "action-pack-enhanced.category.spell",
				groups: this._spellGroups()
			},
			passive: {
				items: [],
				title: "action-pack-enhanced.category.passive"
			}
		}, c = [
			"consumable",
			"container",
			"equipment",
			"feat",
			"loot",
			"spell",
			"tool",
			"weapon"
		];
		for (let [t, n] of Object.entries(e.itemTypes)) if (c.includes(t)) for (let i of n) this._processItem(i, t, o, e, r);
		let l = Object.values(e.spellcastingClasses ?? {}).reduce((e, t) => {
			let n = t.spellcasting, r = n?.preparation;
			if (r?.max) {
				let i = t.system.spellcasting?.progression === n.progression ? t.name : t.subclass?.name ?? t.name;
				e.push({
					identifier: t.identifier,
					name: i,
					value: r.value ?? 0,
					max: r.max
				});
			}
			return e;
		}, []);
		l.length > 0 && (o.spell.prepared = l);
		let u = game.combat?.combatants.find((t) => t.actor === e), d = u && (u.initiative ?? null) === null, f = game.modules.get("dnd5e-spellpoints"), p = f && f?.active ? getSpellPointsItem(e) : null, m = (e) => p ? this.addSpellPointUses(e, p, n) : this.addSpellLevelUses(e, n), h = m(this.sortItems(this.removeEmptySections(o))), g = this._prepareAllSpells(e);
		return g && (g.prepared = o.spell.prepared, m(this.sortItems({ spell: g }))), {
			actor: e,
			name: e.name,
			sections: h,
			carried: this.sortItems(this._prepareCarried(e)),
			allSpells: g,
			needsInitiative: d,
			skills: CONFIG.DND5E.skills
		};
	}
	_prepareCarried(e) {
		return Object.fromEntries(Object.entries({
			weapon: ["weapon"],
			equipment: ["equipment"],
			consumable: ["consumable"],
			other: [
				"tool",
				"container",
				"loot"
			]
		}).map(([t, n]) => [t, {
			title: `action-pack-enhanced.category.${t}`,
			items: n.flatMap((t) => e.itemTypes[t] ?? []).map((e) => ({
				item: e,
				uses: _(e)
			}))
		}]));
	}
	_spellGroups() {
		return {
			innate: {
				items: [],
				title: "action-pack-enhanced.category.innate"
			},
			atwill: {
				items: [],
				title: "action-pack-enhanced.category.atwill"
			},
			pact: {
				items: [],
				title: "action-pack-enhanced.category.pact"
			},
			...[...Array(10).keys()].reduce((e, t) => (e[`spell${t}`] = {
				items: [],
				title: `action-pack-enhanced.category.spell${t}`,
				cost: 0
			}, e), {})
		};
	}
	_prepareAllSpells(e) {
		let t = e.itemTypes.spell ?? [];
		if (!t.length || !e.system.spells) return null;
		let n = this._spellGroups();
		for (let e of t) {
			let { method: t, level: r } = e.system;
			n[[
				"innate",
				"atwill",
				"pact"
			].includes(t) ? t : `spell${r}`]?.items.push({
				item: e,
				uses: _(e)
			});
		}
		return {
			title: "action-pack-enhanced.category.spell",
			groups: n
		};
	}
	_processItem(e, t, n, r, i) {
		let a = e.system, o = _(e), s = this.settingShowNoUses || !o || o.available, c = a?.activities?.size > 0, l = e.getFlag("action-pack-enhanced", "hidden");
		if (e.type === "equipment" && (a.identified && a.identifier === "shield" || e.name.includes("Shield")) && (a.equipped ? n.equipped.groups.shield.items.push({
			item: e,
			uses: o
		}) : n.equipped.groups.unequipped.items.push({
			item: e,
			uses: o
		})), s && c && !l) switch (t) {
			case "feat":
				this._prepareFeat(e, a, o, n);
				break;
			case "spell":
				this._prepareSpell(e, a, o, n, i);
				break;
			case "weapon":
				this._prepareWeapon(e, a, o, n);
				break;
			case "equipment":
				this._prepareEquipment(e, a, o, n);
				break;
			case "consumable":
				this._prepareConsumable(e, a, o, n);
				break;
			case "facility": break;
			default: this._prepareOther(e, a, o, n);
		}
		else r.type === "npc" && n.passive.items.push({
			item: e,
			uses: o
		});
	}
	_prepareFeat(e, n, r, i) {
		let a = t(e);
		if (a.has("legendary")) {
			i.legendary.items.push({
				item: e,
				uses: r
			});
			return;
		}
		if (a.has("lair")) {
			i.lair.items.push({
				item: e,
				uses: r
			});
			return;
		}
		let o = n.type?.value, s = n.type?.subtype;
		s && i.feature.groups[s] ? i.feature.groups[s].items.push({
			item: e,
			uses: r
		}) : o && i.feature.groups[o] ? i.feature.groups[o].items.push({
			item: e,
			uses: r
		}) : i.feature.groups.general.items.push({
			item: e,
			uses: r
		});
	}
	_prepareSpell(e, t, n, r, i) {
		switch (t?.method) {
			case "spell":
				let a = t?.prepared === 1, o = t?.prepared === 2, s = c(e, i), l = t.level == 0 && this.settingShowUnpreparedCantrips, u = t.level > 0 && this.settingShowUnpreparedSpells;
				(o || a || s || l || u) && r.spell.groups[`spell${t.level}`].items.push({
					item: e,
					uses: n
				});
				break;
			case "atwill":
				r.spell.groups.atwill.items.push({
					item: e,
					uses: n
				});
				break;
			case "innate":
				r.spell.groups.innate.items.push({
					item: e,
					uses: n
				});
				break;
			case "pact": r.spell.groups.pact.items.push({
				item: e,
				uses: n
			});
		}
	}
	_prepareWeapon(e, t, n, r) {
		let i = e.name === "Unarmed Strike";
		t.equipped || i ? r.equipped.items.push({
			item: e,
			uses: n
		}) : r.equipped.groups.unequipped.items.push({
			item: e,
			uses: n
		});
	}
	_prepareEquipment(e, t, n, r) {
		r.inventory.groups.equipment.items.push({
			item: e,
			uses: n
		});
	}
	_prepareConsumable(e, t, n, r) {
		t.consumableType !== "ammo" && r.inventory.groups.consumable.items.push({
			item: e,
			uses: n
		});
	}
	_prepareOther(e, t, n, r) {
		r.inventory.groups.other.items.push({
			item: e,
			uses: n
		});
	}
	systemFeatureGroups() {
		return Object.entries(CONFIG.DND5E.featureTypes).reduce((e, t) => {
			if (e[t[0]] = {
				items: [],
				title: t[1].label
			}, t[1].subtypes) for (let n in t[1].subtypes) e[n] = {
				items: [],
				title: t[1].subtypes[n]
			};
			return e;
		}, { general: {
			items: [],
			title: "General Features"
		} });
	}
	removeEmptySections(e) {
		let t = (e) => {
			if (!e || typeof e != "object") return !1;
			let n = Object.keys(e);
			return n.includes("groups") && Object.values(e.groups).some((e) => t(e)) ? !0 : n.includes("items") ? !!e.items.length : Object.values(e).some((e) => t(e));
		};
		return Object.entries(e).reduce((e, [n, r]) => (t(r) && (e[n] = r), e), {});
	}
	addSpellPointUses(e, t, n) {
		let r = {
			0: 0,
			1: 2,
			2: 3,
			3: 5,
			4: 6,
			5: 7,
			6: 9,
			7: 10,
			8: 11,
			9: 13
		}, i = {
			available: t.system?.uses?.value || 0,
			maximum: t.system?.uses?.max || 0
		};
		if (e.spell) {
			e.spell.uses = i;
			for (let t = 1; t <= 9; t++) {
				let n = e.spell?.groups[`spell${t}`];
				n && (n.cost = r[t]);
			}
		}
		return n.spells?.pact?.max && e.spell?.groups?.pact && (e.spell.groups.pact.uses = {
			available: n.spells.pact.value,
			maximum: n.spells.pact.max
		}), e;
	}
	addSpellLevelUses(e, t) {
		for (let n = 1; n <= 9; n++) {
			let r = e.spell?.groups[`spell${n}`];
			if (r) {
				let e = t.spells[`spell${n}`];
				r.uses = {
					available: e.value,
					maximum: e.max
				};
			}
		}
		return t.spells?.pact?.max && e.spell?.groups?.pact && (e.spell.groups.pact.uses = {
			available: t.spells.pact.value,
			maximum: t.spells.pact.max
		}), e;
	}
	sortItems(e) {
		return Object.entries(e).forEach(([e, t]) => {
			e === "items" ? t.sort((e, t) => this.settingSortAlphabetically ? e.item.name.localeCompare(t.item.name) : e.item.sort - t.item.sort) : t && typeof t == "object" && this.sortItems(t);
		}), e;
	}
}, v = globalThis, y = v.ShadowRoot && (v.ShadyCSS === void 0 || v.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, se = Symbol(), ce = /* @__PURE__ */ new WeakMap(), le = class {
	constructor(e, t, n) {
		if (this._$cssResult$ = !0, n !== se) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, t = this.t;
		if (y && e === void 0) {
			let n = t !== void 0 && t.length === 1;
			n && (e = ce.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && ce.set(t, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, ue = (e) => new le(typeof e == "string" ? e : e + "", void 0, se), de = (e, t) => {
	if (y) e.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let n of t) {
		let t = document.createElement("style"), r = v.litNonce;
		r !== void 0 && t.setAttribute("nonce", r), t.textContent = n.cssText, e.appendChild(t);
	}
}, fe = y ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return ue(t);
})(e) : e, { is: pe, defineProperty: me, getOwnPropertyDescriptor: he, getOwnPropertyNames: ge, getOwnPropertySymbols: _e, getPrototypeOf: ve } = Object, ye = globalThis, be = ye.trustedTypes, xe = be ? be.emptyScript : "", Se = ye.reactiveElementPolyfillSupport, b = (e, t) => e, Ce = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? xe : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, we = (e, t) => !pe(e, t), Te = {
	attribute: !0,
	type: String,
	converter: Ce,
	reflect: !1,
	useDefault: !1,
	hasChanged: we
};
Symbol.metadata ??= Symbol("metadata"), ye.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var x = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = Te) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && me(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = he(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? Te;
	}
	static _$Ei() {
		if (this.hasOwnProperty(b("elementProperties"))) return;
		let e = ve(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(b("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(b("properties"))) {
			let e = this.properties, t = [...ge(e), ..._e(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(fe(e));
		} else e !== void 0 && t.push(fe(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return de(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? Ce : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? Ce : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? we)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
x.elementStyles = [], x.shadowRootOptions = { mode: "open" }, x[b("elementProperties")] = /* @__PURE__ */ new Map(), x[b("finalized")] = /* @__PURE__ */ new Map(), Se?.({ ReactiveElement: x }), (ye.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var Ee = globalThis, De = (e) => e, Oe = Ee.trustedTypes, ke = Oe ? Oe.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, Ae = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, je = "?" + S, Me = `<${je}>`, C = document, w = () => C.createComment(""), T = (e) => e === null || typeof e != "object" && typeof e != "function", Ne = Array.isArray, Pe = (e) => Ne(e) || typeof e?.[Symbol.iterator] == "function", Fe = "[ 	\n\f\r]", E = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Ie = /-->/g, Le = />/g, D = RegExp(`>|${Fe}(?:([^\\s"'>=/]+)(${Fe}*=${Fe}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), Re = /'/g, ze = /"/g, Be = /^(?:script|style|textarea|title)$/i, Ve = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), O = Ve(1), He = Ve(2), k = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), Ue = /* @__PURE__ */ new WeakMap(), j = C.createTreeWalker(C, 129);
function We(e, t) {
	if (!Ne(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ke === void 0 ? t : ke.createHTML(t);
}
var Ge = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = E;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === E ? c[1] === "!--" ? o = Ie : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = D) : (Be.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = D) : o = Le : o === D ? c[0] === ">" ? (o = i ?? E, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? D : c[3] === "\"" ? ze : Re) : o === ze || o === Re ? o = D : o === Ie || o === Le ? o = E : (o = D, i = void 0);
		let d = o === D && e[t + 1].startsWith("/>") ? " " : "";
		a += o === E ? n + Me : l >= 0 ? (r.push(s), n.slice(0, l) + Ae + n.slice(l) + S + d) : n + S + (l === -2 ? t : d);
	}
	return [We(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Ke = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Ge(t, n);
		if (this.el = e.createElement(l, r), j.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = j.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(Ae)) {
					let t = u[o++], n = i.getAttribute(e).split(S), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ye : r[1] === "?" ? Xe : r[1] === "@" ? Ze : N
					}), i.removeAttribute(e);
				} else e.startsWith(S) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Be.test(i.tagName)) {
					let e = i.textContent.split(S), t = e.length - 1;
					if (t > 0) {
						i.textContent = Oe ? Oe.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], w()), j.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], w());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === je) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(S, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += S.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = C.createElement("template");
		return n.innerHTML = e, n;
	}
};
function M(e, t, n = e, r) {
	if (t === k) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = T(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = M(e, i._$AS(e, t.values), i, r)), t;
}
var qe = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? C).importNode(t, !0);
		j.currentNode = r;
		let i = j.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Je(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Qe(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = j.nextNode(), a++);
		}
		return j.currentNode = C, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Je = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = M(this, e, t), T(e) ? e === A || e == null || e === "" ? (this._$AH !== A && this._$AR(), this._$AH = A) : e !== this._$AH && e !== k && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? Pe(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== A && T(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Ke.createElement(We(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new qe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = Ue.get(e.strings);
		return t === void 0 && Ue.set(e.strings, t = new Ke(e)), t;
	}
	k(t) {
		Ne(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(w()), this.O(w()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = De(e).nextSibling;
			De(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, N = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = A, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = A;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = M(this, e, t, 0), a = !T(e) || e !== this._$AH && e !== k, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = M(this, r[n + o], t, o), s === k && (s = this._$AH[o]), a ||= !T(s) || s !== this._$AH[o], s === A ? e = A : e !== A && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ye = class extends N {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === A ? void 0 : e;
	}
}, Xe = class extends N {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== A);
	}
}, Ze = class extends N {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = M(this, e, t, 0) ?? A) === k) return;
		let n = this._$AH, r = e === A && n !== A || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== A && (n === A || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Qe = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		M(this, e);
	}
}, $e = {
	M: Ae,
	P: S,
	A: je,
	C: 1,
	L: Ge,
	R: qe,
	D: Pe,
	V: M,
	I: Je,
	H: N,
	N: Xe,
	U: Ze,
	B: Ye,
	F: Qe
};
(0, Ee.litHtmlPolyfillSupport)?.(Ke, Je), (Ee.litHtmlVersions ??= []).push("3.3.2");
var et = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Je(t.insertBefore(w(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, tt = globalThis, P = class extends x {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = et(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return k;
	}
};
P._$litElement$ = !0, P.finalized = !0, tt.litElementHydrateSupport?.({ LitElement: P }), (0, tt.litElementPolyfillSupport)?.({ LitElement: P }), (tt.litElementVersions ??= []).push("4.2.2");
// node_modules/lit-html/directive.js
var nt = {
	ATTRIBUTE: 1,
	CHILD: 2,
	PROPERTY: 3,
	BOOLEAN_ATTRIBUTE: 4,
	EVENT: 5,
	ELEMENT: 6
}, rt = (e) => (...t) => ({
	_$litDirective$: e,
	values: t
}), it = class {
	constructor(e) {}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AT(e, t, n) {
		this._$Ct = e, this._$AM = t, this._$Ci = n;
	}
	_$AS(e, t) {
		return this.update(e, t);
	}
	update(e, t) {
		return this.render(...t);
	}
}, { I: at } = $e, ot = (e) => e, st = () => document.createComment(""), F = (e, t, n) => {
	let r = e._$AA.parentNode, i = t === void 0 ? e._$AB : t._$AA;
	if (n === void 0) n = new at(r.insertBefore(st(), i), r.insertBefore(st(), i), e, e.options);
	else {
		let t = n._$AB.nextSibling, a = n._$AM, o = a !== e;
		if (o) {
			let t;
			n._$AQ?.(e), n._$AM = e, n._$AP !== void 0 && (t = e._$AU) !== a._$AU && n._$AP(t);
		}
		if (t !== i || o) {
			let e = n._$AA;
			for (; e !== t;) {
				let t = ot(e).nextSibling;
				ot(r).insertBefore(e, i), e = t;
			}
		}
	}
	return n;
}, I = (e, t, n = e) => (e._$AI(t, n), e), ct = {}, lt = (e, t = ct) => e._$AH = t, ut = (e) => e._$AH, dt = (e) => {
	e._$AR(), e._$AA.remove();
}, ft = (e, t, n) => {
	let r = /* @__PURE__ */ new Map();
	for (let i = t; i <= n; i++) r.set(e[i], i);
	return r;
}, pt = rt(class extends it {
	constructor(e) {
		if (super(e), e.type !== nt.CHILD) throw Error("repeat() can only be used in text expressions");
	}
	dt(e, t, n) {
		let r;
		n === void 0 ? n = t : t !== void 0 && (r = t);
		let i = [], a = [], o = 0;
		for (let t of e) i[o] = r ? r(t, o) : o, a[o] = n(t, o), o++;
		return {
			values: a,
			keys: i
		};
	}
	render(e, t, n) {
		return this.dt(e, t, n).values;
	}
	update(e, [t, n, r]) {
		let i = ut(e), { values: a, keys: o } = this.dt(t, n, r);
		if (!Array.isArray(i)) return this.ut = o, a;
		let s = this.ut ??= [], c = [], l, u, d = 0, f = i.length - 1, p = 0, m = a.length - 1;
		for (; d <= f && p <= m;) if (i[d] === null) d++;
		else if (i[f] === null) f--;
		else if (s[d] === o[p]) c[p] = I(i[d], a[p]), d++, p++;
		else if (s[f] === o[m]) c[m] = I(i[f], a[m]), f--, m--;
		else if (s[d] === o[m]) c[m] = I(i[d], a[m]), F(e, c[m + 1], i[d]), d++, m--;
		else if (s[f] === o[p]) c[p] = I(i[f], a[p]), F(e, i[d], i[f]), f--, p++;
		else if (l === void 0 && (l = ft(o, p, m), u = ft(s, d, f)), l.has(s[d])) {
			if (l.has(s[f])) {
				let t = u.get(o[p]), n = t === void 0 ? null : i[t];
				if (n === null) {
					let t = F(e, i[d]);
					I(t, a[p]), c[p] = t;
				} else c[p] = I(n, a[p]), F(e, i[d], n), i[t] = null;
				p++;
			} else dt(i[f]), f--;
		} else dt(i[d]), d++;
		for (; p <= m;) {
			let t = F(e, c[m + 1]);
			I(t, a[p]), c[p++] = t;
		}
		for (; d <= f;) {
			let e = i[d++];
			e !== null && dt(e);
		}
		return this.ut = o, lt(e, c), k;
	}
}), mt = class extends it {
	constructor(e) {
		if (super(e), this.it = A, e.type !== nt.CHILD) throw Error(this.constructor.directiveName + "() can only be used in child bindings");
	}
	render(e) {
		if (e === A || e == null) return this._t = void 0, this.it = e;
		if (e === k) return e;
		if (typeof e != "string") throw Error(this.constructor.directiveName + "() called with a non-string value");
		if (e === this.it) return this._t;
		this.it = e;
		let t = [e];
		return t.raw = t, this._t = {
			_$litType$: this.constructor.resultType,
			strings: t,
			values: []
		};
	}
};
mt.directiveName = "unsafeHTML", mt.resultType = 1;
var ht = rt(mt), L = (e) => game.i18n.localize(`action-pack-enhanced.${e}`), gt = 80, _t = {
	action: "DND5E.Action",
	bonus: "DND5E.BonusAction",
	reaction: "DND5E.Reaction"
}, vt = [
	"weapon",
	"equipment",
	"consumable",
	"tool",
	"loot",
	"container"
], yt = /* @__PURE__ */ new Map(), bt = class extends P {
	static properties = {
		actor: { type: Object },
		category: { type: String },
		api: { type: Object },
		_entries: { state: !0 },
		_failed: { state: !0 },
		_search: { state: !0 },
		_filters: { state: !0 },
		_sort: { state: !0 },
		_limit: { state: !0 },
		_picked: { state: !0 },
		_open: { state: !0 },
		_details: { state: !0 },
		_adding: { state: !0 },
		_added: { state: !0 },
		_enchant: { state: !0 }
	};
	constructor() {
		super(), this._search = "", this._filters = {}, this._picked = {}, this._added = {}, this._limit = gt;
	}
	createRenderRoot() {
		return this;
	}
	connectedCallback() {
		super.connectedCallback(), this._hooks = [
			"createItem",
			"updateItem",
			"deleteItem",
			"createActiveEffect",
			"deleteActiveEffect"
		].map((e) => [e, Hooks.on(e, (e) => {
			(e.actor === this.actor || e.parent?.actor === this.actor) && this.requestUpdate();
		})]), this._load();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._hooks.forEach(([e, t]) => Hooks.off(e, t));
	}
	get _isSpells() {
		return this.category === "spell";
	}
	get _memoryKey() {
		return `${this.actor.uuid}.${this.category}`;
	}
	async _load() {
		try {
			let e = await Mt(this.category);
			this._groups = this._isSpells ? this._spellGroups(e) : this._itemGroups(e);
			let { filters: t, sort: n } = yt.get(this._memoryKey) ?? {};
			this._filters = t ?? this._defaultFilters(e), this._sort = n ?? (this._isSpells ? "level" : "name"), this._entries = e, await this.updateComplete, this.querySelector(".ape-browser-search")?.focus();
		} catch (e) {
			console.error("action-pack-enhanced | Could not load the compendiums", e), this._failed = !0;
		}
	}
	_spellGroups(e) {
		let t = this._spellLists(), n = [...new Set(e.map((e) => e.level))].sort((e, t) => e - t), r = Math.max(0, ...Object.entries(this.actor.system.spells ?? {}).filter(([, e]) => e.max > 0).map(([e, t]) => t.level ?? (parseInt(e.replace("spell", "")) || 0)));
		return [
			{
				id: "list",
				label: L("browser.class"),
				options: t,
				test: (e, n) => {
					let r = t.find((e) => e.value === n);
					return !!r && (r.uuids.has(e.uuid) || r.identifiers.has(e.identifier));
				}
			},
			{
				id: "level",
				label: game.i18n.localize("DND5E.Level"),
				compact: !0,
				options: n.map((e) => ({
					value: e,
					label: e === 0 ? L("browser.cantrip") : String(e)
				})),
				test: (e, t) => e.level === t
			},
			{
				id: "options",
				label: L("browser.only"),
				all: !0,
				options: [
					...r ? [{
						value: "castable",
						label: L("browser.castable"),
						title: L("browser.castable-title")
					}] : [],
					{
						value: "new",
						label: L("browser.not-known")
					},
					{
						value: "ritual",
						label: L("flag.ritual-title")
					},
					{
						value: "concentration",
						label: L("flag.concentration-title")
					}
				],
				test: (e, t) => t === "castable" ? e.level <= r : t === "new" ? !this._owned(e) : e.properties.has(t)
			},
			{
				id: "casting",
				label: L("browser.casting-time"),
				options: [...Object.entries(_t).map(([e, t]) => ({
					value: e,
					label: game.i18n.localize(t)
				})), {
					value: "longer",
					label: L("browser.longer")
				}],
				test: (e, t) => e.casting === t
			},
			{
				id: "school",
				label: game.i18n.localize("DND5E.School"),
				options: Object.entries(CONFIG.DND5E.spellSchools).map(([e, t]) => ({
					value: e,
					label: t.label
				})),
				test: (e, t) => e.school === t
			},
			...this._sourceGroups(e)
		];
	}
	_itemGroups(e) {
		let t = new Set(e.map((e) => e.type));
		return [
			{
				id: "type",
				label: L("browser.type"),
				options: vt.filter((e) => t.has(e)).map((e) => ({
					value: e,
					label: game.i18n.localize(`TYPES.Item.${e}`)
				})),
				test: (e, t) => e.type === t
			},
			{
				id: "subtype",
				options: [],
				test: (e, t) => e.subtype === t
			},
			{
				id: "options",
				label: L("browser.only"),
				all: !0,
				options: [
					{
						value: "magical",
						label: L("browser.magical")
					},
					{
						value: "no-attunement",
						label: L("browser.no-attunement")
					},
					{
						value: "enchantment",
						label: L("browser.enchantments"),
						title: L("browser.enchantments-title")
					}
				],
				test: (e, t) => t === "magical" ? e.properties.has("mgc") || !!e.rarity : t === "enchantment" ? !!e.enchantment : !e.attunement
			},
			{
				id: "rarity",
				label: game.i18n.localize("DND5E.Rarity"),
				options: Object.entries(CONFIG.DND5E.itemRarity).map(([e, t]) => ({
					value: e,
					label: t.capitalize()
				})),
				test: (e, t) => e.rarity === t
			},
			...this._sourceGroups(e)
		];
	}
	_sourceGroups(e) {
		let t = [...new Set(e.map((e) => e.rules).filter(Boolean))].sort().reverse(), n = [...new Set(e.map((e) => e.source).filter(Boolean))].sort((e, t) => e.localeCompare(t, game.i18n.lang));
		return [{
			id: "rules",
			label: L("browser.rules"),
			options: t.map((e) => ({
				value: e,
				label: e
			})),
			test: (e, t) => !e.rules || e.rules === t
		}, {
			id: "source",
			label: L("browser.source"),
			options: n.map((e) => ({
				value: e,
				label: e,
				title: CONFIG.DND5E.sourceBooks[e]
			})),
			test: (e, t) => e.source === t
		}];
	}
	_spellLists() {
		let e = dnd5e.registry.spellLists, t = new Set([...this.actor.items].map((e) => `${e.type}:${this._identifier(e)}`));
		return e.options.filter(({ value: e }) => e.startsWith("class:") || t.has(e)).map(({ value: n, label: r }) => {
			let { identifiers: i, uuids: a } = e.forType(...n.split(":"));
			return {
				value: n,
				label: r,
				identifiers: i,
				uuids: a,
				isOwn: t.has(n)
			};
		}).filter((e) => e.identifiers.size || e.uuids.size);
	}
	_defaultFilters(e) {
		let t = {};
		this._isSpells && (t.list = new Set(this._spellLists().filter((e) => e.isOwn).map((e) => e.value)));
		let n = game.settings.get("dnd5e", "rulesVersion") === "legacy" ? "2014" : "2024";
		return e.some((e) => e.rules === n) && (t.rules = /* @__PURE__ */ new Set([n])), t;
	}
	_visibleGroups() {
		let e = [...this._filters.type ?? []];
		return this._groups.map((t) => {
			if (t.id !== "subtype" || e.length !== 1) return t;
			let [n] = e, r = [...new Set(this._entries.filter((e) => e.type === n).map((e) => e.subtype))].map((e) => ({
				value: e,
				label: Tt(n, e)
			})).filter((e) => e.label).sort((e, t) => e.label.localeCompare(t.label, game.i18n.lang));
			return {
				...t,
				label: game.i18n.localize(`TYPES.Item.${n}`),
				options: r
			};
		}).filter((e) => e.options.length > 1);
	}
	_matches() {
		let e = this._groups.map((e) => ({
			...e,
			values: [...this._filters[e.id] ?? []]
		})).filter((e) => e.values.length), t = Et(this._search).split(/\s+/).filter(Boolean), n = this._entries.filter((n) => t.every((e) => n.search.includes(e)) && e.every(({ values: e, all: t, test: r }) => e[t ? "every" : "some"]((e) => r(n, e)))), r = this._mergeVersions(n), i = ["", ...Object.keys(CONFIG.DND5E.itemRarity)], a = {
			level: (e) => e.level,
			price: (e) => e.price,
			rarity: (e) => i.indexOf(e.rarity)
		}[this._sort];
		return a ? r.sort((e, t) => a(e) - a(t)) : r;
	}
	_mergeVersions(e) {
		let t = game.settings.get("action-pack-enhanced", "browser-sources"), n = ({ source: e, isWorld: n }) => {
			let r = t.indexOf(e);
			return r >= 0 ? r - t.length : e.startsWith("SRD") ? 2 : Number(n);
		}, r = /* @__PURE__ */ new Map();
		for (let t of e) r.has(t.key) ? r.get(t.key).push(t) : r.set(t.key, [t]);
		return [...r.values()].map((e) => (e.sort((e, t) => n(e) - n(t)), {
			...e.find((e) => e.uuid === this._picked[e.key]) ?? e[0],
			versions: e
		}));
	}
	_change(e) {
		Object.assign(this, e, {
			_limit: gt,
			_open: null
		}), yt.set(this._memoryKey, {
			filters: this._filters,
			sort: this._sort
		}), this.querySelector(".ape-browser-list")?.scrollTo({ top: 0 });
	}
	_toggle(e, t) {
		let n = new Set(this._filters[e]);
		n.delete(t) || n.add(t);
		let r = {
			...this._filters,
			[e]: n
		};
		e === "type" && delete r.subtype, this._change({ _filters: r });
	}
	_identifier(e) {
		return e.identifier ?? e.system.identifier;
	}
	_ownedItems(e) {
		return [...this.actor.items].filter((t) => (this._isSpells ? t.type === "spell" : "quantity" in t.system) && (t._stats?.compendiumSource === e.uuid || this._identifier(t) === e.identifier));
	}
	_owned(e) {
		return this._ownedItems(e).reduce((e, t) => e + (t.system.quantity ?? 1), 0);
	}
	_rememberAdded(e, t) {
		t && (this._added = {
			...this._added,
			[e.key]: [t.id, ...this._added[e.key] ?? []]
		});
	}
	_toggleOpen(e) {
		this._open = this._open === e.key ? null : e.key, this._open && this._loadDetails(e);
	}
	async _pickVersion(e) {
		this._picked = {
			...this._picked,
			[e.key]: e.uuid
		}, this._loadDetails(e);
		let t = game.settings.get("action-pack-enhanced", "browser-sources").filter((t) => t !== e.source);
		await game.settings.set("action-pack-enhanced", "browser-sources", [e.source, ...t]), this.requestUpdate();
	}
	async _loadDetails(e) {
		this._details = { uuid: e.uuid }, this._enchant = { effectId: e.enchantment?.options[0].id };
		let t = await fromUuid(e.uuid), n = t ? await foundry.applications.ux.TextEditor.implementation.enrichHTML(t.system.description?.value ?? "", {
			relativeTo: t,
			secrets: !1
		}) : "";
		this._details.uuid === e.uuid && (this._details = {
			uuid: e.uuid,
			item: t,
			description: n
		});
	}
	async _add(e) {
		this._adding = e.uuid;
		let t = [...this._filters.list ?? []].filter((e) => e.startsWith("class:")), n = t.length === 1 ? t[0].slice(6) : null;
		try {
			this._rememberAdded(e, await this.api.addCompendiumItem(this.actor, e.uuid, n));
		} finally {
			this._adding = null;
		}
	}
	async _applyEnchantment(e) {
		let { effectId: t, target: n } = this._enchant;
		this._adding = e.uuid;
		try {
			let r = await this.api.addEnchantedItem(this.actor, {
				uuid: e.uuid,
				activityId: e.enchantment.activityId,
				effectId: t
			}, n);
			if (!r) return;
			this._rememberAdded(e, r), this._open = null, ui.notifications.info(game.i18n.format("action-pack-enhanced.browser.enchanted", {
				item: r.name,
				name: this.actor.name
			}));
		} finally {
			this._adding = null;
		}
	}
	_onScroll(e) {
		let { scrollTop: t, clientHeight: n, scrollHeight: r } = e.currentTarget;
		t + n > r - 600 && (this._limit += gt);
	}
	render() {
		if (this._failed) return O`<p class="ape-browser-message">${L("browser.failed")}</p>`;
		if (!this._entries) return O`<p class="ape-browser-message"><i class="fas fa-spinner fa-spin"></i> ${L("browser.loading")}</p>`;
		let e = this._matches(), t = this._search || Object.values(this._filters).some((e) => e.size), n = this._isSpells ? ["level", "name"] : [
			"name",
			"price",
			"rarity"
		];
		return O`
            <div class="ape-browser-bar">
                <input type="search" class="ape-browser-search" placeholder="${L("browser.search")}" aria-label="${L("browser.search")}"
                    .value="${this._search}" @input="${(e) => this._change({ _search: e.target.value })}">
                <div class="ape-browser-sort" role="group" aria-label="${L("browser.sort")}">
                    <span>${L("browser.sort")}</span>
                    ${n.map((e) => O`
                        <button type="button" class="ape-button ${this._sort === e ? "active" : ""}" aria-pressed="${this._sort === e}"
                            @click="${() => this._change({ _sort: e })}">${L(`browser.sort-${e}`)}</button>
                    `)}
                </div>
            </div>
            <div class="ape-browser-main">
                <div class="ape-browser-filters">
                    <div class="ape-browser-count">
                        <span aria-live="polite">${game.i18n.format("action-pack-enhanced.browser.count", { count: e.length })}</span>
                        <button type="button" class="ape-button" ?disabled="${!t}"
                            @click="${() => this._change({
			_filters: {},
			_search: ""
		})}">${L("browser.clear")}</button>
                    </div>
                    ${this._visibleGroups().map((e) => this._renderGroup(e))}
                </div>
                <div class="ape-browser-list" @scroll="${this._onScroll}">
                    ${e.length ? this._renderRows(e.slice(0, this._limit)) : O`<p class="ape-browser-message">${L("browser.empty")}</p>`}
                </div>
            </div>
        `;
	}
	_renderGroup({ id: e, label: t, options: n, compact: r }) {
		return O`
            <div class="ape-browser-group ${r ? "is-compact" : ""}" role="group" aria-label="${t}">
                <span class="ape-browser-label">${t}</span>
                ${n.map((t) => {
			let n = !!this._filters[e]?.has(t.value);
			return O`<button type="button" class="ape-button ${n ? "active" : ""}" aria-pressed="${n}" title="${t.title ?? A}"
                        @click="${() => this._toggle(e, t.value)}">${t.label}</button>`;
		})}
            </div>
        `;
	}
	_heading(e) {
		return this._sort === "level" ? CONFIG.DND5E.spellLevels[e.level] : this._sort === "rarity" ? (CONFIG.DND5E.itemRarity[e.rarity] ?? L("browser.no-rarity")).capitalize() : null;
	}
	_renderRows(e) {
		let t = null;
		return pt(e, (e) => e.key, (e) => {
			let n = this._heading(e), r = n && n !== t;
			return t = n, O`
                ${r ? O`<h3 class="ape-section-title">${n}</h3>` : A}
                ${this._renderEntry(e)}
            `;
		});
	}
	_renderEntry(e) {
		let t = e.type === "spell", n = this._open === e.key, r = e.versions.length - 1, i = this._owned(e), a = t ? ["concentration", "ritual"].filter((t) => e.properties.has(t)).map((e) => L(`flag.${e}-title`)) : e.attunement ? [game.i18n.localize("DND5E.Attunement")] : [], o = [t ? CONFIG.DND5E.spellSchools[e.school]?.label : null, e.summary].filter(Boolean).join(", "), s = L(t && i ? "browser.known-title" : "browser.add");
		return O`
            <div class="ape-item-row">
                <button type="button" class="ape-browser-entry" aria-expanded="${n}" @click="${() => this._toggleOpen(e)}">
                    <span class="ape-item-icon ${e.rarity}"><img src="${e.img}" alt="" loading="lazy"></span>
                    <span class="ape-item-name">
                        <span class="ape-item-title ${e.rarity}" title="${e.name}">${e.name}</span>
                        ${o ? O`<span class="ape-item-sub">${o}</span>` : A}
                    </span>
                </button>
                ${a.map((e) => O`<span class="ape-tag">${e}</span>`)}
                <span class="ape-browser-source" title="${e.versions.map((e) => CONFIG.DND5E.sourceBooks[e.source] ?? e.source).join(", ")}">${e.source}${r ? ` +${r}` : ""}</span>
                ${e.enchantment ? O`
                    <button type="button" class="ape-button ape-browser-add" title="${L("browser.enchant-title")}" aria-label="${L("browser.enchant-title")}: ${e.name}"
                            @click="${() => this._toggleOpen(e)}"><i class="fas fa-wand-magic-sparkles"></i> ${L("browser.enchant")}</button>
                ` : O`<button type="button" class="ape-button ape-browser-add ${i ? "is-owned" : ""}" title="${s}" aria-label="${s}: ${e.name}"
                        ?disabled="${this._adding === e.uuid}" @click="${() => this._add(e)}">
                    ${i ? t ? O`<i class="fas fa-check"></i> ${L("browser.known")}` : O`<i class="fas fa-plus"></i> ${game.i18n.format("action-pack-enhanced.browser.have", { count: i })}` : O`<i class="fas fa-plus"></i> ${L("browser.add")}`}
                </button>`}
            </div>
            ${t ? A : this._renderEquip(e, n)}
            ${n ? this._renderDetails(e) : A}
        `;
	}
	_renderEquip(e, t) {
		let n = (this._added[e.key] ?? []).map((e) => this.actor.items.get(e)), r = [.../* @__PURE__ */ new Set([...n, ...t ? this._ownedItems(e) : []])].filter((e) => e && (["weapon", "equipment"].includes(e.type) || e.system.attunement)), i = (e, t, n, r) => O`
            <button type="button" class="ape-button ${e ? "is-on" : ""}" aria-pressed="${!!e}" @click="${r}">
                ${e ? O`<i class="fas fa-check"></i> ` : A}${game.i18n.localize(e ? t : n)}
            </button>
        `, { value: a, max: o } = this.actor.system.attributes.attunement ?? {};
		return r.map((e) => O`
            <div class="ape-browser-equip">
                <span>${e.name}</span>
                ${e.system.attunement && o ? O`<span class="ape-browser-attuned">${game.i18n.localize("DND5E.Attuned")} ${a}/${o}</span>` : A}
                ${i(e.system.equipped, "DND5E.Equipped", "DND5E.ContextMenuActionEquip", () => this.api.toggleEquipped(e))}
                ${e.system.attunement ? i(e.system.attuned, "DND5E.Attuned", "DND5E.ContextMenuActionAttune", () => this.api.toggleAttuned(e)) : A}
            </div>
        `);
	}
	_renderEnchant(e) {
		let { effectId: t, target: n } = this._enchant, { options: r } = e.enchantment, i = [...this.actor.items].filter((t) => "quantity" in t.system && Ft(e, {
			type: t.type,
			subtype: t.system.type?.value ?? "",
			properties: t.system.properties ?? /* @__PURE__ */ new Set()
		})), a = It(e, this._entries);
		if (!i.length && !a.length) return O`
            <div class="ape-browser-enchant">
                <p>${L("browser.enchant-none")}</p>
                <button type="button" class="ape-button" ?disabled="${this._adding}" @click="${() => this._add(e)}">${L("browser.add-as-is")}</button>
            </div>
        `;
		let o = n && r.find((e) => e.id === t).name.replaceAll("{}", n.name), s = (e, t) => t.length ? O`
            <div class="ape-browser-group" role="group" aria-label="${e}">
                <span class="ape-browser-label">${e}</span>
                ${t.map(({ label: e, active: t, choose: n }) => O`
                    <button type="button" class="ape-button ${t ? "active" : ""}" aria-pressed="${t}"
                        @click="${() => {
			this._enchant = {
				...this._enchant,
				...n
			};
		}}">${e}</button>
                `)}
            </div>
        ` : A;
		return O`
            <div class="ape-browser-enchant">
                ${r.length > 1 ? s(L("browser.enchantment"), r.map((e) => ({
			label: e.label,
			active: e.id === t,
			choose: { effectId: e.id }
		}))) : A}
                ${s(L("browser.enchant-owned"), i.map((e) => ({
			label: e.name,
			active: n?.itemId === e.id,
			choose: { target: {
				itemId: e.id,
				name: e.name
			} }
		})))}
                ${s(L("browser.enchant-new"), a.map((e) => ({
			label: e.name,
			active: n?.uuid === e.uuid,
			choose: { target: {
				uuid: e.uuid,
				name: e.name
			} }
		})))}
                <button type="button" class="ape-button ape-browser-apply" ?disabled="${!n || this._adding}" @click="${() => this._applyEnchantment(e)}">
                    ${o ? game.i18n.format("action-pack-enhanced.browser.make", { name: o }) : L("browser.enchant-choose")}
                </button>
            </div>
        `;
	}
	_renderDetails(e) {
		let { item: t, description: n } = this._details;
		if (t === void 0) return O`<div class="ape-item-summary"><i class="fas fa-spinner fa-spin"></i></div>`;
		if (!t) return O`<div class="ape-item-summary">${L("warning.item-not-found")}</div>`;
		let { duration: r, materials: i } = e.type === "spell" ? f(t) : {}, a = [...e.properties].map((e) => CONFIG.DND5E.itemProperties[e]?.label).filter(Boolean);
		return O`
            <div class="ape-item-summary">
                ${e.versions.length > 1 ? O`
                    <div class="ape-browser-versions" role="group" aria-label="${L("browser.version")}">
                        <span>${L("browser.version")}</span>
                        ${e.versions.map((t) => O`
                            <button type="button" class="ape-button ${t.uuid === e.uuid ? "active" : ""}" aria-pressed="${t.uuid === e.uuid}"
                                title="${CONFIG.DND5E.sourceBooks[t.source] ?? A}" @click="${() => this._pickVersion(t)}">${t.source || "?"}</button>
                        `)}
                    </div>
                ` : A}
                ${e.enchantment ? this._renderEnchant(e) : A}
                ${r ? O`<p><strong>${game.i18n.localize("DND5E.Duration")}:</strong> ${r}</p>` : A}
                ${i ? O`<p><strong>${L("browser.materials")}:</strong> ${i}</p>` : A}
                <div>${ht(n)}</div>
                <div class="ape-item-properties">
                    ${a.map((e) => O`<span class="ape-tag">${e}</span>`)}
                    <button type="button" class="ape-button" @click="${() => t.sheet.render(!0)}">${L("browser.open-sheet")}</button>
                </div>
            </div>
        `;
	}
};
customElements.define("ape-browser", bt);
// scripts/compendium-browser.js
var xt = [
	"weapon",
	"equipment",
	"consumable",
	"tool",
	"loot",
	"container"
], St = {
	spell: [
		"system.level",
		"system.school",
		"system.activation",
		"system.range"
	],
	inventory: [
		"system.type",
		"system.rarity",
		"system.rarities",
		"system.attunement",
		"system.price",
		"system.damage.base",
		"system.armor.value",
		"system.activities"
	]
}, Ct = {
	weapon: "weaponTypes",
	equipment: "equipmentTypes",
	consumable: "consumableTypes",
	tool: "toolTypes",
	loot: "lootTypes"
}, wt = (e) => e?.label ?? e ?? "", Tt = (e, t) => wt(CONFIG.DND5E[Ct[e]]?.[t]), Et = (e) => String(e ?? "").normalize("NFD").replace(/[̀-ͯ'’]/g, "").toLowerCase();
function Dt({ value: e, units: t } = {}) {
	return t ? t in CONFIG.DND5E.rangeTypes ? CONFIG.DND5E.rangeTypes[t] : e ? `${e} ${CONFIG.DND5E.movementUnits?.[t]?.abbreviation ?? t}` : "" : "";
}
function Ot({ type: e, value: t } = {}) {
	if (!e) return "";
	let n = wt(CONFIG.DND5E.activityActivationTypes?.[e] ?? CONFIG.DND5E.abilityActivationTypes?.[e]) || e;
	return [
		"minute",
		"hour",
		"day"
	].includes(e) ? `${t || 1} ${n}` : n;
}
function kt(e) {
	if (!e) return "";
	let t = "";
	e.custom?.enabled ? t = e.custom.formula : e.number && e.denomination && (t = `${e.number}d${e.denomination}${e.bonus ? ` + ${e.bonus}` : ""}`);
	let n = Array.from(e.types ?? []).map((e) => wt(CONFIG.DND5E.damageTypes?.[e]) || e);
	return t ? [t, n.join("/")].filter(Boolean).join(" ") : "";
}
function At(e) {
	return e ? typeof e[Symbol.iterator] == "function" ? new Set(e) : new Set(Object.keys(e).filter((t) => e[t])) : /* @__PURE__ */ new Set();
}
function jt(e) {
	let t = e.system ?? {}, n = {
		uuid: e.uuid,
		name: e.name,
		img: e.img,
		type: e.type,
		search: Et(e.name),
		identifier: t.identifier || dnd5e.utils.formatIdentifier(e.name),
		properties: At(t.properties),
		source: t.source?.value || t.source?.custom || "",
		rules: t.source?.rules || "",
		isWorld: e.uuid.startsWith("Compendium.world.")
	};
	if (n.key = `${n.search}.${n.rules}`, e.type === "spell") {
		let e = t.activation?.type ?? "";
		return Object.assign(n, {
			level: Number(t.level) || 0,
			school: t.school ?? "",
			casting: [
				"action",
				"bonus",
				"reaction"
			].includes(e) ? e : "longer",
			summary: [Ot(t.activation), Dt(t.range)].filter(Boolean).join(", ")
		});
	}
	let { value: r, denomination: i } = t.price ?? {}, a = CONFIG.DND5E.currencies[i], o = t.type?.value ?? "";
	return Object.assign(n, {
		subtype: o,
		baseItem: t.type?.baseItem || "",
		canEnchant: Object.values(t.activities ?? {}).some((e) => e.type === "enchant" && !e.enchant?.self),
		rarity: Array.from(t.rarities ?? [])[0] || t.rarity || "",
		attunement: !!t.attunement,
		price: (Number(r) || 0) / (a?.conversion || 1),
		summary: [
			Tt(e.type, o),
			e.type === "weapon" ? kt(t.damage?.base) : "",
			e.type === "equipment" && t.armor?.value ? `${game.i18n.localize("action-pack-enhanced.stat.ac")} ${t.armor.value}` : "",
			r && a ? `${r} ${a.abbreviation ?? i}` : ""
		].filter(Boolean).join(", ")
	});
}
async function Mt(e) {
	let t = (await dnd5e.applications.CompendiumBrowser.fetch(CONFIG.Item.documentClass, {
		types: new Set(e === "spell" ? ["spell"] : xt),
		indexFields: /* @__PURE__ */ new Set([
			"system.identifier",
			"system.source",
			"system.properties",
			...St[e]
		])
	})).map(jt);
	return await Nt(t.filter((e) => e.canEnchant)), t;
}
async function Nt(e) {
	await Promise.all(e.map(async (e) => {
		try {
			let t = await fromUuid(e.uuid);
			for (let n of t.system.activities.getByType("enchant")) {
				let r = [], i = !1;
				for (let { _id: e } of n.effects) {
					let n = t.effects.get(e), a = n?.system?.changes ?? n?.changes ?? [], o = a.find((e) => e.key === "name")?.value;
					if (!o?.includes("{}")) continue;
					r.push({
						id: e,
						label: n.name,
						name: o
					});
					let s = a.find((e) => e.key === "system.description.value")?.value;
					i ||= !!s?.includes(t.id);
				}
				if (!i || n.enchant?.self) continue;
				let { type: a, allowMagical: o, categories: s, properties: c } = n.restrictions;
				e.enchantment = {
					activityId: n.id,
					options: r,
					restrictions: {
						type: a || e.type,
						allowMagical: o,
						categories: [...s],
						properties: [...c]
					}
				};
				return;
			}
		} catch (t) {
			console.warn(`action-pack-enhanced | Could not check ${e.uuid} for enchantments`, t);
		}
	}));
}
var Pt = [
	"light",
	"medium",
	"heavy"
];
function Ft(e, { type: t, subtype: n, properties: r }) {
	let { type: i, allowMagical: a, categories: o, properties: s } = e.enchantment.restrictions;
	return t !== i || !a && r.has("mgc") || s.length && !s.some((e) => r.has(e)) ? !1 : o.length ? o.includes(n) : t === "weapon" ? ![
		"natural",
		"improv",
		"siege"
	].includes(n) : t === "equipment" && (!e.subtype || Pt.includes(e.subtype)) ? Pt.includes(n) : n === e.subtype;
}
function It(e, t) {
	let n = {
		weapon: CONFIG.DND5E.weaponIds,
		equipment: {
			...CONFIG.DND5E.armorIds,
			...CONFIG.DND5E.shieldIds
		}
	}[e.type], r = (t) => !t.rarity && !t.properties.has("mgc") && !t.enchantment && t.rules === e.rules && Ft(e, t) && (!t.baseItem || !n || t.baseItem in n), i = (e) => e.baseItem || e.search.replace(/[,(].*/, "").trim().replace(/s$/, ""), a = (e, t) => (e.search.replace(/[^a-z]/g, "") === t ? 0 : 2e3) + (e.isWorld ? 1e3 : 0) + e.name.length + (e.source.startsWith("SRD") ? .5 : 0), o = /* @__PURE__ */ new Map();
	for (let e of t.filter(r)) {
		let t = i(e), n = o.get(t);
		(!n || a(e, t) < a(n, t)) && o.set(t, e);
	}
	return [...o.values()].sort((e, t) => e.name.localeCompare(t.name, game.i18n.lang));
}
var Lt = class extends foundry.applications.api.ApplicationV2 {
	static DEFAULT_OPTIONS = {
		id: "ape-browser-window",
		window: {
			icon: "fas fa-book-open",
			resizable: !0
		},
		position: {
			width: 820,
			height: 700
		}
	};
	constructor({ actor: e, category: t, api: n, ...r }) {
		super(r), Object.assign(this, {
			actor: e,
			category: t,
			api: n
		});
	}
	get title() {
		let e = this.category === "spell" ? "add-spells" : "add-items";
		return game.i18n.format(`action-pack-enhanced.browser.${e}`, { name: this.actor.name });
	}
	async _renderHTML() {
		let e = document.createElement("ape-browser");
		return e.id = "ape-browser", Object.assign(e, {
			actor: this.actor,
			category: this.category,
			api: this.api
		});
	}
	_replaceHTML(e, t) {
		t.replaceChildren(e);
	}
}, R = null;
async function Rt(e, t, n) {
	if (R?.rendered) {
		if (R.actor === e && R.category === t) return R.bringToFront();
		await R.close({ animate: !1 });
	}
	R = new Lt({
		actor: e,
		category: t,
		api: n
	}), await R.render({ force: !0 });
}
// scripts/premium/premium-config.js
var z = Object.freeze({
	patreon: {
		clientId: "h8DeKFx_s9YWM1IIUqD1eBqc9toW3FqxBzs2Z9tg2P3n_ScxT9agAuKFTNG2gRkf",
		redirectUri: "https://www.dungeonsandderps.com/patreon/callback.php",
		scopes: "identity%20identity%5Bemail%5D%20identity.memberships",
		authUrl: "https://www.patreon.com/oauth2/authorize"
	},
	backend: {
		authCheckUrl: "https://www.dungeonsandderps.com/patreon/authcheck.php",
		entitlementsUrl: "https://www.dungeonsandderps.com/patreon/entitlements.php"
	},
	polling: {
		intervalMs: 3e3,
		maxAttempts: 20
	},
	featureId: "spell-inventory-management"
}), zt = "action-pack-enhanced", Bt = "patreon-auth-data", Vt = "patreon-gm-entitlement", B = new class {
	constructor() {
		this._entitlements = {};
	}
	getAuthData() {
		return game.settings.get(zt, Bt);
	}
	isAuthenticated() {
		let e = this.getAuthData();
		return !!(e && e.authenticated && e.state);
	}
	can(e) {
		return game.user.isGM ? !!this._entitlements[e] : !!game.settings.get(zt, Vt)?.entitlements?.[e];
	}
	async require(e, { revalidate: t = !1 } = {}) {
		return !t && this.can(e) ? !0 : (await this.refresh({ force: t }), this.can(e));
	}
	async refresh({ force: e = !1 } = {}) {
		if (!game.user.isGM) return;
		if (!this.isAuthenticated()) {
			this._entitlements = {}, await this._publishToTable();
			return;
		}
		let t = this.getAuthData();
		try {
			let e = await fetch(`${z.backend.entitlementsUrl}?state=${encodeURIComponent(t.state)}`);
			if (!e.ok) throw Error(`Entitlement check failed: ${e.status}`);
			let n = await e.json();
			this._entitlements = n?.entitlements ?? {};
		} catch (e) {
			console.warn("action-pack-enhanced | premium-gate refresh failed", e), this._entitlements = {};
		}
		await this._publishToTable();
	}
	async _publishToTable() {
		let e = game.settings.get(zt, Vt), t = {
			entitlements: this._entitlements,
			tier: this.getAuthData()?.tier ?? null,
			updatedAt: Date.now()
		};
		(JSON.stringify(e?.entitlements ?? {}) !== JSON.stringify(t.entitlements) || (e?.tier ?? null) !== t.tier) && await game.settings.set(zt, Vt, t);
	}
	async clear() {
		this._entitlements = {}, game.user.isGM && await this._publishToTable();
	}
}(), Ht = class {
	constructor() {
		this.masteryRules = {
			Fighter: {
				type: "table",
				values: [
					{
						level: 1,
						mastery: 3
					},
					{
						level: 2,
						mastery: 3
					},
					{
						level: 3,
						mastery: 3
					},
					{
						level: 4,
						mastery: 4
					},
					{
						level: 5,
						mastery: 4
					},
					{
						level: 6,
						mastery: 4
					},
					{
						level: 7,
						mastery: 4
					},
					{
						level: 8,
						mastery: 4
					},
					{
						level: 9,
						mastery: 4
					},
					{
						level: 10,
						mastery: 5
					},
					{
						level: 11,
						mastery: 5
					},
					{
						level: 12,
						mastery: 5
					},
					{
						level: 13,
						mastery: 5
					},
					{
						level: 14,
						mastery: 5
					},
					{
						level: 15,
						mastery: 5
					},
					{
						level: 16,
						mastery: 6
					},
					{
						level: 17,
						mastery: 6
					},
					{
						level: 18,
						mastery: 6
					},
					{
						level: 19,
						mastery: 6
					},
					{
						level: 20,
						mastery: 6
					}
				]
			},
			Barbarian: {
				type: "table",
				values: [
					{
						level: 1,
						mastery: 2
					},
					{
						level: 2,
						mastery: 2
					},
					{
						level: 3,
						mastery: 2
					},
					{
						level: 4,
						mastery: 3
					},
					{
						level: 5,
						mastery: 3
					},
					{
						level: 6,
						mastery: 3
					},
					{
						level: 7,
						mastery: 3
					},
					{
						level: 8,
						mastery: 3
					},
					{
						level: 9,
						mastery: 3
					},
					{
						level: 10,
						mastery: 4
					},
					{
						level: 11,
						mastery: 4
					},
					{
						level: 12,
						mastery: 4
					},
					{
						level: 13,
						mastery: 4
					},
					{
						level: 14,
						mastery: 4
					},
					{
						level: 15,
						mastery: 4
					},
					{
						level: 16,
						mastery: 4
					},
					{
						level: 17,
						mastery: 4
					},
					{
						level: 18,
						mastery: 4
					},
					{
						level: 19,
						mastery: 4
					},
					{
						level: 20,
						mastery: 4
					}
				]
			},
			Ranger: {
				type: "constant",
				value: 2
			},
			Rogue: {
				type: "constant",
				value: 2
			},
			Paladin: {
				type: "constant",
				value: 2
			}
		};
	}
	async updateHP(e, t) {
		if (e) return e.update({ "system.attributes.hp.value": t });
	}
	async damage(e, t) {
		if (e && t > 0) return e.applyDamage(t);
	}
	async heal(e, t) {
		if (!e || !(t > 0)) return;
		let n = e.system.attributes.hp;
		return this.updateHP(e, Math.min(n.value + t, Math.max(n.value, n.effectiveMax ?? n.max)));
	}
	async updateTempHP(e, t) {
		if (e) return e.update({ "system.attributes.hp.temp": t });
	}
	async updateXP(e, t) {
		if (e) return e.update({ "system.details.xp.value": t });
	}
	async updateCurrency(e, t, n) {
		if (e && t in (e.system.currency ?? {})) return e.update({ [`system.currency.${t}`]: Math.max(0, Math.floor(Number(n) || 0)) });
	}
	async consolidateCurrency(e) {
		let t = { ...e?.system.currency ?? {} }, n = CONFIG.DND5E.currencies, r = !1;
		for (let [e, i] of [
			["cp", "sp"],
			["sp", "gp"],
			["ep", "gp"]
		]) {
			let a = n[e]?.conversion / n[i]?.conversion;
			!(e in t) || !(i in t) || !Number.isInteger(a) || t[e] < a || (t[i] += Math.floor(t[e] / a), t[e] %= a, r = !0);
		}
		if (r) return e.update({ "system.currency": t });
	}
	async shortRest(e) {
		if (e) return e.shortRest();
	}
	calculateMaxMasteries(e) {
		let t = 1;
		for (let n of e.itemTypes.class) {
			let e = this.masteryRules[n.name];
			if (e) {
				let r = 0;
				if (e.type === "constant") r = e.value;
				else if (e.type === "table") {
					let t = n.system.levels, i = e.values.find((e) => e.level === t);
					r = i ? i.mastery : 0;
				}
				r > t && (t = r);
			}
		}
		return t;
	}
	async longRest(e) {
		if (e) return e.longRest();
	}
	async promptMasterySelection(e) {
		let t = (e, t = {}) => game.i18n.format(`action-pack-enhanced.mastery-dialog.${e}`, t), n = new Set(e.system.traits.weaponProf.mastery.value), r = /* @__PURE__ */ new Map();
		for (let { name: t, img: n, system: i } of e.itemTypes.weapon) {
			let e = i.type?.baseItem;
			t !== "Unarmed Strike" && i.mastery && e && !r.has(e) && r.set(e, {
				mastery: i.mastery,
				img: n
			});
		}
		for (let e of n) r.has(e) || r.set(e, {});
		if (!r.size) return;
		let i = this.calculateMaxMasteries(e), a = foundry.utils.escapeHTML, o = [...r].map(([e, { mastery: r, img: i }]) => {
			let o = e.replace(/-/g, " ").replace(/\b\w/g, (e) => e.toUpperCase()), s = r ? CONFIG.DND5E.weaponMasteries[r]?.label ?? r : t("not-carried");
			return `
                <label class="ape-mastery-choice">
                    <input type="checkbox" name="mastery" value="${a(e)}" ${n.has(e) ? "checked" : ""}>
                    ${i ? `<img src="${a(i)}" alt="">` : "<i class=\"fas fa-sword ape-mastery-icon\"></i>"}
                    <span class="ape-mastery-name"><b>${a(o)}</b><span>${a(s)}</span></span>
                    <i class="fas fa-check ape-mastery-check"></i>
                </label>`;
		}), s = (e) => [...e.element.querySelectorAll("input[name=\"mastery\"]")], c = await foundry.applications.api.DialogV2.wait({
			classes: ["ape-dialog"],
			position: { width: 380 },
			window: { title: t("title") },
			content: `
                <div class="ape-mastery-hint"><span><b class="ape-mastery-actor">${a(e.name)}</b>${t("hint")}</span><b class="ape-mastery-count"></b></div>
                <div class="ape-mastery-choices">${o.join("")}</div>`,
			rejectClose: !1,
			render: (e, t) => {
				let n = () => {
					let e = s(t), n = e.filter((e) => e.checked).length;
					e.forEach((e) => {
						e.disabled = n >= i && !e.checked;
					}), t.element.querySelector(".ape-mastery-count").textContent = `${n} / ${i}`;
				};
				s(t).forEach((e) => e.addEventListener("change", n)), n();
			},
			buttons: [{
				action: "update",
				label: t("update"),
				default: !0,
				callback: (e, t, n) => s(n).filter((e) => e.checked).map((e) => e.value)
			}, {
				action: "cancel",
				label: game.i18n.localize("Cancel"),
				callback: () => null
			}]
		});
		Array.isArray(c) && await e.update({ "system.traits.weaponProf.mastery.value": c });
	}
	async rollInitiative(e) {
		if (!game.combat) return;
		let t = game.combat.combatants.find((t) => t.actor === e);
		if (t) return game.combat.rollInitiative([t.id]);
	}
	async endTurn() {
		if (game.combat) return game.combat.nextTurn();
	}
	openSheet(e) {
		e && e.sheet.render(!0);
	}
	async rollDeathSave(e, t) {
		return e.rollDeathSave({ event: t });
	}
	async rollHitDice(e, t, n) {
		if (!e || !t) return;
		let { denomination: r, value: i, spent: a } = t.system.hd;
		if (n = Math.min(n, i), n < 1) return ui.notifications.error(game.i18n.format("DND5E.HitDiceWarn", {
			name: e.name,
			formula: r
		})), null;
		let o = +(dnd5e.settings.rulesVersion === "modern"), s = Array(n).fill(`max(${o}, 1${r} + @abilities.con.mod)`).join(" + "), c = new CONFIG.Dice.BasicRoll(s, e.getRollData());
		await c.evaluate();
		let l = e.system.abilities.con.mod, u = `max(${o}, 1${r} ${l < 0 ? "-" : "+"} ${Math.abs(l)}) x ${n}`, d = `${game.i18n.localize("DND5E.HitDiceRoll")}: ${t.name} (${n}${r})`;
		await c.toMessage({
			speaker: ChatMessage.implementation.getSpeaker({ actor: e }),
			flavor: d,
			"flags.dnd5e.roll": { type: "hitDie" },
			"flags.action-pack-enhanced.hitDiceFormula": u
		}, { rollMode: game.settings.get("core", "rollMode") });
		let f = e.system.attributes.hp, p = e.calculateDamage([{
			type: "healing",
			value: c.total
		}], { invertHealing: !1 }), m = p ? p.amount : c.total, h = Math.max(0, Math.min(Math.max(0, f.effectiveMax) - f.value, m));
		return await t.update({ "system.hd.spent": a + n }), h && await e.update({ "system.attributes.hp.value": f.value + h }), c;
	}
	async rollAbilityCheck(e, t, n) {
		return e.rollAbilityCheck({
			event: n,
			ability: t
		});
	}
	async rollSavingThrow(e, t, n) {
		return e.rollSavingThrow({
			event: n,
			ability: t
		});
	}
	async rollSkill(e, t, n, r = !1) {
		return e.rollSkill({
			event: n,
			skill: t
		}, { fastForward: r });
	}
	async adjustSpellSlot(e, t, n) {
		let r = n + 1, i = e.system.spells?.[t]?.value;
		if (i !== void 0) {
			let n = `system.spells.${t}.value`, a = i === r ? r - 1 : r;
			return e.update({ [n]: a });
		}
	}
	async adjustLegendary(e, t, n) {
		let { max: r, spent: i } = e.system.resources[t], a = n < r - i ? n : n + 1;
		return e.update({ [`system.resources.${t}.spent`]: r - a });
	}
	async rollItem(e, t, { choose: n = !1 } = {}) {
		if (e) {
			if (!game.modules.get("wire")?.active && game.modules.get("itemacro")?.active && game.settings.get("itemacro", "defaultmacro") && e.hasMacro()) e.executeMacro();
			else return r(e).length > 1 && (n || !o(t) && a(e)) ? (await this._chooseActivity(e))?.use({ event: t }) : e.use({ event: t });
		}
	}
	async _chooseActivity(e) {
		let t = new Set(r(e).map((e) => e.id));
		class n extends dnd5e.applications.activity.ActivityChoiceDialog {
			async _prepareContext(e) {
				let n = await super._prepareContext(e);
				return n.activities = n.activities.filter((e) => t.has(e.id)), n;
			}
		}
		return n.create(e);
	}
	async rollRecharge(e) {
		return e.system.uses.rollRecharge();
	}
	async getItemDescription(e) {
		let t = await e.getChatData({ secrets: e.actor.isOwner }), n = e.system?.activation?.type || "", r = e.system?.activation?.value || "", i = "";
		return r === "" ? i = n.charAt(0).toUpperCase() + n.slice(1) : r && n && (i = `${r} ${n.charAt(0).toUpperCase() + n.slice(1)}`), {
			description: t.description,
			properties: {
				castingTime: i,
				range: this._formatRange(e),
				duration: this._formatDuration(e)
			}
		};
	}
	async toggleInspiration(e) {
		if (e) return e.update({ "system.attributes.inspiration": !e.system.attributes.inspiration });
	}
	_formatRange(e) {
		let t = e.system?.range?.value, n = e.system?.range?.units;
		return t && n ? `${t} ${n}` : n || "";
	}
	_formatDuration(e) {
		let t = e.system?.duration?.value, n = e.system?.duration?.units;
		return t && n ? `${t} ${n}` : n ? n === "inst" ? "Instantaneous" : n : "";
	}
	async setWeaponSetItem(e, t, n, r, i) {
		if (!e) return;
		let a = e.getFlag("action-pack-enhanced", "weaponSets") || [];
		for (let e = 0; e <= t; e++) a[e] || (a[e] = {
			main: null,
			off: null,
			active: !1
		});
		let o = fromUuidSync(r);
		if (o) {
			let e = n === "main" ? "off" : "main", i = a[t][e], s = [];
			if (i === r && o.system?.quantity === 1 && s.push(game.i18n.localize("action-pack-enhanced.warning.quantity-limit") || "Not enough quantity to equip in both slots."), o.system.properties?.has("two") && i) {
				let e = fromUuidSync(i);
				e && e.system.properties?.has("two") && s.push(game.i18n.localize("action-pack-enhanced.warning.two-handed") || "You cannot have two two-handed weapons in the same set.");
			}
			if (s.length > 0) {
				s.forEach((e) => ui.notifications.warn(e));
				return;
			}
		}
		if (a[t][n] = r, await e.setFlag("action-pack-enhanced", "weaponSets", a), a[t].active) return this.equipWeaponSet(e, t);
	}
	async clearWeaponSetItem(e, t, n) {
		if (!e) return;
		let r = e.getFlag("action-pack-enhanced", "weaponSets") || [];
		if (r[t]) return r[t][n] = null, !r[t].main && !r[t].off && (r[t].active = !1), e.setFlag("action-pack-enhanced", "weaponSets", r);
	}
	async equipWeaponSet(e, t) {
		if (!e) return;
		let n = e.getFlag("action-pack-enhanced", "weaponSets");
		if (!n || !n[t]) return;
		let r = n[t];
		if (!r.main && !r.off) return;
		let i = n.map((e, n) => ({
			...e,
			active: n === t
		}));
		await e.setFlag("action-pack-enhanced", "weaponSets", i);
		let a = [], o = e.itemTypes.weapon.filter((e) => e.name !== "Unarmed Strike"), s = e.itemTypes.equipment.find((e) => e.name.includes("Shield"));
		s && o.push(s);
		let c = /* @__PURE__ */ new Set();
		r.main && c.add(r.main), r.off && c.add(r.off);
		for (let e of o) {
			let t = c.has(e.uuid);
			e.system.equipped !== t && a.push({
				_id: e.id,
				"system.equipped": t
			});
		}
		a.length > 0 && await e.updateEmbeddedDocuments("Item", a);
	}
	async updateExhaustion(e, t) {
		if (e) return e.update({ "system.attributes.exhaustion": t });
	}
	async toggleCondition(e, t) {
		if (e) return e.toggleStatusEffect(t);
	}
	async endConcentration(e) {
		if (e) return e.concentration?.effects?.size ? e.endConcentration() : e.toggleStatusEffect("concentrating", { active: !1 });
	}
	_checkManageAccess() {
		return B.can(z.featureId) ? !0 : (ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.premium-locked")), !1);
	}
	async addItemFromCompendium(e, t) {
		if (e && this._checkManageAccess()) return Rt(e, t, this);
	}
	async addCompendiumItem(e, t, n) {
		if (!this._checkManageAccess()) return null;
		let r = await fromUuid(t);
		if (!r) return ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found")), null;
		let i = await r.constructor.createWithContents([r]), a = e.spellcastingClasses ?? {};
		r.type === "spell" && a[n] && Object.keys(a).length > 1 && foundry.utils.mergeObject(i[0], { system: {
			sourceItem: `class:${n}`,
			method: a[n].spellcasting.type
		} });
		let [o] = await e.createEmbeddedDocuments("Item", i, { keepId: !0 });
		return o;
	}
	async addEnchantedItem(e, { uuid: t, activityId: n, effectId: r }, i) {
		if (!this._checkManageAccess()) return null;
		let a = (await fromUuid(t))?.system.activities?.get(n);
		if (!a) return ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found")), null;
		let o = i.itemId ? e.items.get(i.itemId) : await this.addCompendiumItem(e, i.uuid);
		if (!o) return null;
		let s = !i.itemId, { quantity: c } = o.system;
		if (!s && c > 1 && o.type !== "consumable") {
			let t = foundry.utils.mergeObject(o.toObject(), { system: {
				quantity: 1,
				equipped: !1
			} });
			await o.update({ "system.quantity": c - 1 }), [o] = await e.createEmbeddedDocuments("Item", [t]), s = !0;
		}
		let l = await a.applyEnchantment(r, o);
		return l ? (l.system?.collectRiders || await l.createRiderEnchantments({ dnd5e: {
			enchantmentProfile: r,
			activityId: n
		} }), o) : (i.itemId || await o.delete(), null);
	}
	async toggleEquipped(e) {
		return e.update({ "system.equipped": !e.system.equipped });
	}
	async toggleAttuned(e) {
		let { value: t, max: n } = e.actor.system.attributes.attunement ?? {};
		if (!e.system.attuned && t >= n) ui.notifications.warn(game.i18n.format("action-pack-enhanced.warning.attunement-max-reached", {
			name: e.actor.name,
			max: n
		}));
		else return e.update({ "system.attuned": !e.system.attuned });
	}
	async updateItemQuantity(e, t) {
		if (!e || !this._checkManageAccess()) return;
		let n = Math.max(0, Math.floor(Number(t) || 0));
		if (n !== e.system.quantity) return e.update({ "system.quantity": n });
	}
	async toggleSpellPrepared(e) {
		if (!e || e.type !== "spell" || !this._checkManageAccess() || e.system.method !== "spell" || e.system.prepared === 2) return;
		let t = e.system.prepared !== 1;
		if (t && e.system.level > 0) {
			let t = e.actor?.spellcastingClasses?.[e.system.classIdentifier], n = t?.spellcasting?.preparation;
			if (n?.max && n.value >= n.max) {
				ui.notifications.warn(game.i18n.format("action-pack-enhanced.warning.prepared-max-reached", {
					class: t.name,
					max: n.max
				}));
				return;
			}
		}
		return e.update({ "system.prepared": +!!t });
	}
	async deleteItem(e) {
		if (e && this._checkManageAccess() && await foundry.applications.api.DialogV2.confirm({
			classes: ["ape-dialog"],
			window: { title: game.i18n.localize("action-pack-enhanced.dialog.delete-item-title") },
			content: `<p>${game.i18n.format("action-pack-enhanced.dialog.delete-item-content", { name: e.name })}</p>`,
			modal: !0,
			rejectClose: !1,
			yes: {
				class: "ape-danger",
				icon: "fas fa-trash",
				label: game.i18n.localize("action-pack-enhanced.dialog.delete")
			},
			no: {
				icon: "fas fa-times",
				label: game.i18n.localize("action-pack-enhanced.dialog.cancel")
			}
		})) return e.delete();
	}
};
// scripts/settings.js
function Ut(e) {
	let { updateTray: t, updateTrayState: n, resetScroll: r } = e, i = !!game.modules.get("dnd5e-spellpoints")?.active;
	function a() {
		return game.settings.get("action-pack-enhanced", "tray-display") === "always";
	}
	game.settings.register("action-pack-enhanced", "tray-display", {
		name: "action-pack-enhanced.settings.tray-display",
		hint: "action-pack-enhanced.settings.tray-display-hint",
		scope: "client",
		config: !0,
		default: "auto",
		choices: {
			auto: "action-pack-enhanced.settings.tray-display-auto",
			toggle: "action-pack-enhanced.settings.tray-display-toggle",
			selected: "action-pack-enhanced.settings.tray-display-selected",
			always: "action-pack-enhanced.settings.tray-display-always"
		},
		type: String,
		onChange: () => {
			ui.controls.initialize(), n();
		}
	}), game.settings.register("action-pack-enhanced", "assume-default-character", {
		name: "action-pack-enhanced.settings.assume-default-character",
		hint: "action-pack-enhanced.settings.assume-default-character-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => n()
	}), game.settings.register("action-pack-enhanced", "icon-size", {
		name: "action-pack-enhanced.settings.icon-size",
		scope: "client",
		config: !0,
		default: "medium",
		choices: {
			small: "action-pack-enhanced.settings.icon-size-small",
			medium: "action-pack-enhanced.settings.icon-size-medium",
			large: "action-pack-enhanced.settings.icon-size-large"
		},
		type: String,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "tray-size", {
		name: "action-pack-enhanced.settings.tray-size",
		scope: "client",
		config: !0,
		default: "large",
		choices: {
			small: "action-pack-enhanced.settings.tray-size-small",
			medium: "action-pack-enhanced.settings.tray-size-medium",
			large: "action-pack-enhanced.settings.tray-size-large"
		},
		type: String,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-inspiration-animation", {
		name: "action-pack-enhanced.settings.show-inspiration-animation",
		hint: "action-pack-enhanced.settings.show-inspiration-animation-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-xp-info", {
		name: "action-pack-enhanced.settings.show-xp-info",
		hint: "action-pack-enhanced.settings.show-xp-info-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "header-collapsed", {
		scope: "client",
		config: !1,
		default: {},
		type: Object
	}), game.settings.register("action-pack-enhanced", "announced-version", {
		scope: "world",
		config: !1,
		default: "",
		type: String
	}), game.settings.register("action-pack-enhanced", "browser-sources", {
		scope: "client",
		config: !1,
		default: [],
		type: Array
	}), game.settings.register("action-pack-enhanced", "show-detailed-info", {
		name: "action-pack-enhanced.settings.show-detailed-info",
		hint: "action-pack-enhanced.settings.show-detailed-info-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-death-saves", {
		name: "action-pack-enhanced.settings.show-death-saves",
		hint: "action-pack-enhanced.settings.show-death-saves-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-spell-dots", {
		name: "action-pack-enhanced.settings.show-spell-dots",
		hint: "action-pack-enhanced.settings.show-spell-dots-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-spell-uses", {
		name: "action-pack-enhanced.settings.show-spell-uses",
		hint: "action-pack-enhanced.settings.show-spell-uses-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "spellPointsTextColor", {
		name: "action-pack-enhanced.settings.spell-points-text-color",
		hint: "action-pack-enhanced.settings.spell-points-text-color-hint",
		scope: "client",
		config: i,
		default: "white",
		choices: {
			aliceblue: "aliceblue",
			antiquewhite: "antiquewhite",
			aqua: "aqua",
			aquamarine: "aquamarine",
			azure: "azure",
			beige: "beige",
			bisque: "bisque",
			black: "black",
			blanchedalmond: "blanchedalmond",
			blue: "blue",
			blueviolet: "blueviolet",
			brown: "brown",
			burlywood: "burlywood",
			cadetblue: "cadetblue",
			chartreuse: "chartreuse",
			chocolate: "chocolate",
			coral: "coral",
			cornflowerblue: "cornflowerblue",
			cornsilk: "cornsilk",
			crimson: "crimson",
			cyan: "cyan",
			darkblue: "darkblue",
			darkcyan: "darkcyan",
			darkgoldenrod: "darkgoldenrod",
			darkgray: "darkgray",
			darkgreen: "darkgreen",
			darkgrey: "darkgrey",
			darkkhaki: "darkkhaki",
			darkmagenta: "darkmagenta",
			darkolivegreen: "darkolivegreen",
			darkorange: "darkorange",
			darkorchid: "darkorchid",
			darkred: "darkred",
			darksalmon: "darksalmon",
			darkseagreen: "darkseagreen",
			darkslateblue: "darkslateblue",
			darkslategray: "darkslategray",
			darkslategrey: "darkslategrey",
			darkturquoise: "darkturquoise",
			darkviolet: "darkviolet",
			deeppink: "deeppink",
			deepskyblue: "deepskyblue",
			dimgray: "dimgray",
			dimgrey: "dimgrey",
			dodgerblue: "dodgerblue",
			firebrick: "firebrick",
			floralwhite: "floralwhite",
			forestgreen: "forestgreen",
			fuchsia: "fuchsia",
			gainsboro: "gainsboro",
			ghostwhite: "ghostwhite",
			gold: "gold",
			goldenrod: "goldenrod",
			gray: "gray",
			green: "green",
			greenyellow: "greenyellow",
			hotpink: "hotpink",
			indianred: "indianred",
			indigo: "indigo",
			ivory: "ivory",
			khaki: "khaki",
			lavender: "lavender",
			lavenderblush: "lavenderblush",
			lawngreen: "lawngreen",
			lemonchiffon: "lemonchiffon",
			lightblue: "lightblue",
			lightcoral: "lightcoral",
			lightcyan: "lightcyan",
			lightgoldenrodyellow: "lightgoldenrodyellow",
			lightgray: "lightgray",
			lightgreen: "lightgreen",
			lightgrey: "lightgrey",
			lightpink: "lightpink",
			lightsalmon: "lightsalmon",
			lightseagreen: "lightseagreen",
			lightskyblue: "lightskyblue",
			lightslategray: "lightslategray",
			lightslategrey: "lightslategrey",
			lightsteelblue: "lightsteelblue",
			lightyellow: "lightyellow",
			lime: "lime",
			limegreen: "limegreen",
			linen: "linen",
			magenta: "magenta",
			maroon: "maroon",
			mediumaquamarine: "mediumaquamarine",
			mediumblue: "mediumblue",
			mediumorchid: "mediumorchid",
			mediumpurple: "mediumpurple",
			mediumseagreen: "mediumseagreen",
			mediumslateblue: "mediumslateblue",
			mediumspringgreen: "mediumspringgreen",
			mediumturquoise: "mediumturquoise",
			mediumvioletred: "mediumvioletred",
			midnightblue: "midnightblue",
			mintcream: "mintcream",
			mistyrose: "mistyrose",
			moccasin: "moccasin",
			navajowhite: "navajowhite",
			navy: "navy",
			oldlace: "oldlace",
			olive: "olive",
			olivedrab: "olivedrab",
			orange: "orange",
			orangered: "orangered",
			orchid: "orchid",
			palegoldenrod: "palegoldenrod",
			palegreen: "palegreen",
			palevioletred: "palevioletred",
			papayawhip: "papayawhip",
			peachpuff: "peachpuff",
			peru: "peru",
			pink: "pink",
			plum: "plum",
			powderblue: "powderblue",
			purple: "purple",
			rebeccapurple: "rebeccapurple",
			red: "red",
			rosybrown: "rosybrown",
			royalblue: "royalblue",
			saddlebrown: "saddlebrown",
			salmon: "salmon",
			sandybrown: "sandybrown",
			seagreen: "seagreen",
			seashell: "seashell",
			sienna: "sienna",
			silver: "silver",
			skyblue: "skyblue",
			slateblue: "slateblue",
			slategray: "slategray",
			slategrey: "slategrey",
			snow: "snow",
			springgreen: "springgreen",
			steelblue: "steelblue",
			tan: "tan",
			teal: "teal",
			thistle: "thistle",
			tomato: "tomato",
			turquoise: "turquoise",
			violet: "violet",
			wheat: "wheat",
			white: "white",
			whitesmoke: "whitesmoke",
			yellow: "yellow",
			yellowgreen: "yellowgreen"
		},
		type: String,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "spellPointsBarColorStart", {
		name: "action-pack-enhanced.settings.spell-points-bar-color-start",
		hint: "action-pack-enhanced.settings.spell-points-bar-color-start-hint",
		scope: "client",
		config: i,
		default: "black",
		choices: {
			aliceblue: "aliceblue",
			antiquewhite: "antiquewhite",
			aqua: "aqua",
			aquamarine: "aquamarine",
			azure: "azure",
			beige: "beige",
			bisque: "bisque",
			black: "black",
			blanchedalmond: "blanchedalmond",
			blue: "blue",
			blueviolet: "blueviolet",
			brown: "brown",
			burlywood: "burlywood",
			cadetblue: "cadetblue",
			chartreuse: "chartreuse",
			chocolate: "chocolate",
			coral: "coral",
			cornflowerblue: "cornflowerblue",
			cornsilk: "cornsilk",
			crimson: "crimson",
			cyan: "cyan",
			darkblue: "darkblue",
			darkcyan: "darkcyan",
			darkgoldenrod: "darkgoldenrod",
			darkgray: "darkgray",
			darkgreen: "darkgreen",
			darkgrey: "darkgrey",
			darkkhaki: "darkkhaki",
			darkmagenta: "darkmagenta",
			darkolivegreen: "darkolivegreen",
			darkorange: "darkorange",
			darkorchid: "darkorchid",
			darkred: "darkred",
			darksalmon: "darksalmon",
			darkseagreen: "darkseagreen",
			darkslateblue: "darkslateblue",
			darkslategray: "darkslategray",
			darkslategrey: "darkslategrey",
			darkturquoise: "darkturquoise",
			darkviolet: "darkviolet",
			deeppink: "deeppink",
			deepskyblue: "deepskyblue",
			dimgray: "dimgray",
			dimgrey: "dimgrey",
			dodgerblue: "dodgerblue",
			firebrick: "firebrick",
			floralwhite: "floralwhite",
			forestgreen: "forestgreen",
			fuchsia: "fuchsia",
			gainsboro: "gainsboro",
			ghostwhite: "ghostwhite",
			gold: "gold",
			goldenrod: "goldenrod",
			gray: "gray",
			green: "green",
			greenyellow: "greenyellow",
			hotpink: "hotpink",
			indianred: "indianred",
			indigo: "indigo",
			ivory: "ivory",
			khaki: "khaki",
			lavender: "lavender",
			lavenderblush: "lavenderblush",
			lawngreen: "lawngreen",
			lemonchiffon: "lemonchiffon",
			lightblue: "lightblue",
			lightcoral: "lightcoral",
			lightcyan: "lightcyan",
			lightgoldenrodyellow: "lightgoldenrodyellow",
			lightgray: "lightgray",
			lightgreen: "lightgreen",
			lightgrey: "lightgrey",
			lightpink: "lightpink",
			lightsalmon: "lightsalmon",
			lightseagreen: "lightseagreen",
			lightskyblue: "lightskyblue",
			lightslategray: "lightslategray",
			lightslategrey: "lightslategrey",
			lightsteelblue: "lightsteelblue",
			lightyellow: "lightyellow",
			lime: "lime",
			limegreen: "limegreen",
			linen: "linen",
			magenta: "magenta",
			maroon: "maroon",
			mediumaquamarine: "mediumaquamarine",
			mediumblue: "mediumblue",
			mediumorchid: "mediumorchid",
			mediumpurple: "mediumpurple",
			mediumseagreen: "mediumseagreen",
			mediumslateblue: "mediumslateblue",
			mediumspringgreen: "mediumspringgreen",
			mediumturquoise: "mediumturquoise",
			mediumvioletred: "mediumvioletred",
			midnightblue: "midnightblue",
			mintcream: "mintcream",
			mistyrose: "mistyrose",
			moccasin: "moccasin",
			navajowhite: "navajowhite",
			navy: "navy",
			oldlace: "oldlace",
			olive: "olive",
			olivedrab: "olivedrab",
			orange: "orange",
			orangered: "orangered",
			orchid: "orchid",
			palegoldenrod: "palegoldenrod",
			palegreen: "palegreen",
			palevioletred: "palevioletred",
			papayawhip: "papayawhip",
			peachpuff: "peachpuff",
			peru: "peru",
			pink: "pink",
			plum: "plum",
			powderblue: "powderblue",
			purple: "purple",
			rebeccapurple: "rebeccapurple",
			red: "red",
			rosybrown: "rosybrown",
			royalblue: "royalblue",
			saddlebrown: "saddlebrown",
			salmon: "salmon",
			sandybrown: "sandybrown",
			seagreen: "seagreen",
			seashell: "seashell",
			sienna: "sienna",
			silver: "silver",
			skyblue: "skyblue",
			slateblue: "slateblue",
			slategray: "slategray",
			slategrey: "slategrey",
			snow: "snow",
			springgreen: "springgreen",
			steelblue: "steelblue",
			tan: "tan",
			teal: "teal",
			thistle: "thistle",
			tomato: "tomato",
			turquoise: "turquoise",
			violet: "violet",
			wheat: "wheat",
			white: "white",
			whitesmoke: "whitesmoke",
			yellow: "yellow",
			yellowgreen: "yellowgreen"
		},
		type: String,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "spellPointsBarColorEnd", {
		name: "action-pack-enhanced.settings.spell-points-bar-color-end",
		hint: "action-pack-enhanced.settings.spell-points-bar-color-end-hint",
		scope: "client",
		config: i,
		default: "gray",
		choices: {
			aliceblue: "aliceblue",
			antiquewhite: "antiquewhite",
			aqua: "aqua",
			aquamarine: "aquamarine",
			azure: "azure",
			beige: "beige",
			bisque: "bisque",
			black: "black",
			blanchedalmond: "blanchedalmond",
			blue: "blue",
			blueviolet: "blueviolet",
			brown: "brown",
			burlywood: "burlywood",
			cadetblue: "cadetblue",
			chartreuse: "chartreuse",
			chocolate: "chocolate",
			coral: "coral",
			cornflowerblue: "cornflowerblue",
			cornsilk: "cornsilk",
			crimson: "crimson",
			cyan: "cyan",
			darkblue: "darkblue",
			darkcyan: "darkcyan",
			darkgoldenrod: "darkgoldenrod",
			darkgray: "darkgray",
			darkgreen: "darkgreen",
			darkgrey: "darkgrey",
			darkkhaki: "darkkhaki",
			darkmagenta: "darkmagenta",
			darkolivegreen: "darkolivegreen",
			darkorange: "darkorange",
			darkorchid: "darkorchid",
			darkred: "darkred",
			darksalmon: "darksalmon",
			darkseagreen: "darkseagreen",
			darkslateblue: "darkslateblue",
			darkslategray: "darkslategray",
			darkslategrey: "darkslategrey",
			darkturquoise: "darkturquoise",
			darkviolet: "darkviolet",
			deeppink: "deeppink",
			deepskyblue: "deepskyblue",
			dimgray: "dimgray",
			dimgrey: "dimgrey",
			dodgerblue: "dodgerblue",
			firebrick: "firebrick",
			floralwhite: "floralwhite",
			forestgreen: "forestgreen",
			fuchsia: "fuchsia",
			gainsboro: "gainsboro",
			ghostwhite: "ghostwhite",
			gold: "gold",
			goldenrod: "goldenrod",
			gray: "gray",
			green: "green",
			greenyellow: "greenyellow",
			hotpink: "hotpink",
			indianred: "indianred",
			indigo: "indigo",
			ivory: "ivory",
			khaki: "khaki",
			lavender: "lavender",
			lavenderblush: "lavenderblush",
			lawngreen: "lawngreen",
			lemonchiffon: "lemonchiffon",
			lightblue: "lightblue",
			lightcoral: "lightcoral",
			lightcyan: "lightcyan",
			lightgoldenrodyellow: "lightgoldenrodyellow",
			lightgray: "lightgray",
			lightgreen: "lightgreen",
			lightgrey: "lightgrey",
			lightpink: "lightpink",
			lightsalmon: "lightsalmon",
			lightseagreen: "lightseagreen",
			lightskyblue: "lightskyblue",
			lightslategray: "lightslategray",
			lightslategrey: "lightslategrey",
			lightsteelblue: "lightsteelblue",
			lightyellow: "lightyellow",
			lime: "lime",
			limegreen: "limegreen",
			linen: "linen",
			magenta: "magenta",
			maroon: "maroon",
			mediumaquamarine: "mediumaquamarine",
			mediumblue: "mediumblue",
			mediumorchid: "mediumorchid",
			mediumpurple: "mediumpurple",
			mediumseagreen: "mediumseagreen",
			mediumslateblue: "mediumslateblue",
			mediumspringgreen: "mediumspringgreen",
			mediumturquoise: "mediumturquoise",
			mediumvioletred: "mediumvioletred",
			midnightblue: "midnightblue",
			mintcream: "mintcream",
			mistyrose: "mistyrose",
			moccasin: "moccasin",
			navajowhite: "navajowhite",
			navy: "navy",
			oldlace: "oldlace",
			olive: "olive",
			olivedrab: "olivedrab",
			orange: "orange",
			orangered: "orangered",
			orchid: "orchid",
			palegoldenrod: "palegoldenrod",
			palegreen: "palegreen",
			palevioletred: "palevioletred",
			papayawhip: "papayawhip",
			peachpuff: "peachpuff",
			peru: "peru",
			pink: "pink",
			plum: "plum",
			powderblue: "powderblue",
			purple: "purple",
			rebeccapurple: "rebeccapurple",
			red: "red",
			rosybrown: "rosybrown",
			royalblue: "royalblue",
			saddlebrown: "saddlebrown",
			salmon: "salmon",
			sandybrown: "sandybrown",
			seagreen: "seagreen",
			seashell: "seashell",
			sienna: "sienna",
			silver: "silver",
			skyblue: "skyblue",
			slateblue: "slateblue",
			slategray: "slategray",
			slategrey: "slategrey",
			snow: "snow",
			springgreen: "springgreen",
			steelblue: "steelblue",
			tan: "tan",
			teal: "teal",
			thistle: "thistle",
			tomato: "tomato",
			turquoise: "turquoise",
			violet: "violet",
			wheat: "wheat",
			white: "white",
			whitesmoke: "whitesmoke",
			yellow: "yellow",
			yellowgreen: "yellowgreen"
		},
		type: String,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-no-uses", {
		name: "action-pack-enhanced.settings.show-no-uses",
		hint: "action-pack-enhanced.settings.show-no-uses-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "sort-alphabetic", {
		name: "action-pack-enhanced.settings.sort-alphabetic",
		hint: "action-pack-enhanced.settings.sort-alphabetic-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-unprepared-cantrips", {
		name: "action-pack-enhanced.settings.show-unprepared-cantrips",
		hint: "action-pack-enhanced.settings.show-unprepared-cantrips-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-unprepared-spells", {
		name: "action-pack-enhanced.settings.show-unprepared-spells",
		hint: "action-pack-enhanced.settings.show-unprepared-spells-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "show-weapon-mastery", {
		name: "action-pack-enhanced.settings.show-weapon-mastery",
		hint: "action-pack-enhanced.settings.show-weapon-mastery-hint",
		scope: "client",
		config: !0,
		default: !1,
		type: Boolean,
		onChange: () => t()
	}), game.settings.register("action-pack-enhanced", "use-control-button", {
		name: "action-pack-enhanced.settings.use-control-button",
		hint: "action-pack-enhanced.settings.use-control-button-hint",
		scope: "client",
		config: !0,
		default: !0,
		type: Boolean,
		onChange: () => window.location.reload()
	}), game.settings.register("action-pack-enhanced", "patreon-auth-data", {
		scope: "client",
		config: !1,
		default: null,
		type: Object
	}), game.settings.register("action-pack-enhanced", "patreon-gm-entitlement", {
		scope: "world",
		config: !1,
		default: null,
		type: Object
	}), game.settings.register("action-pack-enhanced", "usageTelemetry", {
		name: "action-pack-enhanced.settings.usage-telemetry",
		hint: "action-pack-enhanced.settings.usage-telemetry-hint",
		scope: "world",
		config: !0,
		default: !0,
		type: Boolean
	}), game.settings.register("action-pack-enhanced", "instanceId", {
		scope: "world",
		config: !1,
		default: "",
		type: String
	}), game.keybindings.register("action-pack-enhanced", "toggle-tray", {
		name: "action-pack-enhanced.keybindings.toggle-tray",
		editable: [{
			key: "KeyE",
			modifiers: []
		}],
		onDown: (e) => {
			a() || $("#ape-app").toggleClass("is-open");
		}
	});
}
// scripts/version-check.js
var V = "action-pack-enhanced", Wt = "https://www.dungeonsandderps.com/foundry-modules/update-check.php?module=action-pack-enhanced", Gt = 5e3, Kt = "https://github.com/averagejoe77/action-pack-enhanced/blob/main/CHANGELOG.md", H = new class {
	constructor() {
		this.installedVersion = null, this.latestVersion = null, this.hasUpdate = !1, this.checked = !1;
	}
	async check() {
		if (this.checked) return;
		this.checked = !0;
		let e = game.modules.get(V);
		if (this.installedVersion = e?.version ?? null, this.installedVersion) try {
			let e = await fetch(Wt, {
				cache: "no-store",
				signal: AbortSignal.timeout(Gt)
			});
			if (!e.ok) return;
			let t = await e.json();
			if (this.latestVersion = t.version ?? null, !this.latestVersion) return;
			this.hasUpdate = foundry.utils.isNewerVersion(this.latestVersion, this.installedVersion);
		} catch (e) {
			console.warn(`${V} | version check failed`, e);
		}
	}
	async announce() {
		if (!this.hasUpdate || !game.user.can("SETTINGS_MODIFY") || game.settings.get(V, "announced-version") === this.latestVersion) return;
		let e = (e, t) => foundry.utils.escapeHTML(game.i18n.format(`${V}.version.${e}`, t));
		try {
			await game.settings.set(V, "announced-version", this.latestVersion), await ChatMessage.implementation.create({
				speaker: { alias: game.modules.get(V).title },
				whisper: game.users.filter((e) => e.isGM).map((e) => e.id),
				content: `
                    <div class="ape-update-card">
                        <h3>${e("update-title")}</h3>
                        <p class="ape-update-versions">
                            <span>v${foundry.utils.escapeHTML(this.installedVersion)}</span>
                            <i class="fas fa-arrow-right" inert></i>
                            <strong>v${foundry.utils.escapeHTML(this.latestVersion)}</strong>
                        </p>
                        <p>${e("update-hint")}</p>
                        <a class="ape-update-link" href="${Kt}" target="_blank" rel="noopener">${e("whats-new")}</a>
                    </div>`
			});
		} catch (e) {
			console.warn(`${V} | could not announce the new version`, e);
		}
	}
}(), U = "action-pack-enhanced", qt = "https://www.dungeonsandderps.com/foundry-modules/analytics/usage-ping.php", Jt = 18e5, Yt = 1, Xt = [
	"vtt.dungeonsandderps.com",
	"vtt.mondarth.com",
	"vtt-dev.mondarth.com"
], Zt = null;
function Qt() {
	if (Xt.includes(window.location.hostname.toLowerCase())) return !1;
	try {
		return game.settings.get(U, "usageTelemetry") === !0;
	} catch {
		return !1;
	}
}
function $t(e, t) {
	return JSON.stringify({
		v: Yt,
		id: t,
		module_id: U,
		event: e,
		module: game.modules.get(U)?.version ?? "unknown",
		foundry: game.version ?? "unknown",
		generation: game.release?.generation ?? null,
		system: game.system ? `${game.system.id}@${game.system.version}` : "unknown",
		language: game.i18n?.lang ?? "unknown"
	});
}
function en(e, t) {
	try {
		let n = new Blob([$t(e, t)], { type: "text/plain" });
		navigator.sendBeacon(qt, n);
	} catch (e) {
		console.debug("Action Pack Enhanced | Telemetry beacon skipped.", e);
	}
}
async function tn() {
	let e = game.settings.get(U, "instanceId");
	return e || (e = foundry.utils.randomID(16), await game.settings.set(U, "instanceId", e)), e;
}
function nn() {
	Hooks.once("ready", async () => {
		if (!Qt() || game.users.activeGM !== game.user) return;
		let e = await tn();
		en("session-start", e), Zt = window.setInterval(() => {
			Qt() && en("heartbeat", e);
		}, Jt), window.addEventListener("pagehide", () => {
			Zt && window.clearInterval(Zt), Qt() && en("session-end", e);
		}, { once: !0 });
	});
}
// scripts/target-picker.js
var rn = (e) => game.i18n.localize(`action-pack-enhanced.targeting.${e}`), W = null, an = null;
function on(e) {
	let t = (canvas.tokens?.placeables ?? []).filter((t) => t.visible && !t.isPreview && !t.document.isSecret && t.bounds.contains(e.x, e.y));
	return t.sort((e, t) => e.bounds.width * e.bounds.height - t.bounds.width * t.bounds.height || (t.document.elevation ?? 0) - (e.document.elevation ?? 0) || (t.document.sort ?? 0) - (e.document.sort ?? 0)), t[0] ?? null;
}
function sn(e) {
	return e.target?.id !== "board" || !canvas.ready ? null : on(canvas.canvasCoordinatesFromClient({
		x: e.clientX,
		y: e.clientY
	}));
}
function cn(e, { showName: t = !0 } = {}) {
	if (!e) {
		W?.remove(), W = null;
		return;
	}
	W || (W = document.createElement("div"), W.id = "ape-target-preview", W.append(document.createElement("span")), document.body.append(W));
	let { x: n, y: r, width: i, height: a } = e.bounds, o = canvas.clientCoordinatesFromCanvas({
		x: n,
		y: r
	}), s = canvas.clientCoordinatesFromCanvas({
		x: n + i,
		y: r + a
	});
	Object.assign(W.style, {
		left: `${o.x}px`,
		top: `${o.y}px`,
		width: `${s.x - o.x}px`,
		height: `${s.y - o.y}px`
	});
	let c = t && (e.document.isOwner || [CONST.TOKEN_DISPLAY_MODES.HOVER, CONST.TOKEN_DISPLAY_MODES.ALWAYS].includes(e.document.displayName));
	W.firstChild.textContent = c ? e.document.name : "";
}
var ln = class {
	constructor(e, { max: t, canExceed: n, token: r, onUse: i }) {
		Object.assign(this, {
			item: e,
			max: t,
			canExceed: n,
			onUse: i
		}), this.previous = [...game.user.targets].map((e) => e.id), (!r || game.user.targets.has(r)) && (n || game.user.targets.size <= t) || canvas.tokens.setTargets(r ? [r.id] : []), this.element = document.createElement("div"), this.element.id = "ape-target-picker", document.body.append(this.element), this.abort = new AbortController();
		let a = (e, t) => window.addEventListener(e, t, {
			capture: !0,
			signal: this.abort.signal
		});
		a("pointerdown", (e) => this._onPointerDown(e)), a("pointermove", (e) => cn(sn(e), { showName: !1 })), a("keydown", (e) => this._onKeyDown(e)), this.hooks = [["targetToken", Hooks.on("targetToken", () => this.render())], ["canvasTearDown", Hooks.on("canvasTearDown", () => this.close())]], this.render();
	}
	_onPointerDown(e) {
		if (e.button !== 0 || e.target?.id !== "board") return;
		e.preventDefault(), e.stopImmediatePropagation();
		let t = sn(e);
		if (!t) return;
		let n = game.user.targets;
		if (this.max === 1 && !this.canExceed) return canvas.tokens.setTargets([t.id]), this.use();
		n.has(t) ? canvas.tokens.setTargets([t.id], { mode: "release" }) : (this.canExceed || n.size < this.max) && canvas.tokens.setTargets([t.id], { mode: "acquire" }), this.render();
	}
	_onKeyDown(e) {
		e.target?.closest?.("input, textarea, select, [contenteditable], prose-mirror") || (e.key === "Enter" || e.key === "Escape") && (e.preventDefault(), e.stopImmediatePropagation(), e.key === "Enter" ? this.use() : this.cancel());
	}
	use() {
		this.close(), this.onUse();
	}
	cancel() {
		this.close(), canvas.tokens.setTargets(this.previous);
	}
	close() {
		this.abort.abort(), this.hooks.forEach(([e, t]) => Hooks.off(e, t)), this.element.remove(), cn(null), an === this && (an = null);
	}
	render() {
		let e = game.user.targets.size, t = this.max === 1 && !this.canExceed, n = Number.isFinite(this.max) ? ` / ${this.max}` : "";
		et(O`
            <img src="${this.item.img}" alt="">
            <div class="ape-picker-text">
                <b>${this.item.name}</b>
                <span>${rn(t ? "pick-one" : "pick-several")}</span>
                ${this.canExceed && e > this.max ? O`<span class="ape-picker-over">${rn("needs-higher-slot")}</span>` : A}
            </div>
            ${t ? A : O`<b class="ape-picker-count ${e > this.max ? "is-over" : ""}" title="${rn("targets")}"><i class="fas fa-bullseye"></i> ${e}${n}</b>`}
            <button type="button" class="ape-button active" title="Enter" @click="${() => this.use()}">${rn(e ? "use" : "use-without")}</button>
            <button type="button" class="ape-button" title="Esc" @click="${() => this.cancel()}">${game.i18n.localize("Cancel")}</button>
        `, this.element);
	}
};
function un(e, t) {
	an?.cancel(), an = new ln(e, t);
}
// scripts/drag-target.js
var dn = "ActionPackItem", fn = null;
function pn(e, t) {
	e.stopPropagation(), e.dataTransfer.setData("text/plain", JSON.stringify({
		type: dn,
		uuid: t.uuid,
		actionPack: !0
	}));
	let n = e.currentTarget.querySelector(".ape-item-icon");
	n && e.dataTransfer.setDragImage(n, n.offsetWidth / 2, n.offsetHeight / 2), fn = t;
}
function mn() {
	fn = null, cn(null);
}
var hn = {
	"magic-missile": (e) => e.system.level + 2,
	"scorching-ray": (e) => e.system.level + 1,
	"eldritch-blast": (e) => {
		let t = e.actor?.system.details?.level || e.actor?.system.details?.cr || 1;
		return 1 + [
			5,
			11,
			17
		].filter((e) => t >= e).length;
	}
};
function gn(e, t) {
	let n = e.system.level;
	return e.type !== "spell" || !n || ![e, ...t].some((t) => {
		let n = t === e ? e._source?.system?.target : t._source?.target;
		return /@(item\.level|scaling)/.test(n?.affects?.count ?? "");
	}) && !hn[e.system.identifier] ? !1 : Object.values(e.actor?.system.spells ?? {}).some((e) => e.value > 0 && e.level > n);
}
function _n(e) {
	let t = Array.from(e.system?.activities ?? []).filter((e) => e.canUse !== !1), n = (e) => e.target?.affects?.type === "self" || e.range?.units === "self" && !e.target?.affects?.type && !e.target?.template?.type, r = t.map((e) => Number(e.target?.affects?.count)).filter((e) => e > 0), i = t[0], a = !!i && !n(i) && !i.target?.affects?.count && !i.target?.template?.type, o = !!i?.target?.affects?.type, s = e.type === "spell", c = s ? hn[e.system.identifier]?.(e) : null, l = !c && a && (o || s && [
		"attack",
		"save",
		"damage",
		"heal"
	].includes(i.type)), u = c ?? (l ? 1e400 : Math.max(1, ...r)), d = Number.isFinite(u) && gn(e, t);
	return {
		self: t.length > 0 && t.every(n),
		area: t.some((e) => !!e.target?.template?.type),
		max: u,
		canExceed: d,
		pick: d || u > 1 && (Number.isFinite(u) || s)
	};
}
function vn(e, t, n, r) {
	if (t.type !== "ActionPackItem" || !t.uuid) return;
	mn();
	let i = fromUuidSync(t.uuid);
	if (!i) return ui.notifications.warn(game.i18n.localize("action-pack-enhanced.warning.item-not-found")), !1;
	let { self: a, area: o, max: s, canExceed: c, pick: l } = _n(i), u = () => r.rollItem(i, n);
	if (a) return u(), !1;
	let d = on(t);
	if (!o && (l || !d)) return un(i, {
		max: s,
		canExceed: c,
		token: d,
		onUse: u
	}), !1;
	let { targets: f } = game.user;
	return d && (!f.has(d) || f.size > s) && e.tokens.setTargets([d.id], { mode: f.size < s ? "acquire" : "replace" }), u(), !1;
}
function yn(e) {
	fn && cn(_n(fn).self ? null : sn(e));
}
function bn(e) {
	document.addEventListener("dragstart", mn, { capture: !0 }), document.addEventListener("dragover", yn), document.addEventListener("dragend", mn), Hooks.on("dropCanvasData", (t, n, r) => vn(t, n, r, e()));
}
// scripts/token-highlight.js
var xn = 0xffe27a, Sn = null, G = /* @__PURE__ */ new Map();
function Cn(e) {
	let t = G.get(e);
	(!t || t.destroyed) && (t = new PIXI.Graphics(), t.eventMode = "none", G.set(e, e.addChildAt(t, 0)));
	let n = canvas.dimensions.uiScale ?? 1, r = (r, i, a) => {
		t.lineStyle({
			width: r * n,
			color: i,
			alpha: a,
			alignment: 1,
			join: PIXI.LINE_JOIN.MITER
		}), t.drawShape(e.shape);
	};
	t.clear(), r(11, 0, .9), r(5, xn, 1);
}
function wn(e) {
	Sn = e;
	let t = e ? canvas.tokens?.controlled.filter((t) => t.actor === e) ?? [] : [];
	for (let [e, n] of G) t.includes(e) || (n.destroyed || n.destroy(), G.delete(e));
	for (let e of t) e.shape && Cn(e);
}
function Tn() {
	Hooks.on("refreshToken", (e, t) => {
		Sn && e.actor === Sn && e.controlled && e.shape && (t.refreshShape || !G.has(e) || G.get(e).destroyed) && Cn(e);
	});
}
// scripts/rest-masteries.js
var En = "action-pack-enhanced.masteries", Dn = /* @__PURE__ */ new Set(), On = Promise.resolve();
function kn(e, t) {
	Dn.has(t.uuid) || (Dn.add(t.uuid), On = On.then(() => e.promptMasterySelection(t)).catch((e) => console.error("action-pack-enhanced | Could not update weapon masteries", e)).finally(() => Dn.delete(t.uuid)));
}
function An(e) {
	let t = game.users.filter((e) => e.active && !e.isGM);
	return t.find((t) => t.character?.uuid === e.uuid) ?? t.find((t) => e.testUserPermission(t, "OWNER"));
}
function jn(e) {
	CONFIG.queries[En] = async ({ uuid: t }) => {
		let r = await fromUuid(t);
		return !r?.isOwner || !n(r) ? !1 : (kn(e(), r), !0);
	}, Hooks.on("dnd5e.restCompleted", async (t, r) => {
		if (r.type !== "long" || !n(t)) return;
		let i = game.user.isGM ? An(t) : null;
		if (i) try {
			if (await i.query(En, { uuid: t.uuid }, { timeout: 1e4 })) return;
		} catch (e) {
			console.warn(`action-pack-enhanced | Could not ask ${i.name} for weapon masteries`, e);
		}
		kn(e(), t);
	});
}
// node_modules/lit-html/directives/keyed.js
var Mn = rt(class extends it {
	constructor() {
		super(...arguments), this.key = A;
	}
	render(e, t) {
		return this.key = e, t;
	}
	update(e, [t, n]) {
		return t !== this.key && (lt(e), this.key = t), n;
	}
}), Nn = [{
	name: "Elf",
	type: "Elf Lineage",
	values: [
		"Drow",
		"High",
		"Wood"
	]
}, {
	name: "Tiefling",
	type: "Fiendish Legacy",
	values: [
		"Abyssal",
		"Chthonic",
		"Infernal"
	]
}], K = (e) => game.i18n.localize(`action-pack-enhanced.${e}`), Pn = class extends P {
	static properties = {
		item: {
			type: Object,
			hasChanged: () => !0
		},
		uses: { type: Object },
		api: { type: Object },
		masteryIds: { type: Array },
		expanded: {
			type: Boolean,
			state: !0
		},
		description: {
			type: Object,
			state: !0
		},
		showWeaponMastery: { type: Boolean },
		traySize: { type: String },
		manage: { type: Boolean }
	};
	createRenderRoot() {
		return this;
	}
	_onRoll(e) {
		e.preventDefault(), e.stopPropagation(), this.api.rollItem(this.item, e);
	}
	_onChoose(e) {
		e.preventDefault(), e.stopPropagation(), this.api.rollItem(this.item, e, { choose: !0 });
	}
	_onRecharge(e) {
		e.stopPropagation(), this.api.rollRecharge(this.item);
	}
	async _onToggleExpand() {
		this.expanded = !this.expanded, this.expanded && !this.description && (this.description = await this.api.getItemDescription(this.item));
	}
	_onKey(e, t) {
		(e.key === "Enter" || e.key === " ") && (e.preventDefault(), e.stopPropagation(), t.call(this, e));
	}
	_onEquip(e) {
		e.stopPropagation(), this.item.update({ "system.equipped": !0 });
	}
	_getMastery() {
		if (!this.showWeaponMastery || this.item.type !== "weapon") return null;
		let e = this.item.system.mastery;
		if (!e) return null;
		let t = this.item.system.type?.baseItem, n = new Set(this.masteryIds || []);
		return {
			label: K(`masteries.${e}`),
			active: !!t && n.has(t)
		};
	}
	_getAmmo() {
		let e = this.item.system;
		if (this.item.type !== "weapon" || !e.ammunition?.type) return null;
		let t = (e.ammunitionOptions ?? []).reduce((e, t) => e + (t.item.system.quantity || 0), 0), n = CONFIG.DND5E.consumableTypes?.ammo?.subtypes?.[e.ammunition.type];
		return `${n ? game.i18n.localize(n) : e.ammunition.type}: ${t}`;
	}
	render() {
		if (!this.item) return A;
		let e = this.item, n = e.system, i = e.type === "spell", a = this.traySize === "large", o = this.traySize === "small", u = n.rarity || "", d = t(e), f = [];
		d.has("bonus") && f.push(K("tag.bonus")), d.has("reaction") && f.push(K("tag.reaction"));
		let p = [];
		n.properties?.has("ritual") && p.push(K("tag.ritual")), n.properties?.has("concentration") && p.push(K("tag.concentration"));
		let m = this._getMastery(), h = this._getAmmo(), g = [];
		a || g.push(...f, ...p, m?.active ? m.label : null), o || g.push(l(e)), h && g.push(h);
		let ee = g.filter(Boolean).join(", "), te = i && n.prepared === 0, _ = te && c(e, s(e.actor)), ne = te && !_ && !this.manage, re = this.uses && (!i || n.method === "innate"), ie = e.type === "equipment" && (n.identified && n.identifier === "shield" || e.name.includes("Shield")), ae = (e.type === "weapon" || ie) && !n.equipped && e.name !== "Unarmed Strike", oe = n.quantity !== void 0, v = i && n.method === "spell" && n.prepared !== 2, y = (["weapon", "equipment"].includes(e.type) || !!n.attunement) && e.name !== "Unarmed Strike", se = this.manage && (a ? y : oe || o && v), ce = game.i18n.format("action-pack-enhanced.ui.use-item", { item: e.name });
		return O`
            <div class="ape-item-row ${ne ? "is-dimmed" : ""} ${se ? "is-stacked" : ""}"
                    draggable="true"
                    title="${ne ? K("flag.unprepared-title") : ""}"
                    @dragstart="${(t) => pn(t, e)}"
                    @dragend="${mn}">
                <div class="ape-item-icon ${u}" role="button" tabindex="0"
                        title="${ce}. ${K("drag-to-target")}${r(e).length > 1 ? `. ${K("ui.choose-activity")}` : ""}" aria-label="${ce}"
                        @click="${this._onRoll}"
                        @contextmenu="${this._onChoose}"
                        @keydown="${(e) => this._onKey(e, this._onRoll)}">
                    <img src="${e.img}" alt="" draggable="false">
                    <i class="fas fa-dice-d20"></i>
                </div>
                <div class="ape-item-name" role="button" tabindex="0" aria-expanded="${this.expanded ? "true" : "false"}"
                        @click="${this._onToggleExpand}"
                        @keydown="${(e) => this._onKey(e, this._onToggleExpand)}">
                    <span class="ape-item-title ${u}" title="${e.name}">${e.name}</span>
                    ${ee ? O`<span class="ape-item-sub">${ee}</span>` : A}
                </div>
                ${this.manage ? this._renderManage({
			hasQuantity: oe,
			canToggleEquipped: y,
			canTogglePrepared: v,
			isUnprepared: te,
			isRitualAdept: _
		}) : O`
                    ${a && p.length ? O`<span class="ape-item-flags">${p.join(", ")}</span>` : A}
                    ${a ? f.map((e) => O`<span class="ape-tag">${e}</span>`) : A}
                    ${a && m ? O`<span class="ape-tag ${m.active ? "" : "is-inactive"}">${m.label}</span>` : A}
                    ${e.hasRecharge ? this._renderRecharge() : A}
                    ${re ? O`<span class="ape-item-uses">${this.uses.available}${this.uses.maximum ? `/${this.uses.maximum}` : ""}</span>` : A}
                    ${ae ? O`<button type="button" class="ape-button" title="${K("flag.unequipped-title")}" @click="${this._onEquip}">${K("flag.unequipped")}</button>` : A}
                `}
            </div>
            ${this.expanded ? O`
                <div class="ape-item-summary">
                    ${this._renderItemDetails()}
                    ${this.description ? O`<div>${ht(this.description.description)}</div>` : O`<i class="fas fa-spinner fa-spin"></i>`}
                    <div class="ape-item-properties">${this._renderItemProperties()}</div>
                </div>
            ` : A}
        `;
	}
	_renderRecharge() {
		if (!this.item.isOnCooldown) return O`<span class="ape-item-uses"><i class="fas fa-bolt"></i></span>`;
		let e = this.item.system.uses?.recovery?.find((e) => e.period === "recharge")?.formula;
		return O`<button type="button" class="ape-button" @click="${this._onRecharge}"><i class="fas fa-dice-six"></i> ${e}+</button>`;
	}
	_renderManage({ hasQuantity: e, canToggleEquipped: t, canTogglePrepared: n, isUnprepared: r, isRitualAdept: i }) {
		let { equipped: a, attuned: o, attunement: s } = this.item.system, c = (e, t, n, r) => O`
            <button type="button" class="ape-button ape-toggle ${e ? "is-on" : ""}" aria-pressed="${!!e}" @click="${r}">
                ${game.i18n.localize(e ? t : n)}
            </button>
        `, l = this.item.system.quantity, u = r ? i ? "manage.ritual-adept-toggle-title" : "manage.unprepared-toggle-title" : "manage.prepared-title", d = O`
            ${e ? O`
                <span class="ape-item-quantity" title="${K("manage.quantity-title")}">
                    <button type="button" class="ape-button" aria-label="-1" ?disabled="${l <= 0}" @click="${() => this.api.updateItemQuantity(this.item, l - 1)}">−</button>
                    <input type="text" inputmode="numeric" aria-label="${K("manage.quantity-title")}" .value="${String(l)}"
                        @keydown="${(e) => {
			e.key === "Enter" && e.currentTarget.blur();
		}}"
                        @change="${(e) => this.api.updateItemQuantity(this.item, parseInt(e.target.value))}">
                    <button type="button" class="ape-button" aria-label="+1" @click="${() => this.api.updateItemQuantity(this.item, l + 1)}">+</button>
                </span>
            ` : A}
            ${t ? c(a, "DND5E.Equipped", "DND5E.ContextMenuActionEquip", () => this.api.toggleEquipped(this.item)) : A}
            ${t && s ? c(o, "DND5E.Attuned", "DND5E.ContextMenuActionAttune", () => this.api.toggleAttuned(this.item)) : A}
            ${n ? O`
                <button type="button" class="ape-button ape-toggle ${r ? "" : "is-on"}" aria-pressed="${!r}"
                        title="${K(u)}" @click="${() => this.api.toggleSpellPrepared(this.item)}">
                    ${K(r ? "ui.prepare" : "manage.prepared-title")}
                </button>
            ` : A}
        `;
		return O`
            ${e || t || n ? O`<div class="ape-item-controls">${d}</div>` : A}
            <button type="button" class="ape-icon-button ape-delete" title="${K("manage.delete-item-title")}" aria-label="${K("manage.delete-item-title")}"
                    @click="${() => this.api.deleteItem(this.item)}">
                <i class="fas fa-trash"></i>
            </button>
        `;
	}
	_renderItemDetails() {
		let e = this.item, t = f(e), n = e.type === "spell" && e.getFlag("dnd5e", "advancementOrigin") ? this._getItemSource(e, e.actor) : null;
		return O`
            ${n ? O`<p><strong>Source:</strong> ${n.name} (${n.type})</p>` : A}
            ${t.school ? O`<p><strong>School:</strong> ${t.school}</p>` : A}
            ${t.castingTime ? O`<p><strong>Casting Time:</strong> ${t.castingTime}</p>` : A}
            ${t.range ? O`<p><strong>Range:</strong> ${t.range}</p>` : A}
            ${t.duration ? O`<p><strong>Duration:</strong> ${t.duration}</p>` : A}
            ${t.materials ? O`<p><strong>Materials:</strong> ${t.materials}</p>` : A}
        `;
	}
	_renderItemProperties() {
		let e = this.item.labels ?? {}, t = e.damageTypes ? e.damageTypes.split(",").map((e) => e.trim()) : [], n = (e.properties ?? []).map((e) => e.label).sort((e, t) => e.toLowerCase().localeCompare(t.toLowerCase()));
		return [...t, ...n].map((e) => O`<span class="ape-tag">${e}</span>`);
	}
	_getItemSource(e, t) {
		let n = e.flags?.dnd5e?.advancementOrigin;
		if (!n) return null;
		let r = t.items.get(n.split(".")[0]);
		if (r?.type === "feat") return {
			name: r.name,
			type: r.system.type.label
		};
		if (r?.type === "race") {
			let [e, t] = r.name.split(", "), n = Nn.find((n) => n.name === e && n.values.includes(t));
			return {
				name: e,
				type: n ? `${t} ${n.type}` : "Species Trait"
			};
		}
		return null;
	}
};
customElements.define("ape-item", Pn);
// scripts/components/ape-section.js
function Fn(e, t) {
	return !t || e.item.name.toLowerCase().includes(t);
}
function In(e, t) {
	return O`
        <div class="ape-items">
            ${pt(t, (e) => e.item.uuid, (t) => O`
                <ape-item class="ape-item"
                    data-item-uuid="${t.item.uuid}"
                    .item="${t.item}"
                    .uses="${t.uses}"
                    .api="${e.api}"
                    .masteryIds="${e.actor?.system?.traits?.weaponProf?.mastery?.value}"
                    .showWeaponMastery="${e.showWeaponMastery}"
                    .traySize="${e.traySize}"
                    .manage="${e.manage}">
                </ape-item>
            `)}
        </div>
    `;
}
var Ln = class extends P {
	static properties = {
		title: { type: String },
		uses: { type: Object },
		items: { type: Array },
		weaponSets: { type: Array },
		groups: { type: Object },
		sectionId: { type: String },
		closedGroups: { type: Object },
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
	_onDrop(e, t, n) {
		e.preventDefault(), e.stopPropagation();
		let r;
		try {
			r = JSON.parse(e.dataTransfer.getData("text/plain"));
		} catch {
			return;
		}
		r.uuid && this.api.setWeaponSetItem(this.actor, t, n, r.uuid, r.rarity);
	}
	_onClear(e, t, n) {
		e.preventDefault(), this.api.clearWeaponSetItem(this.actor, t, n);
	}
	_renderWeaponSlot(e, t, n) {
		let r = e[t];
		return O`
            <span class="ape-weapon-slot ${r ? `filled ${r.rarity ?? ""}` : ""}"
                    title="${r?.name ?? ""}"
                    @drop="${(n) => this._onDrop(n, e.index, t)}"
                    @dragover="${(e) => e.preventDefault()}"
                    @contextmenu="${(n) => this._onClear(n, e.index, t)}">
                ${r ? O`<img src="${r.img}" alt="${r.name}" draggable="false">` : O`<i class="fas ${n}"></i>`}
            </span>
        `;
	}
	_renderWeaponSets() {
		return !this.weaponSets || this.filter ? A : O`
            <div class="ape-weapon-sets">
                ${this.weaponSets.map((e) => O`
                    <div class="ape-weapon-set ${e.active ? "active" : ""}" @click="${() => this.api.equipWeaponSet(this.actor, e.index)}">
                        ${this._renderWeaponSlot(e, "main", "fa-sword")}
                        ${this._renderWeaponSlot(e, "off", "fa-shield")}
                    </div>
                `)}
            </div>
        `;
	}
	_renderUses() {
		if (!this.uses?.maximum || this.filter) return A;
		let e = (e) => game.settings.get("action-pack-enhanced", e), t = Math.min(100, Math.max(0, this.uses.available / this.uses.maximum * 100));
		return O`
            <div class="ape-section-uses" style="--ape-points-text: ${e("spellPointsTextColor")}; --ape-points-start: ${e("spellPointsBarColorStart")}; --ape-points-end: ${e("spellPointsBarColorEnd")}">
                <div class="ape-section-uses-bar" style="width: ${t}%"></div>
                <span>${this.uses.available} / ${this.uses.maximum}</span>
            </div>
        `;
	}
	render() {
		let e = (this.items ?? []).filter((e) => Fn(e, this.filter)), t = Object.entries(this.groups ?? {});
		return this.filter && !e.length && !t.some(([, e]) => e.items?.some((e) => Fn(e, this.filter))) ? A : O`
            ${this.title ? O`<h3 class="ape-section-title">${game.i18n.localize(this.title)}</h3>` : A}
            ${this._renderUses()}
            ${this._renderWeaponSets()}
            ${e.length ? In(this, e) : A}
            ${pt(t, ([e]) => e, ([e, t]) => O`
                <ape-group
                    class="ape-group"
                    .group="${t}"
                    .groupName="${e}"
                    .isOpen="${!this.closedGroups?.has(e)}"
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
};
customElements.define("ape-section", Ln);
var Rn = class extends P {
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
		super(), this.isOpen = !0, this.showCost = !!game.modules.get("dnd5e-spellpoints")?.active;
	}
	createRenderRoot() {
		return this;
	}
	_toggle() {
		this.dispatchEvent(new CustomEvent("ape-group-toggle", {
			detail: this.groupName,
			bubbles: !0
		}));
	}
	render() {
		if (!this.group) return A;
		let { uses: e, title: t, cost: n } = this.group, r = (this.group.items ?? []).filter((e) => Fn(e, this.filter)), i = !!e?.maximum;
		if (!r.length && (!i || this.filter)) return A;
		let a = this.isOpen || !!this.filter;
		return O`
            <div class="ape-group-header">
                <button type="button" class="ape-group-title" aria-expanded="${a}" @click="${this._toggle}">
                    <i class="fas fa-chevron-down ${a ? "" : "is-closed"}"></i>
                    <span>${game.i18n.localize(t)}</span>
                </button>
                ${i && this.showSpellDots ? this._renderSlots(e) : A}
                ${i && this.showSpellUses ? O`<span class="ape-group-uses">${e.available}/${e.maximum}</span>` : A}
                ${n && this.showCost ? O`<span class="ape-group-uses">${game.i18n.format("action-pack-enhanced.ui.spell-point-cost", { cost: n })}</span>` : A}
            </div>
            ${a && r.length ? In(this, r) : A}
        `;
	}
	_renderSlots(e) {
		return O`
            <span class="ape-slots">
                ${Array.from({ length: e.maximum }).map((t, n) => O`
                    <button type="button" class="ape-slot ${n < e.available ? "filled" : ""}"
                        aria-label="${game.i18n.format("action-pack-enhanced.ui.spell-slot", { number: n + 1 })}"
                        aria-pressed="${n < e.available}"
                        @click="${() => this.api.adjustSpellSlot(this.actor, this.groupName, n)}"></button>
                `)}
            </span>
        `;
	}
};
customElements.define("ape-group", Rn);
// scripts/components/ape-actor.js
var q = "action-pack-enhanced", J = (e) => game.i18n.localize(`${q}.${e}`), Y = (e) => game.settings.get(q, e), zn = {
	actions: [
		"equipped",
		"feature",
		"legendary",
		"lair",
		"passive"
	],
	spells: ["spell"],
	items: ["inventory"]
}, Bn = class extends P {
	static properties = {
		actorData: { type: Object },
		globalData: { type: Object },
		api: { type: Object },
		tab: { type: String },
		_hpOpen: { state: !0 },
		_hpAmount: { state: !0 },
		_xpOpen: { state: !0 },
		_conditionsOpen: { state: !0 },
		_hitDiceCounts: { state: !0 },
		_filter: { state: !0 },
		_manage: { state: !0 },
		_coinDrafts: { state: !0 },
		_closedGroups: { state: !0 }
	};
	constructor() {
		super(), this._hpAmount = "", this._filter = "", this._closedGroups = /* @__PURE__ */ new Set();
	}
	createRenderRoot() {
		return this;
	}
	updated(e) {
		e.has("actorData") && this.actorData && (this.dataset.actorUuid = this.actorData.actor.uuid);
	}
	get _traySize() {
		return this.globalData.traySize;
	}
	get _isCollapsed() {
		return Y("header-collapsed")?.[this._traySize] ?? this._traySize === "small";
	}
	async _toggleCollapsed() {
		let e = {
			...Y("header-collapsed"),
			[this._traySize]: !this._isCollapsed
		};
		await game.settings.set(q, "header-collapsed", e), this.requestUpdate();
	}
	_selectTab(e) {
		this._filter = "", this.dispatchEvent(new CustomEvent("ape-tab", {
			detail: e,
			bubbles: !0
		}));
	}
	render() {
		if (!this.actorData) return A;
		let { actor: e, sections: t } = this.actorData, n = this.globalData.canManage, r = [
			"actions",
			"spells",
			"items",
			"skills",
			"info"
		].filter((e) => e === "actions" || !zn[e] || n || zn[e].some((e) => t[e])), i = r.includes(this.tab) ? this.tab : "actions";
		return O`
            <header class="ape-header">
                ${this._isCollapsed ? this._renderCompactHeader(e) : this._renderFullHeader(e)}
                ${this._isDying(e) ? this._renderDeathSaves(e) : A}
                ${this._hpOpen ? this._renderHpEditor(e) : A}
                ${this._renderLegendary(e)}
                ${this._renderConditions(e)}
            </header>
            <nav class="ape-tabs">
                ${r.map((e) => O`
                    <button type="button" class="${e === i ? "active" : ""}" aria-pressed="${e === i}" @click="${() => this._selectTab(e)}">${J(`tab.${e}`)}</button>
                `)}
            </nav>
            <div class="ape-body">
                ${i === "skills" ? this._renderSkills(e) : i === "info" ? this._renderInfo(e) : this._renderList(e, t, i, n)}
            </div>
        `;
	}
	_renderName(e) {
		let t = u(e);
		return O`
            <a class="ape-name" title="${J("ui.open-sheet")}" @click="${() => this.api.openSheet(e)}">
                <span class="ape-name-text">${this.actorData.name}</span>
                ${t ? O`<span class="ape-identity" title="${t}">${t}</span>` : A}
            </a>
        `;
	}
	_renderCollapseToggle() {
		let e = J(this._isCollapsed ? "ui.expand-header" : "ui.collapse-header");
		return O`
            <button type="button" class="ape-icon-button" title="${e}" aria-label="${e}" aria-expanded="${!this._isCollapsed}" @click="${this._toggleCollapsed}">
                <i class="fas ${this._isCollapsed ? "fa-chevron-down" : "fa-chevron-up"}"></i>
            </button>
        `;
	}
	_renderInspiration(e) {
		if (e.type !== "character") return A;
		let t = !!e.system.attributes.inspiration, n = J(t ? "ui.inspired" : "ui.not-inspired"), r = t && Y("show-inspiration-animation");
		return O`
            <button type="button" class="ape-inspiration ${t ? "active" : ""} ${r ? "animated" : ""}"
                    title="${n}" aria-label="${n}" aria-pressed="${t}"
                    @click="${() => this.api.toggleInspiration(e)}">
                <svg viewBox="0 0 24 24" aria-hidden="true">${He`<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"></path>`}</svg>
            </button>
        `;
	}
	_renderPortrait(e) {
		return O`<img src="${e.img}" alt="" @click="${() => this.api.openSheet(e)}">`;
	}
	_renderCompactHeader(e) {
		return O`
            <div class="ape-compact">
                ${this._traySize === "small" ? A : O`<div class="ape-portrait">${this._renderPortrait(e)}</div>`}
                ${this._renderName(e)}
                <span class="ape-compact-ac" title="${game.i18n.localize("DND5E.ArmorClass")}"><b>${e.system.attributes.ac.value}</b>${J("stat.ac")}</span>
                ${this.actorData.needsInitiative ? this._renderInitiativeButton(e) : A}
                ${this._renderCollapseToggle()}
            </div>
            ${this._isDying(e) ? A : this._renderHp(e)}
        `;
	}
	_renderFullHeader(e) {
		let [t, n] = this.globalData.abilityColumns;
		return O`
            <div class="ape-title">
                ${this._renderName(e)}
                ${this._renderCollapseToggle()}
            </div>
            <div class="ape-sheet">
                <div class="ape-abilities">${t.map((t) => this._renderAbility(e, t))}</div>
                <div class="ape-sheet-center">
                    <div class="ape-portrait">
                        ${this._renderPortrait(e)}
                        ${this._renderInspiration(e)}
                    </div>
                    ${this._isDying(e) ? A : this._renderHp(e)}
                </div>
                <div class="ape-abilities">${n.map((t) => this._renderAbility(e, t))}</div>
            </div>
            ${this._renderStats(e)}
        `;
	}
	_renderAbility(t, { key: n, label: r, abbreviation: i }) {
		let a = t.system.abilities?.[n];
		if (!a) return A;
		let o = a.proficient >= 1, s = typeof a.save == "object" ? a.save.value : a.save;
		return O`
            <div class="ape-ability">
                <button type="button" class="ape-ability-check" title="${r} ${J("roll-check")} (${a.value})" @click="${(e) => this.api.rollAbilityCheck(t, n, e)}">
                    <span>${i}</span>
                    <b>${e(a.mod)}</b>
                </button>
                <button type="button" class="ape-ability-save ${o ? "proficient" : ""}" title="${r} ${J("roll-save")}" @click="${(e) => this.api.rollSavingThrow(t, n, e)}">
                    <i class="fas fa-shield-halved"></i>${e(s)}
                </button>
            </div>
        `;
	}
	_renderInitiativeButton(t) {
		let { init: n } = t.system.attributes, r = J("roll-initiative");
		return O`
            <button type="button" class="ape-initiative" title="${r}" aria-label="${r}" @click="${() => this.api.rollInitiative(t)}">
                <b>${e(n?.total ?? n?.mod)}</b><span>${J("stat.init")}</span>
            </button>
        `;
	}
	_renderStats(t) {
		let { ac: n, init: r, prof: i, spell: a } = t.system.attributes, o = Object.keys(t.spellcastingClasses ?? {}).length > 0 || t.type === "npc" && !!t.system.attributes.spellcasting, s = d(t), c = [
			{
				label: J("stat.ac"),
				value: n.value,
				title: game.i18n.localize("DND5E.ArmorClass")
			},
			{
				label: J("stat.init"),
				value: e(r?.total ?? r?.mod),
				title: game.i18n.localize("DND5E.Initiative"),
				button: this.actorData.needsInitiative
			},
			{
				label: J("stat.speed"),
				value: s.value,
				title: s.title
			},
			{
				label: J("stat.prof"),
				value: e(i),
				title: game.i18n.localize("DND5E.ProficiencyBonus")
			}
		];
		return o && c.push({
			label: J("stat.dc"),
			value: a?.dc,
			title: J("stat.dc-title")
		}), O`
            <div class="ape-stats">
                ${c.map((e) => e.button ? this._renderInitiativeButton(t) : O`<div title="${e.title}"><b>${e.value}</b><span>${e.label}</span></div>`)}
            </div>
        `;
	}
	_isDying(e) {
		return e.type === "character" && e.system.attributes.hp.value <= 0 && !Y("show-death-saves");
	}
	_renderHp(e) {
		let t = e.system.attributes.hp, n = Math.max(1, t.effectiveMax ?? t.max ?? 1), r = Math.min(100, Math.max(0, t.value / n * 100)), i = Math.min(100 - r, (t.temp || 0) / n * 100);
		return O`
            <button type="button" class="ape-hp ${r > 50 ? "" : r > 25 ? "is-hurt" : "is-critical"}" title="${J("ui.change-hp")}" aria-expanded="${!!this._hpOpen}" @click="${() => {
			this._hpOpen = !this._hpOpen;
		}}">
                <span class="ape-hp-fill" style="width: ${r}%"></span>
                <span class="ape-hp-temp" style="left: ${r}%; width: ${i}%"></span>
                <span class="ape-hp-text"><b>${t.value}/${n}</b>${t.temp ? O`<span>+${t.temp}</span>` : A}</span>
            </button>
        `;
	}
	_renderHpEditor(e) {
		let t = parseInt(this._hpAmount) || 0, n = this._hpAmount.trim().startsWith("-"), r = async (e) => {
			await e(), this._hpAmount = "";
		}, i = () => {
			t && r(() => n ? this.api.damage(e, -t) : this.api.heal(e, t));
		};
		return O`
            <div class="ape-hp-editor">
                <input type="text" placeholder="0" aria-label="${J("ui.amount")}" title="${J("ui.amount-title")}" .value="${this._hpAmount}"
                    @input="${(e) => {
			this._hpAmount = e.target.value;
		}}"
                    @wheel="${(e) => {
			document.activeElement === e.currentTarget && e.deltaY && (e.preventDefault(), this._hpAmount = String(t - Math.sign(e.deltaY)));
		}}"
                    @keydown="${(e) => {
			e.key === "Enter" && (e.preventDefault(), i());
		}}">
                <button type="button" class="${n ? "ape-damage" : "ape-heal"}" ?disabled="${!t}" @click="${i}">${J(n ? "ui.damage" : "ui.heal")}</button>
                <button type="button" class="ape-temp" title="${J("ui.temp-title")}" ?disabled="${n || this._hpAmount.trim() === ""}" @click="${() => r(() => this.api.updateTempHP(e, t))}">${J("ui.temp")}</button>
            </div>
        `;
	}
	_renderDeathSaves(e) {
		let { failure: t, success: n } = e.system.attributes.death, r = (e) => [
			0,
			1,
			2
		].map((t) => O`<span class="ape-dot ${t < e ? "filled" : ""}"></span>`);
		return O`
            <div class="ape-death">
                <div class="ape-death-counts">
                    <span>${J("ui.saved")}</span><span class="ape-death-saved">${r(n)}</span>
                    <span>${J("ui.failed")}</span><span class="ape-death-failed">${r(t)}</span>
                </div>
                <button type="button" ?disabled="${t >= 3 || n >= 3}" @click="${(t) => this.api.rollDeathSave(e, t)}">${J("ui.roll-death-save")}</button>
                <button type="button" class="ape-button" @click="${() => {
			this._hpOpen = !this._hpOpen;
		}}">${J("ui.heal")}</button>
            </div>
        `;
	}
	_renderLegendary(e) {
		let { legact: t, legres: n } = e.system.resources ?? {}, r = [{
			key: "legact",
			pool: t,
			label: J("ui.legendary-actions")
		}, {
			key: "legres",
			pool: n,
			label: J("ui.legendary-resistances")
		}].filter(({ pool: e }) => e?.max > 0);
		return r.length ? O`
            <div class="ape-legendary">
                ${r.map(({ key: t, pool: n, label: r }) => {
			let i = Math.min(n.max, Math.max(0, n.max - n.spent));
			return O`
                        <div class="ape-${t} ${i ? "" : "is-spent"}" role="group" aria-label="${r}: ${i}/${n.max}">
                            <span class="ape-legendary-label">${r}</span>
                            <span class="ape-pips">
                                ${Array.from({ length: n.max }, (n, a) => O`
                                    <button type="button" class="ape-pip ${a < i ? "filled" : ""}"
                                        title="${J(a < i ? "ui.legendary-spend" : "ui.legendary-regain")}"
                                        aria-label="${r} ${a + 1}" aria-pressed="${a < i}"
                                        @click="${() => this.api.adjustLegendary(e, t, a)}"></button>
                                `)}
                            </span>
                        </div>
                    `;
		})}
            </div>
        ` : A;
	}
	_renderConditions(e) {
		let t = Object.entries(CONFIG.DND5E.conditionTypes).filter(([e, t]) => !t.pseudo && e !== "exhaustion").map(([t, n]) => ({
			id: t,
			label: game.i18n.localize(n.name),
			img: n.img,
			active: e.statuses.has(t)
		})), n = e.system.attributes.exhaustion ?? 0, r = game.i18n.localize(CONFIG.DND5E.conditionTypes.exhaustion?.name ?? "Exhaustion"), i = (e, t) => O`
            <button type="button" class="ape-chip" title="${J("ui.remove-condition")}" @click="${t}">${e} <span aria-hidden="true">×</span></button>
        `;
		return O`
            <div class="ape-conditions">
                ${e.statuses.has("concentrating") ? i(J("ui.concentrating"), () => this.api.endConcentration(e)) : A}
                ${t.filter((e) => e.active).map((t) => i(t.label, () => this.api.toggleCondition(e, t.id)))}
                ${n ? i(`${r} ${n}`, () => this.api.updateExhaustion(e, n - 1)) : A}
                <button type="button" class="ape-add-condition" aria-expanded="${!!this._conditionsOpen}" @click="${() => {
			this._conditionsOpen = !this._conditionsOpen;
		}}">
                    ${this._conditionsOpen ? J("ui.done") : `+ ${J("ui.condition")}`}
                </button>
            </div>
            ${this._conditionsOpen ? O`
                <div class="ape-condition-picker">
                    ${t.map((t) => O`
                        <button type="button" class="${t.active ? "active" : ""}" aria-pressed="${t.active}" title="${t.label}" @click="${() => this.api.toggleCondition(e, t.id)}">
                            <img src="${t.img}" alt=""><span>${t.label}</span>
                        </button>
                    `)}
                </div>
                ${e.system.attributes.exhaustion === void 0 ? A : O`
                    <div class="ape-exhaustion">
                        <span>${r}</span>
                        ${[
			1,
			2,
			3,
			4,
			5,
			6
		].map((t) => O`
                            <button type="button" class="${t <= n ? "active" : ""}" aria-pressed="${t <= n}"
                                @click="${() => this.api.updateExhaustion(e, t === n ? t - 1 : t)}">${t}</button>
                        `)}
                    </div>
                `}
            ` : A}
        `;
	}
	_setGroups(e, t) {
		let n = new Set(this._closedGroups);
		for (let r of e) t ? n.delete(r) : n.add(r);
		this._closedGroups = n;
	}
	_renderCollapseAll(e, t) {
		let n = e.flatMap((e) => Object.entries(e.groups ?? {})).filter(([, e]) => e.items?.length || e.uses?.maximum).map(([e]) => e);
		if (!n.length) return A;
		let r = n.some((e) => !this._closedGroups.has(e)), i = J(r ? "ui.collapse-all" : "ui.expand-all");
		return O`
            <button type="button" class="ape-button ape-collapse-all" title="${i}" aria-label="${i}" ?disabled="${!!t}"
                    @click="${() => this._setGroups(n, !r)}">
                <i class="fas ${r ? "fa-angles-up" : "fa-angles-down"}"></i>
            </button>
        `;
	}
	_renderList(e, t, n, r) {
		let i = r && !!this._manage;
		i && n === "items" && (t = { inventory: { groups: this.actorData.carried } }), i && n === "spells" && this.actorData.allSpells && (t = { spell: this.actorData.allSpells });
		let a = zn[n].filter((e) => t[e]), o = n === "spells" ? "spell" : "inventory", s = this._filter.trim().toLowerCase(), { showSpellDots: c, showSpellUses: l, showWeaponMastery: u } = this.globalData;
		return O`
            <div class="ape-toolbar">
                <input type="search" placeholder="${J("ui.filter")}" aria-label="${J("ui.filter")}" .value="${this._filter}" @input="${(e) => {
			this._filter = e.target.value;
		}}">
                ${this._renderCollapseAll(a.map((e) => t[e]), s)}
                ${r ? O`
                    <button type="button" class="ape-button ${i ? "active" : ""}" aria-pressed="${i}" @click="${() => {
			this._manage = !i;
		}}">${J(i ? "ui.done" : "ui.manage")}</button>
                ` : A}
            </div>
            ${i && n !== "actions" ? O`
                <button type="button" class="ape-add-item" title="${J(o === "spell" ? "manage.add-spell-title" : "manage.add-item-title")}" @click="${() => this.api.addItemFromCompendium(e, o)}">
                    + ${J(o === "spell" ? "ui.add-spell" : "ui.add-item")}
                </button>
            ` : A}
            ${n === "items" ? this._renderCurrency(e) : A}
            ${i && n === "items" ? this._renderAttunement(e) : A}
            ${n === "spells" ? this._renderSpellInfo(e, t.spell?.prepared) : A}
            ${a.map((r) => O`
                <ape-section
                    class="ape-section"
                    .title="${n === "actions" ? t[r].title : ""}"
                    .uses="${t[r].uses}"
                    .items="${t[r].items}"
                    .weaponSets="${t[r].weaponSets}"
                    .groups="${t[r].groups}"
                    .sectionId="${r}"
                    .closedGroups="${this._closedGroups}"
                    @ape-group-toggle="${(e) => this._setGroups([e.detail], this._closedGroups.has(e.detail))}"
                    .filter="${s}"
                    .api="${this.api}"
                    .actor="${e}"
                    .showSpellDots="${c}"
                    .showSpellUses="${l}"
                    .showWeaponMastery="${u}"
                    .traySize="${this._traySize}"
                    .manage="${i}">
                </ape-section>
            `)}
        `;
	}
	_setCoinDraft(e, t) {
		let { [e]: n, ...r } = this._coinDrafts ?? {};
		this._coinDrafts = t === void 0 ? r : {
			...r,
			[e]: t
		};
	}
	_saveCoin(e, t, n, r = 0) {
		let i = `${e.uuid}.${t}`;
		this._coinTimers ??= {}, clearTimeout(this._coinTimers[i]), this._coinTimers[i] = setTimeout(async () => {
			delete this._coinTimers[i];
			try {
				await this.api.updateCurrency(e, t, n);
			} finally {
				this._coinDrafts?.[i] === n && this._setCoinDraft(i, void 0);
			}
		}, r);
	}
	_parseCoin(e, t) {
		let n = String(e).trim().match(/^([+-]?)(\d+)$/);
		if (!n) return null;
		let r = parseInt(n[2], 10);
		return Math.max(0, n[1] === "+" ? t + r : n[1] === "-" ? t - r : r);
	}
	_renderCurrency(e) {
		let t = e.system.currency;
		if (!t) return A;
		let n = Object.entries(CONFIG.DND5E.currencies).filter(([e]) => e in t);
		if (!n.length) return A;
		let r = e.isOwner, i = game.i18n.lang, a = (t) => this._coinDrafts?.[`${e.uuid}.${t}`], o = (e) => {
			let n = a(e);
			return typeof n == "number" ? n : (n === void 0 ? null : this._parseCoin(n, t[e])) ?? t[e] ?? 0;
		}, s = n.reduce((e, [t, n]) => e + o(t) / (n.conversion || 1), 0), c = CONFIG.DND5E.currencies.gp ? game.i18n.localize(CONFIG.DND5E.currencies.gp.abbreviation) : "", l = "";
		if (game.settings.get("dnd5e", "currencyWeight")) {
			let e = game.settings.get("dnd5e", "metricWeightUnits"), t = CONFIG.DND5E.encumbrance?.currencyPerWeight?.[e ? "metric" : "imperial"] || 50, r = CONFIG.DND5E.weightUnits?.[e ? "kg" : "lb"]?.abbreviation ?? (e ? "kg" : "lb");
			l = ` · ${(n.reduce((e, [t]) => e + o(t), 0) / t).toLocaleString(i, { maximumFractionDigits: 1 })} ${game.i18n.localize(r)}`;
		}
		return O`
            <section class="ape-currency" aria-label="${J("currency.title")}">
                <div class="ape-currency-header">
                    <span class="ape-currency-title">${J("currency.title")}</span>
                    <span class="ape-currency-total" title="${J("currency.total-title")}">≈ <b>${s.toLocaleString(i, { maximumFractionDigits: 2 })}</b> ${c}${l}</span>
                    ${r ? O`
                        <button type="button" class="ape-button" title="${J("currency.consolidate-title")}" aria-label="${J("currency.consolidate")}"
                                @click="${() => this.api.consolidateCurrency(e)}">
                            <i class="fas fa-angles-up"></i>
                        </button>
                    ` : A}
                </div>
                <div class="ape-coins">${n.map(([n, i]) => {
			let s = `${e.uuid}.${n}`, c = t[n] ?? 0, l = a(n), u = game.i18n.localize(i.label), d = (t, r) => {
				t.preventDefault();
				let i = Math.max(0, o(n) + r);
				this._setCoinDraft(s, i), this._saveCoin(e, n, i, 300);
			};
			return O`
                <label class="ape-coin ape-coin-${n}" title="${game.i18n.format(`${q}.currency.coin-title`, { name: u })}">
                    <span class="ape-coin-dot" aria-hidden="true"></span>
                    <input type="text" inputmode="numeric" autocomplete="off" aria-label="${u}"
                        .value="${String(l ?? c)}"
                        ?disabled="${!r}"
                        @input="${(e) => this._setCoinDraft(s, e.target.value)}"
                        @change="${(t) => {
				let r = this._parseCoin(t.target.value, c);
				r === null || r === c ? (this._setCoinDraft(s, void 0), t.target.value = String(c)) : (this._setCoinDraft(s, r), this._saveCoin(e, n, r));
			}}"
                        @wheel="${(e) => {
				document.activeElement === e.currentTarget && e.deltaY && d(e, -Math.sign(e.deltaY));
			}}"
                        @keydown="${(e) => {
				e.key === "ArrowUp" || e.key === "ArrowDown" ? d(e, e.key === "ArrowUp" ? 1 : -1) : e.key === "Escape" && typeof l == "string" && (e.preventDefault(), this._setCoinDraft(s, void 0));
			}}">
                    <span class="ape-coin-abbr">${game.i18n.localize(i.abbreviation)}</span>
                </label>
            `;
		})}</div>
            </section>
        `;
	}
	_renderAttunement(e) {
		let { value: t, max: n } = e.system.attributes.attunement ?? {};
		return n ? O`<div class="ape-spell-info"><span>${game.i18n.localize("DND5E.Attuned")} <b>${t} / ${n}</b></span></div>` : A;
	}
	_renderSpellInfo(t, n) {
		let r = t.system.attributes.spell?.attack;
		return O`
            <div class="ape-spell-info">
                ${r === void 0 ? A : O`<span>${J("ui.spell-attack")} <b>${e(r)}</b></span>`}
                ${(n ?? []).map((e) => O`
                    <span title="${game.i18n.format(`${q}.manage.prepared-count-title`, { class: e.name })}">
                        ${n.length > 1 ? e.name : J("manage.prepared-title")} <b>${e.value} / ${e.max}</b>
                    </span>
                `)}
            </div>
        `;
	}
	_renderSkills(t) {
		let n = this.actorData.skills;
		return O`
            <div class="ape-skills">
                ${Object.entries(t.system.skills ?? {}).filter(([e]) => n[e]).map(([r, i]) => O`
                        <button type="button" class="ape-skill ${{
			.5: "half",
			1: "proficient",
			2: "expert"
		}[i.proficient] ?? ""}" title="${n[r].label} (${i.ability}). ${J("ui.passive")} ${i.passive}"
                                @click="${(e) => this.api.rollSkill(t, r, e)}"
                                @contextmenu="${(e) => {
			e.preventDefault(), this.api.rollSkill(t, r, e, !0);
		}}">
                            <span class="ape-skill-dot"></span>
                            <span class="ape-skill-name">${n[r].label}</span>
                            <b>${e(i.total)}</b>
                            <span class="ape-skill-passive">${i.passive}</span>
                        </button>
                    `)}
            </div>
        `;
	}
	_renderInfo(e) {
		let t = e.type === "character";
		return O`
            <div class="ape-rests">
                <button type="button" class="ape-button" @click="${() => this.api.shortRest(e)}"><i class="fas fa-utensils"></i> ${J("ui.short-rest")}</button>
                <button type="button" class="ape-button" @click="${() => this.api.longRest(e)}"><i class="fas fa-campground"></i> ${J("ui.long-rest")}</button>
            </div>
            ${this._renderHitDice(e)}
            ${t && Y("show-xp-info") ? this._renderExperience(e) : A}
            ${t ? O`<div class="ape-race-class" .innerHTML="${te(e)}"></div>` : A}
            ${Y("show-detailed-info") ? this._renderDetails(e) : A}
        `;
	}
	_renderHitDice(e) {
		let t = Array.from(e.system.attributes.hd?.classes ?? []).sort((e, t) => parseInt(t.system.hd.denomination.slice(1)) - parseInt(e.system.hd.denomination.slice(1)));
		return e.type !== "character" || t.length === 0 ? A : O`
            <div class="ape-hit-dice">
                <h3 class="ape-section-title">${game.i18n.localize("DND5E.HitDice")}</h3>
                ${t.map((t) => {
			let { value: n, max: r, denomination: i } = t.system.hd, a = Math.clamp(this._hitDiceCounts?.[t.id] ?? 1, Math.min(1, n), n), o = (e) => {
				this._hitDiceCounts = {
					...this._hitDiceCounts,
					[t.id]: Math.clamp(e, 1, Math.max(1, n))
				};
			};
			return O`
                        <div class="ape-hit-dice-row">
                            <span>${t.name} <b>${n}/${r}</b></span>
                            <button type="button" class="ape-button" aria-label="-1" ?disabled="${a <= 1}" @click="${() => o(a - 1)}">−</button>
                            <button type="button" class="ape-button" aria-label="+1" ?disabled="${a >= n}" @click="${() => o(a + 1)}">+</button>
                            <button type="button" class="ape-button"
                                title="${game.i18n.localize("DND5E.HitDiceRoll")}: ${t.name} (${a}${i})"
                                ?disabled="${!n}"
                                @click="${() => this.api.rollHitDice(e, t, a)}">
                                <i class="fas fa-dice-d20"></i> ${a}${i}
                            </button>
                        </div>
                    `;
		})}
            </div>
        `;
	}
	_renderExperience(e) {
		let { value: t, min: n, max: r, pct: i } = e.system.details.xp, a = (i) => this.api.updateXP(e, Math.clamp(t + i, n ?? 0, r)), o = [
			1,
			10,
			100,
			1e3
		];
		return O`
            <div class="ape-xp">
                <button type="button" class="ape-xp-label" title="${J("ui.change-xp")}" aria-expanded="${!!this._xpOpen}" @click="${() => {
			this._xpOpen = !this._xpOpen;
		}}">
                    <span>${J("ui.experience")}</span><b>${t} / ${r}</b>
                </button>
                <div class="ape-xp-track"><div style="width: ${i}%"></div></div>
                ${this._xpOpen ? O`
                    <div class="ape-xp-steps">
                        ${o.map((e) => O`<button type="button" class="ape-button" ?disabled="${t >= r}" @click="${() => a(e)}">+${e}</button>`)}
                        ${o.map((e) => O`<button type="button" class="ape-button" ?disabled="${t <= n}" @click="${() => a(-e)}">−${e}</button>`)}
                    </div>
                    <button type="button" class="ape-button" ?disabled="${t >= r}" @click="${() => this.api.updateXP(e, r)}">${J("ui.next-level")}</button>
                ` : A}
            </div>
        `;
	}
	_renderDetails(e) {
		let t = e.system.traits ?? {}, n = e.system.attributes?.senses ?? {}, r = (e, n) => {
			let r = t[e], i = Array.from(r?.value ?? []).map((e) => dnd5e.documents.Trait.keyLabel(e, { trait: n })), a = dnd5e.utils.splitSemicolons(r?.custom ?? "");
			return [...i, ...a];
		}, i = n.units ?? "ft", a = Object.entries(n.ranges ?? {}).filter(([, e]) => e > 0).map(([e, t]) => `${CONFIG.DND5E.senses[e]?.label ?? CONFIG.DND5E.senses[e] ?? e}: ${t}${i}`), o = e.system.attributes?.movement ?? {}, s = o.units ?? "ft", c = Object.entries(CONFIG.DND5E.movementTypes).filter(([e, t]) => !t.hidden && (o[e] || e === "walk")).map(([e, t]) => e === "walk" ? `${o.walk ?? 0}${s}` : `${e === "fly" && o.hover ? game.i18n.format("DND5E.MOVEMENT.HoverSpeed", { speed: t.label }) : t.label}: ${o[e] ?? 0}${s}`), l = /* @__PURE__ */ new Map();
		for (let t of e.itemTypes.weapon) {
			let e = t.system.type?.baseItem;
			e && !l.has(e) && l.set(e, t);
		}
		let u = Array.from(t.weaponProf?.mastery?.value ?? []).map((e) => {
			let t = dnd5e.documents.Trait.keyLabel(e, { trait: "weapon" }), n = l.get(e)?.system.mastery;
			return n ? `${t}: ${game.i18n.localize(CONFIG.DND5E.weaponMasteries[n]?.label ?? n)}` : t;
		});
		return O`
            <dl class="ape-details">
                ${[
			["speed", c],
			["resistances", r("dr", "dr")],
			["immunities", r("di", "di")],
			["vulnerabilities", r("dv", "dv")],
			["condition-immunities", r("ci", "ci")],
			["senses", a],
			["languages", r("languages", "languages")],
			["armor", r("armorProf", "armor")],
			["weapons", r("weaponProf", "weapon")],
			["masteries", u]
		].filter(([, e]) => e.length).map(([e, t]) => O`<div><dt>${J(`info.${e}`)}</dt><dd>${t.join(", ")}</dd></div>`)}
            </dl>
        `;
	}
};
customElements.define("ape-actor", Bn);
// scripts/premium/patreon-auth-service.js
var Vn = "action-pack-enhanced", Hn = "patreon-auth-data", Un = new class {
	_generateState() {
		return foundry.utils.randomID();
	}
	_getAuthUrl(e) {
		let { clientId: t, redirectUri: n, scopes: r, authUrl: i } = z.patreon;
		return `${i}?response_type=code&client_id=${encodeURIComponent(t)}&redirect_uri=${encodeURIComponent(n)}&scope=${r}&state=${e}`;
	}
	_delay(e) {
		return new Promise((t) => setTimeout(t, e));
	}
	async _pollForAuth(e, t) {
		let { intervalMs: n, maxAttempts: r } = z.polling;
		for (let i = 1; i <= r; i++) {
			await this._delay(n), t?.(i, r);
			try {
				let t = await fetch(`${z.backend.authCheckUrl}?state=${encodeURIComponent(e)}`);
				if (!t.ok) continue;
				let n = await t.json();
				if (n?.authenticated) return {
					authenticated: !0,
					tier: n.tier,
					source: n.source ?? "patreon",
					timestamp: Date.now(),
					state: e
				};
			} catch (e) {
				console.warn("action-pack-enhanced | patreon auth poll failed", e);
			}
		}
		return null;
	}
	async _persistAuth(e) {
		await game.settings.set(Vn, Hn, e), await B.refresh({ force: !0 });
	}
	async connect() {
		let { DialogV2: e } = foundry.applications.api;
		return e.wait({
			classes: ["ape-dialog"],
			window: { title: game.i18n.localize("action-pack-enhanced.premium.connect-title") },
			content: `
                <div class="ape-patreon-connect">
                    <p class="ape-patreon-status">${game.i18n.localize("action-pack-enhanced.premium.connect-intro")}</p>
                </div>
            `,
			modal: !0,
			rejectClose: !1,
			buttons: [{
				action: "start",
				label: game.i18n.localize("action-pack-enhanced.premium.start-auth"),
				icon: "fab fa-patreon",
				default: !0,
				callback: async (e, t, n) => {
					let r = n.element.querySelector(".ape-patreon-status"), i = this._generateState(), a = this._getAuthUrl(i);
					window.open(a, "_blank"), r && (r.textContent = game.i18n.localize("action-pack-enhanced.premium.waiting"));
					let o = await this._pollForAuth(i, (e, t) => {
						r && (r.textContent = game.i18n.format("action-pack-enhanced.premium.waiting-attempt", {
							attempt: e,
							max: t
						}));
					});
					return o ? (await this._persistAuth(o), r && (r.textContent = game.i18n.format("action-pack-enhanced.premium.connected", { tier: o.tier ?? "" })), !0) : (ui.notifications.warn(game.i18n.localize("action-pack-enhanced.premium.auth-failed")), !1);
				}
			}, {
				action: "cancel",
				label: game.i18n.localize("action-pack-enhanced.dialog.cancel"),
				callback: () => !1
			}]
		});
	}
	async disconnect() {
		let { DialogV2: e } = foundry.applications.api;
		await e.confirm({
			classes: ["ape-dialog"],
			window: { title: game.i18n.localize("action-pack-enhanced.premium.disconnect-title") },
			content: `<p>${game.i18n.localize("action-pack-enhanced.premium.disconnect-content")}</p>`,
			modal: !0,
			rejectClose: !1,
			yes: {
				class: "ape-danger",
				label: game.i18n.localize("action-pack-enhanced.premium.disconnect")
			},
			no: { label: game.i18n.localize("action-pack-enhanced.dialog.cancel") }
		}) && (await game.settings.set(Vn, Hn, null), await B.clear());
	}
}(), Wn = class extends P {
	static properties = {
		authData: { type: Object },
		tableEntitlement: { type: Object }
	};
	createRenderRoot() {
		return this;
	}
	_onConnect(e) {
		e.stopPropagation(), Un.connect();
	}
	_onDisconnect(e) {
		e.stopPropagation(), Un.disconnect();
	}
	render() {
		return game.user.isGM ? this._renderGmBadge() : this._renderPlayerBadge();
	}
	_renderGmBadge() {
		let e = !!(this.authData && this.authData.authenticated);
		return O`
            <div class="ape-premium-badge ${e ? "connected" : ""}">
                ${e ? O`
                    <span class="ape-premium-tier"><i class="fab fa-patreon"></i> ${game.i18n.format("action-pack-enhanced.premium.supporter-tier", { tier: this.authData.tier ?? "" })}</span>
                    <span class="ape-premium-action" @click="${this._onDisconnect}">${game.i18n.localize("action-pack-enhanced.premium.disconnect")}</span>
                ` : O`
                    <span class="ape-premium-action ape-premium-connect" @click="${this._onConnect}">
                        <i class="fab fa-patreon"></i> ${game.i18n.localize("action-pack-enhanced.premium.connect")}
                    </span>
                `}
            </div>
        `;
	}
	_renderPlayerBadge() {
		return this.tableEntitlement?.entitlements?.[z.featureId] ? O`
            <div class="ape-premium-badge connected">
                <span class="ape-premium-tier"><i class="fab fa-patreon"></i> ${game.i18n.localize("action-pack-enhanced.premium.table-unlocked")}</span>
            </div>
        ` : A;
	}
};
customElements.define("ape-premium-badge", Wn);
// scripts/components/ape-version-badge.js
var Gn = class extends P {
	static properties = {
		installedVersion: { type: String },
		hasUpdate: { type: Boolean },
		latestVersion: { type: String }
	};
	createRenderRoot() {
		return this;
	}
	render() {
		return !game.user.isGM || !this.installedVersion ? A : O`
            <div class="ape-version-badge ${this.hasUpdate ? "has-update" : "up-to-date"}">
                v${this.installedVersion}
                ${this.hasUpdate ? O`
                    <div class="ape-version-tooltip">
                        ${game.i18n.format("action-pack-enhanced.version.update-available", { version: this.latestVersion })}
                    </div>
                ` : A}
            </div>
        `;
	}
};
customElements.define("ape-version-badge", Gn);
// scripts/components/ape-app.js
var Kn = class extends P {
	static properties = {
		data: { type: Object },
		globalData: { type: Object },
		api: { type: Object },
		_activeUuid: { state: !0 },
		_tab: { state: !0 }
	};
	constructor() {
		super(), this._tab = "actions";
	}
	createRenderRoot() {
		return this;
	}
	get _active() {
		let e = this.data?.actors ?? [];
		return e.find((e) => e.actor.uuid === this._activeUuid) ?? e[0];
	}
	updated() {
		this.updateHighlight();
	}
	updateHighlight() {
		wn(this.data?.actors?.length > 1 && this.classList.contains("is-open") ? this._active.actor : null);
	}
	render() {
		if (!this.data || !this.globalData) return A;
		let e = this.data.actors ?? [], t = this._active;
		return O`
            <div class="ape-wrapper" @ape-tab="${(e) => {
			this._tab = e.detail;
		}}">
                ${e.length > 1 ? this._renderSwitcher(e, t) : A}
                ${t ? Mn(t.actor.uuid, O`
                    <ape-actor
                        class="ape-actor"
                        .actorData="${t}"
                        .globalData="${this.globalData}"
                        .api="${this.api}"
                        .tab="${this._tab}">
                    </ape-actor>
                `) : O`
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
	_renderSwitcher(e, t) {
		let { actor: n, name: r } = t, i = n.system.attributes.hp, a = Math.min(100, Math.max(0, i.value / (i.effectiveMax || i.max || 1) * 100)), o = e.indexOf(t), s = (t, n, r) => {
			let i = e[(o + t + e.length) % e.length], a = game.i18n.format(`action-pack-enhanced.ui.${r}`, { name: i.name });
			return O`
                <button type="button" class="ape-switcher-arrow" title="${a}" aria-label="${a}" @click="${() => {
				this._activeUuid = i.actor.uuid;
			}}">
                    <i class="fas ${n}"></i>
                </button>
            `;
		};
		return O`
            <div class="ape-switcher">
                ${s(-1, "fa-chevron-left", "previous-token")}
                <div class="ape-switcher-current" title="${r}" aria-live="polite">
                    <span class="ape-switcher-name">${r}</span>
                    <span class="ape-switcher-count">${o + 1} / ${e.length}</span>
                    <span class="ape-switcher-hp"><span style="width: ${a}%"></span></span>
                </div>
                ${s(1, "fa-chevron-right", "next-token")}
            </div>
        `;
	}
	_renderBadges() {
		return O`
            <div class="ape-badges">
                <ape-version-badge
                    .installedVersion="${H.installedVersion}"
                    .hasUpdate="${H.hasUpdate}"
                    .latestVersion="${H.latestVersion}">
                </ape-version-badge>
                <ape-premium-badge
                    .authData="${game.settings.get("action-pack-enhanced", "patreon-auth-data")}"
                    .tableEntitlement="${game.settings.get("action-pack-enhanced", "patreon-gm-entitlement")}">
                </ape-premium-badge>
            </div>
        `;
	}
};
customElements.define("ape-app", Kn);
// scripts/main.js
var qn, X, Jn, Yn;
function Xn(e) {
	if (e instanceof CONFIG.Actor.documentClass) return e;
	if (e instanceof CONFIG.Token.documentClass) return e.object.actor;
}
function Zn() {
	let e = canvas.tokens.controlled.map((e) => e.actor), t = document.querySelector("#ape-app");
	t && (game.combat && e.includes(X) ? t.classList.add("is-current-combatant") : t.classList.remove("is-current-combatant"));
}
Hooks.on("ready", async () => {
	if (!document.querySelector("#ape-app")) {
		let e = document.createElement("ape-app");
		e.id = "ape-app", e.classList.add("ape-container"), game.modules.get("foundry-taskbar") && e.classList.add("has-taskbar");
		let t = document.getElementById("interface");
		t && document.body.insertBefore(e, t), Jn = new Ht(), e.api = Jn;
	}
	qn = game.combat?.turns.find((e) => e.id == game.combat?.current.combatantId)?.actor, X = qn, $n() && $("#ape-app").addClass("is-open always-on"), game.user.isGM && B.isAuthenticated() && await B.refresh(), rr(), game.user.isGM && H.check().then(() => {
		Q(), H.announce();
	});
}), Hooks.on("renderChatMessageHTML", (e, t) => {
	let n = e.getFlag("action-pack-enhanced", "hitDiceFormula");
	n && t.querySelectorAll(".dice-formula").forEach((e) => {
		e.textContent.trim() !== "???" && (e.textContent = n);
	});
});
function Qn() {
	let e = game.settings.get("action-pack-enhanced", "tray-display");
	return e === "selected" || e === "auto";
}
function $n() {
	return game.settings.get("action-pack-enhanced", "tray-display") === "always";
}
function Z() {
	let e = canvas.tokens.controlled.filter((e) => ["character", "npc"].includes(e.actor?.type));
	return e.length ? [...new Set(e.map((e) => e.actor))] : game.user.character && game.settings.get("action-pack-enhanced", "assume-default-character") ? [game.user.character] : [];
}
Hooks.on("controlToken", async () => {
	rr();
}), Hooks.on("updateActor", (e) => {
	Z().includes(e) && Q();
});
function er(e) {
	let t = document.querySelector(`ape-actor[data-actor-uuid="${e.uuid}"]`);
	t && t.requestUpdate();
}
function tr(e) {
	Z().includes(e.parent) && er(e.parent), e.parent?.documentName === "Item" && nr(e.parent);
}
Hooks.on("createActiveEffect", (e) => {
	tr(e);
}), Hooks.on("updateActiveEffect", (e) => {
	tr(e);
}), Hooks.on("deleteActiveEffect", (e) => {
	tr(e);
});
function nr(e) {
	Z().includes(e.actor) && Q();
}
Hooks.on("updateItem", (e) => {
	nr(e);
}), Hooks.on("deleteItem", (e) => {
	nr(e);
}), Hooks.on("createItem", (e) => {
	nr(e);
}), Hooks.on("updateSetting", (e) => {
	(e.key === "action-pack-enhanced.patreon-auth-data" || e.key === "action-pack-enhanced.patreon-gm-entitlement") && Q();
}), Hooks.on("updateCombat", (e) => {
	X = e.turns.find((t) => t.id == e.current.combatantId)?.actor, Zn(), qn = X;
}), Hooks.on("createCombatant", (e) => {
	Z().includes(e.actor) && Q();
}), Hooks.on("updateCombatant", (e, t) => {
	Z().includes(e.actor) && Q();
}), Hooks.on("deleteCombat", (e) => {
	game.combat || (X = null, qn = null, Zn());
}), Hooks.on("init", () => {
	Ut({
		updateTray: Q,
		updateTrayState: rr,
		resetScroll: () => {
			document.querySelector("ape-app");
		}
	}), nn(), Tn(), jn(() => Jn);
}), Hooks.on("getSceneControlButtons", (e) => {
	if (game.settings.get("action-pack-enhanced", "use-control-button") && !$n()) {
		let t = e.tokens.tools;
		t && (t.apeApp = {
			name: "apeApp",
			title: game.i18n.localize("action-pack-enhanced.control-icon"),
			icon: "fas fa-user-shield",
			visible: !0,
			onClick: () => {
				$("#ape-app").toggleClass("is-open"), document.querySelector("#ape-app")?.updateHighlight();
			},
			button: 1
		});
	}
});
function rr() {
	let e = $("#ape-app");
	Qn() && (canvas.tokens.controlled.filter((e) => ["character", "npc"].includes(e.actor?.type)).length ? e.addClass("is-open") : e.removeClass("is-open")), $n() ? e.addClass("is-open always-on") : e.removeClass("always-on"), Zn(), Q();
}
async function Q() {
	let e = document.querySelector("#ape-app");
	if (!e) return;
	Yn ||= new oe();
	let t = Z(), n = Yn.build(t, {});
	function r(e, t) {
		return e && [t, e].join("-");
	}
	let i = r(game.settings.get("action-pack-enhanced", "icon-size"), "icon"), a = game.settings.get("action-pack-enhanced", "tray-size"), o = game.settings.get("action-pack-enhanced", "show-spell-dots"), s = game.settings.get("action-pack-enhanced", "show-spell-uses"), c = game.settings.get("action-pack-enhanced", "show-weapon-mastery"), l = Object.entries(CONFIG.DND5E.abilities), u = [l.slice(0, 3), l.slice(3, 6)].map((e) => e.map(([e, t]) => ({
		key: e,
		label: t.label,
		abbreviation: t.abbreviation ?? e
	}))), d = !1;
	try {
		d = B.can(z.featureId);
	} catch (e) {
		console.error("action-pack-enhanced | premiumGate.can() failed, defaulting to locked", e);
	}
	Array.from(e.classList).forEach((t) => {
		(t.startsWith("tray-") || t.startsWith("icon-")) && e.classList.remove(t);
	}), e.classList.add(i), e.classList.add(r(a, "tray")), e.data = { actors: n }, e.globalData = {
		abilityColumns: u,
		showSpellDots: o,
		showSpellUses: s,
		showWeaponMastery: c,
		traySize: a,
		canManage: d
	};
}
Hooks.on("dnd5e.getItemContextOptions", (e, t) => {
	e.system.activation?.type && e.system.activation.type !== "none" && (e.getFlag("action-pack-enhanced", "hidden") ? t.push({
		name: game.i18n.localize("action-pack-enhanced.item-context.show"),
		icon: "<i class='fas fa-eye'></i>",
		callback: async () => {
			await e.setFlag("action-pack-enhanced", "hidden", !1), Q();
		}
	}) : t.push({
		name: game.i18n.localize("action-pack-enhanced.item-context.hide"),
		icon: "<i class='fas fa-eye-slash'></i>",
		callback: async () => {
			await e.setFlag("action-pack-enhanced", "hidden", !0), Q();
		}
	}));
}), bn(() => Jn);
export { Xn as fudgeToActor };

//# sourceMappingURL=ape.mjs.map