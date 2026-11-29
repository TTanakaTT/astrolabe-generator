import { isLeapYear, jdCal, sunLon } from "../astro/astronomy";
import { cos, round2 as n, norm360, sin } from "../astro/math";
import { chartYear } from "../state/derive";
import { type ArmShape, armPath } from "./arm";
import { RIM, ROUT, ZODIAC_SYMBOLS } from "./constants";
import type { Geometry } from "./geometry";
import { circ, line, text, textAt, tick } from "./svg";

/** The back of the instrument: scales, calendar, sine quadrant and shadow square. */
export function backSvg(g: Geometry): string {
	const { st, text: T } = g;
	const rA0 = ROUT - RIM;
	const rA1 = rA0 - 16;
	const rB0 = rA1;
	const rB1 = rB0 - 11;
	const rB2 = rB1 - 15;
	const rC0 = rB2;
	const rC1 = rC0 - 11;
	const rC2 = rC1 - 15;
	const rIn = rC2;
	// Vernal equinox on the left, increasing clockwise.
	const thB = (lam: number) => norm360(270 + lam);

	let o =
		circ(0, 0, ROUT, "k fw") +
		circ(0, 0, rA0, "n") +
		circ(0, 0, rA1, "n") +
		circ(0, 0, rB2, "n") +
		circ(0, 0, rC2, "n");

	if (st.altScale) {
		for (let d = 0; d < 360; d++) {
			const L = d % 10 === 0 ? 7 : d % 5 === 0 ? 5 : 2.8;
			o += tick(rA0 - L, rA0, d, d % 5 === 0 ? "n" : "t");
			if (d % 10 === 0) o += textAt(rA1 + 4.4, d, Math.abs(90 - (d % 180)), 6);
		}
	}

	if (st.zodiacRing) {
		o += circ(0, 0, rB1, "t");
		for (let lam = 0; lam < 360; lam++) {
			const th = thB(lam);
			if (lam % 30 === 0) {
				o += tick(rB2, rB0, th, "n");
				continue;
			}
			const L = lam % 10 === 0 ? 8 : lam % 5 === 0 ? 5.5 : 3;
			o += tick(rB0 - L, rB0, th, lam % 5 === 0 ? "n" : "t");
		}
		const symbol = st.zodiacStyle === "symbol";
		for (let k = 0; k < 12; k++) {
			o += textAt(
				(rB1 + rB2) / 2,
				thB(15 + 30 * k),
				symbol ? ZODIAC_SYMBOLS[k] : T.zodiac[k],
				symbol ? 10 : 7.6,
			);
		}
	}

	if (st.calendar) {
		o += circ(0, 0, rC1, "t");
		const y = chartYear(st);
		const ml = [
			31,
			isLeapYear(y) ? 29 : 28,
			31,
			30,
			31,
			30,
			31,
			31,
			30,
			31,
			30,
			31,
		];
		for (let m = 1; m <= 12; m++) {
			for (let dd = 1; dd <= ml[m - 1]; dd++) {
				const th = thB(sunLon(jdCal(y, m, dd)));
				if (dd === 1) {
					o += tick(rC2, rC0, th, "n");
					continue;
				}
				const L = dd % 10 === 0 ? 5.2 : dd % 5 === 0 ? 4 : 2.5;
				o += tick(rC0 - L, rC0, th, dd % 5 === 0 ? "n" : "t");
				if (dd % 10 === 0 && dd < 30) o += textAt(rC0 - 8.2, th, dd, 4.8);
			}
			o += textAt(
				(rC1 + rC2) / 2,
				thB(sunLon(jdCal(y, m, 16))),
				T.months[m - 1],
				7.6,
			);
		}
	}

	o += line(-rIn, 0, rIn, 0, "n") + line(0, -rIn, 0, rIn, "n");

	// Sine quadrant (upper left).
	if (st.sineQ) {
		const N = 12;
		for (let k = 1; k < N; k++) {
			const c = k % 3 === 0 ? "n" : "t";
			const v = (rIn * k) / N;
			const e = Math.sqrt(rIn * rIn - v * v);
			o += line(-v, 0, -v, -e, c) + line(0, -v, -e, -v, c);
		}
	}

	// Unequal-hour arcs (upper right).
	if (st.hourArcs) {
		for (let h = 1; h <= 6; h++) {
			const a = 15 * h;
			const D = rIn / sin(a);
			const end = [rIn * cos(a), -rIn * sin(a)];
			o += `<path class="${h === 6 ? "n" : "t"}" d="M0,0A${n(D / 2)},${n(D / 2)} 0 0 0 ${n(end[0])},${n(end[1])}"/>`;
			const la = a - (h === 6 ? 3 : 4);
			o += text((rIn - 7) * cos(la), -(rIn - 7) * sin(la), h, 5.6, {
				halo: true,
			});
		}
	}

	// Shadow square (lower half).
	if (st.shadow) {
		const sq = rIn * 0.66;
		const b = 7;
		const si = sq - b;
		o += `<path class="n" d="M${n(-sq)},0V${n(sq)}H${n(sq)}V0"/>`;
		o += `<path class="t" d="M${n(-si)},0V${n(si)}H${n(si)}V0"/>${line(0, 0, 0, sq, "n")}`;
		for (let k = 1; k <= 12; k++) {
			const c = k % 3 === 0 ? "n" : "t";
			const f = k / 12;
			for (const sx of [-1, 1]) {
				o += line(sx * si, si * f, sx * sq, sq * f, c); // vertical side (umbra versa)
				if (k < 12) o += line(sx * si * f, si, sx * sq * f, sq, c); // bottom side (umbra recta)
				if (k % 3 === 0) {
					o += text(sx * (sq + 3), sq * f, k, 5.6, {
						anchor: sx < 0 ? "end" : "start",
					});
					if (k < 12) o += text(sx * sq * f, sq + 5.5, k, 5.6);
				}
			}
		}
		o +=
			text(-si + 6, si / 2, "UMBRA VERSA", 5.6, { rot: -90 }) +
			text(si - 6, si / 2, "UMBRA VERSA", 5.6, { rot: 90 });
		o +=
			text(-si / 2, si - 6, "UMBRA RECTA", 5.6) +
			text(si / 2, si - 6, "UMBRA RECTA", 5.6);
	}

	o += circ(0, 0, 2.2, "n");
	return `<g id="back">${o}</g>`;
}

/**
 * The alidade (sighting rule) on the back, straight or cranked, with a sight
 * vane on each arm.
 */
export function alidadeSvg(alt: number, shape: ArmShape): string {
	const L = ROUT - RIM - 1;
	const sy = L * 0.6;
	const d = armPath({
		length: L,
		width: shape === "crank" ? 10 : 6,
		taper: 18,
		shape,
		ends: "both",
		crankHub: 11,
	});
	let o = `<path class="rb" d="${d}"/>${line(0, -L, 0, L, "t")}`;
	for (const y of [-sy, sy])
		o += `<rect class="n fw" x="-10" y="${n(y - 3)}" width="20" height="6"/>${circ(0, y, 1.3, "t")}`;
	o += circ(0, 0, 6.5, "n fw") + circ(0, 0, 1.6, "t");
	return `<g id="alidade" transform="rotate(${n(90 - alt)})">${o}</g>`;
}
