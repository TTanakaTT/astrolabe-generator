import { clamp, norm360 } from "../astro/math";
import { turnAlidade } from "../drawing/back";
import { DEFAULT_STATE, freshState, nowLocal } from "./defaults";
import {
	effectiveObliquity,
	hemisphereSign,
	turnRete,
	withDerived,
} from "./derive";
import { PRESETS } from "./presets";
import type { AstrolabeState, StateKey } from "./types";

export type Action =
	| { type: "set"; key: StateKey; value: AstrolabeState[StateKey] }
	| { type: "rotateRete"; delta: number }
	| { type: "rotateRule"; delta: number }
	| { type: "rotateAlidade"; delta: number }
	| { type: "now" }
	| { type: "tick" }
	| { type: "reset" };

/** Apply a single field change together with its side effects. */
function setField(
	st: AstrolabeState,
	key: StateKey,
	value: AstrolabeState[StateKey],
): AstrolabeState {
	const next = { ...st, [key]: value } as AstrolabeState;
	if (key === "preset" && value) {
		const p = PRESETS.find((q) => q.id === value);
		if (p) {
			next.lat = p.lat;
			next.lon = p.lon;
		}
	}
	if (key === "lat" || key === "lon") next.preset = "";
	if (key === "dt") next.followNow = false;
	if (key === "ruleAngle") next.ruleSun = false;
	// A value let go by its switch carries on from where it was held, unless
	// one of the user's own is kept for it (the rule's angle is kept up to
	// date while it follows the Sun).
	if (key === "autoEps" && !value && st.eps === DEFAULT_STATE.eps)
		next.eps = clamp(Math.round(effectiveObliquity(st) * 100) / 100, 21, 25);
	if (key === "limitAuto" && !value && st.limitDec === DEFAULT_STATE.limitDec)
		next.limitDec = clamp(Math.round(-effectiveObliquity(st) * 2) / 2, -70, -5);
	return next;
}

function apply(st: AstrolabeState, action: Action): AstrolabeState {
	switch (action.type) {
		case "set":
			// The slider runs from 0h to 24h, so moving it right always turns
			// the rete on, and the clock forward.
			if (action.key === "lst")
				return turnRete(st, ((action.value as number) - st.lst) * 15);
			return setField(st, action.key, action.value);
		case "rotateRete":
			return turnRete(st, hemisphereSign(st) * action.delta);
		case "rotateRule":
			return {
				...st,
				ruleAngle: norm360(st.ruleAngle + action.delta),
				ruleSun: false,
			};
		case "rotateAlidade":
			return {
				...st,
				alidadeAngle: turnAlidade(st.alidadeAngle, action.delta),
			};
		case "now":
			return { ...st, dt: nowLocal(), followNow: true };
		case "tick": {
			if (!st.followNow) return st;
			const dt = nowLocal();
			return dt === st.dt ? st : { ...st, dt };
		}
		case "reset":
			return freshState();
	}
}

/**
 * Turning the rete sets the date and time; any other change of the date or
 * the longitude turns the rete to match.
 */
export function reducer(st: AstrolabeState, action: Action): AstrolabeState {
	const next = apply(st, action);
	const turned =
		action.type === "rotateRete" ||
		(action.type === "set" && action.key === "lst");
	const moved =
		next.dt !== st.dt ||
		next.lon !== st.lon ||
		action.type === "reset" ||
		action.type === "now";
	return withDerived(next, moved && !turned);
}
