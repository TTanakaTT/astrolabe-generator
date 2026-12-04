import { DEFAULT_STATE, freshState } from "./defaults";
import { siderealTime, turnBetween, turnRete, withDerived } from "./derive";
import { nearestDiameter } from "./sizes";
import type { AstrolabeState, StateKey } from "./types";

/**
 * The state is stored in the URL fragment as `key=value` pairs, keeping only
 * values that differ from the defaults so that links stay short. The date is
 * stored only when it is not following the present moment.
 */
export function stateToHash(st: AstrolabeState): string {
	const parts: string[] = [];
	for (const k of Object.keys(DEFAULT_STATE) as StateKey[]) {
		const v = st[k];
		if (k === "dt" ? st.followNow : v === DEFAULT_STATE[k]) continue;
		// The rete's turn follows from the date and the longitude, when there
		// is a valid date.
		if (k === "lst" && siderealTime(st) !== null) continue;
		if (k === "ruleAngle" && st.ruleSun) continue;
		const raw =
			typeof v === "boolean"
				? v
					? 1
					: 0
				: typeof v === "number"
					? +v.toFixed(4)
					: v;
		parts.push(`${k}=${encodeURIComponent(raw)}`);
	}
	return `#${parts.join("&")}`;
}

/** Keys renamed since earlier versions, so that old links keep working. */
const LEGACY_KEYS: Record<string, StateKey> = { lang: "chartLang" };

/**
 * Older versions had separate "plate" and "rete" views; both now open the
 * front with the rete taken off the plate.
 */
function upgradeView(out: Record<string, unknown>): void {
	if (out.view === "plate" || out.view === "rete") {
		out.view = "front";
		out.separated = true;
	} else if (out.view !== "back") out.view = "front";
}

export function stateFromHash(hash: string): AstrolabeState {
	const out: Record<string, unknown> = { ...freshState() };
	const h = hash.replace(/^#/, "");
	if (!h) return out as unknown as AstrolabeState;
	for (const part of h.split("&")) {
		const [key, raw] = part.split("=");
		const k = LEGACY_KEYS[key] ?? key;
		if (!(k in DEFAULT_STATE) || raw === undefined) continue;
		const v = decodeURIComponent(raw);
		const type = typeof DEFAULT_STATE[k as StateKey];
		if (type === "boolean") out[k] = v === "1" || v === "true";
		else if (type === "number") {
			const x = parseFloat(v);
			if (Number.isFinite(x)) out[k] = x;
		} else out[k] = v;
	}
	upgradeView(out);
	// Any size could be typed in before; it is now one of a few.
	out.diameter = nearestDiameter(out.diameter as number);
	// Older links always carried the date and had no notion of following the
	// present moment; they open at the date they were made for.
	if (/(^|&)dt=/.test(h) && !/(^|&)followNow=/.test(h)) out.followNow = false;
	const st = out as unknown as AstrolabeState;
	// Older links could turn the rete apart from the date; the clock is moved
	// to where the rete stood (0h when the link left the turn out).
	if (/(^|&)linkTime=(0|false)(&|$)/.test(h)) {
		const at = withDerived(st);
		return turnRete(at, turnBetween(at.lst, st.lst));
	}
	return st;
}

export function writeHash(st: AstrolabeState): void {
	history.replaceState(null, "", stateToHash(st));
}
