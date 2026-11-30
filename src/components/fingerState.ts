/** What the finger is doing over the controls. */
export type FingerState = "away" | "over" | "pressing";

/**
 * Whether a fingertip's shadow falls on the controls, and how: a mouse or pen
 * held over something that can be pressed casts a soft shadow, which draws in
 * and sharpens while the button is held. A touch has no hover, and the finger
 * itself hides where it lands, so it casts none.
 */
export function fingerState(
	pointerType: string,
	overPressable: boolean,
	pressing: boolean,
): FingerState {
	if (pointerType === "touch" || !overPressable) return "away";
	return pressing ? "pressing" : "over";
}
