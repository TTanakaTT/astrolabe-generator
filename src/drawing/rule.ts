import { round2 as n } from "../astro/math";
import { R1 } from "./constants";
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
 * southern sky.
 */
function declinationScale(g: Geometry, w: number): string {
	let o = "";
	for (let de = Math.ceil(g.lim); de <= DEC_TOP; de++) {
		const major = de % 10 === 0;
		const mid = de % 5 === 0;
		if (!mid && de > DEC_FINE_UNTIL) continue;
		const r = g.rad(de);
		const len = w * (major ? 0.7 : mid ? 0.5 : 0.3);
		o += line(0, -r, len, -r);
		if (major && de <= DEC_LABEL_TOP)
			o += text(n(-w * 0.45), -r, signed(g.s * de), 4.2, { rot: -90 });
	}
	return o;
}

/**
 * The rule (straight-edge) on the front, drawn unrotated, with a declination
 * scale when the plate's geometry is given.
 */
export function ruleSvg(g: Geometry | null): string {
	const L = R1 - 1;
	const w = g ? 7 : 5;
	const d = `M0,${-L}L${w},${-L + 16}V${L - 16}L0,${L}L${-w},${L - 16}V${-L + 16}Z`;
	return (
		`<path class="rb" d="${d}"/>${line(0, -L, 0, L, "t")}` +
		(g ? declinationScale(g, w) : "") +
		`${circ(0, 0, 6, "n fw")}${circ(0, 0, 1.6, "t")}`
	);
}
