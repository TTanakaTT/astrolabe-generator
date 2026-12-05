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
	starNames: ["none", "en", "ja"],
	zodiac: ["la", "en", "ja", "symbol"],
	zodiacRing: ["none", "la", "en", "ja", "symbol"],
	calendar: ["none", "la", "en", "ja"],
} as const satisfies Partial<Record<StateKey, readonly string[]>>;
type TextKey = keyof typeof TEXT_CHOICES;

/** Keys of older links that no setting has now; read only to upgrade them. */
const OLD_KEYS = ["chartLang", "lang", "zodiacStyle"];

const isChartLang = (v: unknown): v is ChartLang =>
	v === "en" || v === "ja" || v === "la";

/**
 * Older versions engraved every word in one language (`chartLang`, earlier
 * `lang`, "auto" following the interface), switched the plate's labels, the
 * star names, the ring of the zodiac and the calendar only on or off, and
 * drew the signs on the rete and the back alike, named or as symbols
 * (`zodiacStyle`). Such links open with each part's words in that language
 * and the signs as they were, keeping what they had switched off. Values not
 * understood fall back to the defaults.
 */
function upgradeText(
	out: Record<string, unknown>,
	old: Readonly<Record<string, string>>,
	given: ReadonlySet<string>,
	ui: ChartLang,
): void {
	const legacy = OLD_KEYS.some((k) => k in old);
	const said = old.chartLang ?? old.lang;
	const lang: ChartLang =
		said === "auto" ? ui : isChartLang(said) ? said : "la";
	const style = old.zodiacStyle;
	const signs =
		style === "symbol" ? "symbol" : isChartLang(style) ? style : lang;
	const as: Record<TextKey, string> = {
		plateLabels: lang,
		starNames: lang === "ja" ? "ja" : "en",
		zodiac: signs,
		zodiacRing: signs,
		calendar: lang,
	};
	for (const k of Object.keys(TEXT_CHOICES) as TextKey[]) {
		const choices: readonly string[] = TEXT_CHOICES[k];
		const v = out[k];
		if ((v === "0" || v === "false") && choices.includes("none"))
			out[k] = "none";
		else if (v === "1" || v === "true" || (legacy && !given.has(k)))
			out[k] = as[k];
		else if (k === "starNames" && v === "roman") out[k] = "en";
		else if (typeof v !== "string" || !choices.includes(v))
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
	const old: Record<string, string> = {};
	for (const part of h.split("&")) {
		const [k, raw] = part.split("=");
		if (raw === undefined) continue;
		const v = decodeURIComponent(raw);
		if (OLD_KEYS.includes(k)) old[k] = v;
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
	upgradeText(out, old, given, ui);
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
