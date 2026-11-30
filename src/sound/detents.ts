/**
 * Number of detents passed in moving from `from` to `to`, with a detent at
 * every multiple of `step`. Used to click like a ratchet as something turns
 * or slides.
 */
export function detentsPassed(from: number, to: number, step: number): number {
	if (!(step > 0)) return 0;
	return Math.abs(Math.floor(to / step) - Math.floor(from / step));
}
