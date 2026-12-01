import type { AstrolabeState } from "../state/types";
import { ROMAN_HOURS, ROUT, W_HOUR } from "./constants";
import { rimLight, sheen } from "./finish";
import type { Geometry } from "./geometry";
import { circ, textAt, tick } from "./svg";

function hourLabel(h: number, style: AstrolabeState["hourStyle"]): string {
	if (style === "roman") return ROMAN_HOURS[h % 12];
	if (style === "arabic") return String(h % 12 || 12);
	if (style === "24") return String(h === 0 ? 24 : h);
	return String(h);
}

/**
 * Front limb (mater rim) with the hour scale and the degree scale. A scale
 * left off takes no room: the plate is made larger instead.
 */
export function limbSvg(g: Geometry): string {
	const { s, st } = g;
	const { R, R1, R2 } = g.dims;
	let o = circ(0, 0, ROUT, "k m-mater");
	if (st.finish === "color") o += sheen(ROUT) + rimLight(ROUT);
	o += circ(0, 0, R2, "n");
	if (R1 < R2) o += circ(0, 0, R1, "n");

	if (st.hourStyle !== "none") {
		const div = st.hourDiv;
		for (let i = 0; i < 24 * div; i++) {
			const t = i / div;
			const th = s * 15 * (t - 12);
			if (i % div === 0) {
				o += tick(R, R + 6, th, "n") + tick(R1 - 3, R1, th, "n");
				o += textAt(
					R + W_HOUR / 2 + 1.5,
					th,
					hourLabel(Math.round(t) % 24, st.hourStyle),
					9,
				);
			} else {
				const half = div % 2 === 0 && i % (div / 2) === 0;
				o += tick(R, R + (half ? 4.5 : 2.8), th, "t");
			}
		}
	}

	if (st.degStyle !== "none") {
		for (let d = 0; d < 360; d++) {
			const th = s * d;
			const L = d % 10 === 0 ? 8 : d % 5 === 0 ? 5.5 : 3;
			o += tick(R2 - L, R2, th, d % 5 === 0 ? "n" : "t");
			if (d % 10 === 0) {
				const lab = st.degStyle === "360" ? d : Math.abs(90 - (d % 180));
				o += textAt(R1 + 6, th, lab, 6.5);
			}
		}
	}
	return `<g id="limb">${o}</g>`;
}
