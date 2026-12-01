import { round2 as n } from "../astro/math";
import type { AstrolabeState } from "../state/types";
import { armPath } from "./arm";
import type { ArmArt } from "./back";
import type { Geometry } from "./geometry";
import { circ, line, text } from "./svg";

/** Declination of the innermost tick, near the hub. */
const DEC_TOP = 80;
/** Beyond this declination the ticks crowd together, so only every 5° is cut. */
const DEC_FINE_UNTIL = 60;
/** The innermost labelled declination, clear of the hub. */
const DEC_LABEL_TOP = 70;

const signed = (v: number) => (v < 0 ? `−${-v}` : String(v));

/**
 * Declination scale along the reading edge of the rule's upper arm, from the
 * plate's outer circle in towards the pole. The ticks sit on the same circles
 * as the plate's declination circles; on a southern plate they count the
 * southern sky. Ticks run right from the edge, up to `tick` long, and the
 * numbers stand at `labelX`.
 */
function declinationScale(g: Geometry, tick: number, labelX: number): string {
	let o = "";
	for (let de = Math.ceil(g.lim); de <= DEC_TOP; de++) {
		const major = de % 10 === 0;
		const mid = de % 5 === 0;
		if (!mid && de > DEC_FINE_UNTIL) continue;
		const r = g.rad(de);
		const len = tick * (major ? 1 : mid ? 0.7 : 0.42);
		o += line(0, -r, n(len), -r);
		if (major && de <= DEC_LABEL_TOP)
			o += text(n(labelX), -r, signed(g.s * de), 4.2, { rot: -90 });
	}
	return o;
}

/**
 * The rule on the front, drawn unrotated, in the chosen shape, reaching to
 * `reach`, with a declination scale when the plate's geometry is given. A
 * rule carrying the scale is made wider to hold its numbers.
 */
export function ruleSvg(
	st: Pick<AstrolabeState, "ruleShape" | "ruleEnds">,
	reach: number,
	g: Geometry | null,
): ArmArt {
	const L = reach - 1;
	const crank = st.ruleShape === "crank";
	const w = crank ? (g ? 11 : 8) : g ? 7 : 5;
	const d = armPath({
		length: L,
		width: w,
		taper: 16,
		shape: st.ruleShape,
		ends: st.ruleEnds,
		crankHub: 10,
	});
	const scale = g
		? crank
			? declinationScale(g, w * 0.42, w * 0.72)
			: declinationScale(g, w * 0.7, -w * 0.45)
		: "";
	const edgeEnd = st.ruleEnds === "both" ? L : 0;
	return {
		art:
			`<path class="rb m-rule" d="${d}"/>${line(0, -L, 0, edgeEnd, "t")}${scale}` +
			`${circ(0, 0, 6, "n m-rule")}${circ(0, 0, 1.6, "t")}`,
		silhouette: `<path class="sil" d="${d}"/>${circ(0, 0, 6, "sil")}`,
	};
}
