import { DEFAULT_STATE, freshState } from "./defaults";
import { siderealTime, turnBetween, turnRete, withDerived } from "./derive";
import { isResolution } from "./sizes";
import type { AstrolabeState, ChartLang, StateKey } from "./types";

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

/** The values each setting of the words on the instrument may take. */
const TEXT_CHOICES = {
	plateLabels: ["none", "la", "en", "ja"],
	starNames: ["none", "roman", "ja"],
	zodiacStyle: ["la", "en", "ja", "symbol"],
	calendar: ["none", "la", "en", "ja"],
} as const satisfies Partial<Record<StateKey, readonly string[]>>;

const isChartLang = (v: unknown): v is ChartLang =>
	v === "en" || v === "ja" || v === "la";

/**
 * Older versions engraved every word in one language (`chartLang`, earlier
 * `lang`, "auto" following the interface), and only switched the plate's
 * labels, the star names and the calendar on or off, and the zodiac between
 * names and symbols. Such links open with each of them in that language.
 * Anything else not understood falls back to the default.
 */
function upgradeText(
	out: Record<string, unknown>,
	given: ReadonlySet<string>,
	ui: ChartLang,
): void {
	const old = given.has("chartLang") ? out.chartLang : out.lang;
	const lang: ChartLang = old === "auto" ? ui : isChartLang(old) ? old : "la";
	const legacy = given.has("chartLang") || given.has("lang");
	delete out.chartLang;
	delete out.lang;
	const named = {
		plateLabels: lang,
		starNames: lang === "ja" ? "ja" : "roman",
		zodiacStyle: lang,
		calendar: lang,
	};
	for (const k of Object.keys(TEXT_CHOICES) as (keyof typeof TEXT_CHOICES)[]) {
		const v = out[k];
		if (v === "0" || v === "false") out[k] = "none";
		else if (
			v === "1" ||
			v === "true" ||
			v === "name" ||
			(legacy && !given.has(k))
		)
			out[k] = named[k];
		else if (!(TEXT_CHOICES[k] as readonly unknown[]).includes(v))
			out[k] = DEFAULT_STATE[k];
	}
}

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

/**
 * The settings in a link. `ui`, the interface's language, is the language
 * of the words in an older link that had them follow the interface.
 */
export function stateFromHash(
	hash: string,
	ui: ChartLang = "en",
): AstrolabeState {
	const out: Record<string, unknown> = { ...freshState() };
	const h = hash.replace(/^#/, "");
	if (!h) return out as unknown as AstrolabeState;
	const given = new Set<string>();
	for (const part of h.split("&")) {
		const [k, raw] = part.split("=");
		if (raw === undefined) continue;
		const v = decodeURIComponent(raw);
		if (k === "chartLang" || k === "lang") {
			out[k] = v;
			given.add(k);
			continue;
		}
		if (!(k in DEFAULT_STATE)) continue;
		given.add(k);
		const type = typeof DEFAULT_STATE[k as StateKey];
		if (type === "boolean") out[k] = v === "1" || v === "true";
		else if (type === "number") {
			const x = parseFloat(v);
			if (Number.isFinite(x)) out[k] = x;
		} else out[k] = v;
	}
	upgradeView(out);
	upgradeText(out, given, ui);
	if (!isResolution(out.resolution)) out.resolution = DEFAULT_STATE.resolution;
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
