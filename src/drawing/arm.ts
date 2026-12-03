import { round2 as n } from "../astro/math";

/** Straight bar, or cranked so that each arm lies to one side of the reading edge. */
export type ArmShape = "straight" | "crank";
/** Pointed at both ends, or at one end with the other rounded off at the hub. */
export type ArmEnds = "both" | "one";

export interface ArmOptions {
	/** Distance from the centre to the tip. */
	length: number;
	/**
	 * Width on each side of the reading edge for a straight bar; width of
	 * each arm for a cranked one.
	 */
	width: number;
	/** Length of the tapered point. */
	taper: number;
	shape: ArmShape;
	ends: ArmEnds;
	/** Half the height of the block joining the arms of a cranked bar. */
	crankHub: number;
	/**
	 * Radius of the round boss about the centre, where the pin passes
	 * through. Where the bar is narrower than the boss, its outline swells
	 * round it, so that bar and boss are one piece of metal.
	 */
	hub: number;
}

/**
 * Outline of a rule or alidade turning about the centre, drawn upright with
 * its pointed (or only) end at the top. The reading edge is the line x = 0
 * through the centre: down the middle of a straight bar, and along the inner
 * edge of each arm of a cranked one, the upper arm on the right and the lower
 * on the left.
 */
export function armPath(o: ArmOptions): string {
	const { length: L, width: w, taper: t, crankHub: h, hub: r } = o;
	const tip = `M0,${n(-L)}`;
	if (o.shape === "straight") {
		const upper = `${tip}L${n(w)},${n(-L + t)}`;
		const back = `V${n(-L + t)}Z`;
		if (r <= w)
			return o.ends === "both"
				? `${upper}V${n(L - t)}L0,${n(L)}L${n(-w)},${n(L - t)}${back}`
				: `${upper}V0A${n(w)},${n(w)} 0 0 1 ${n(-w)},0${back}`;
		// Where each side of the bar meets the boss.
		const y = n(Math.sqrt(r * r - w * w));
		const arc = (large: number, x: number, to: number) =>
			`A${n(r)},${n(r)} 0 ${large} 1 ${n(x)},${to}`;
		return o.ends === "both"
			? `${upper}V${-y}${arc(0, w, y)}V${n(L - t)}L0,${n(L)}L${n(-w)},${n(L - t)}V${y}${arc(0, -w, -y)}${back}`
			: `${upper}V${-y}${arc(1, -w, -y)}${back}`;
	}
	return o.ends === "both"
		? `${tip}L${n(w)},${n(-L + t)}V${n(h)}H0V${n(L)}L${n(-w)},${n(L - t)}V${n(-h)}H0Z`
		: `${tip}L${n(w)},${n(-L + t)}V0A${n(w)},${n(w)} 0 0 1 ${n(-w)},0A${n(w)},${n(w)} 0 0 1 0,${n(-w)}Z`;
}
