export interface Tick {
	value: number;
	/** Position along the slider, from 0 (min) to 1 (max). */
	at: number;
	/** Long, labelled tick. */
	major: boolean;
}

const EPS = 1e-9;
// Adding 0 turns -0 into 0.
const tidy = (v: number) => Math.round(v * 1e6) / 1e6 + 0;

/** Ticks of a slider's scale: one every `minor`, with every `major` labelled. */
export function scaleTicks(
	min: number,
	max: number,
	major: number,
	minor: number,
): Tick[] {
	const ticks: Tick[] = [];
	const first = Math.ceil(min / minor - EPS);
	const last = Math.floor(max / minor + EPS);
	for (let i = first; i <= last; i++) {
		const value = tidy(i * minor);
		const q = value / major;
		ticks.push({
			value,
			at: (value - min) / (max - min),
			major: Math.abs(q - Math.round(q)) < 1e-6,
		});
	}
	return ticks;
}
