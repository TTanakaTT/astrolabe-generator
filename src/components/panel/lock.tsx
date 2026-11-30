import { prefersReducedMotion } from "../../hooks/reducedMotion";

/** A padlock, shut while its switch holds a value and open while it does not. */
export function LockIcon({ shut }: { shut: boolean }) {
	return (
		<svg className="lock-icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d={shut ? "M5 7V5a3 3 0 0 1 6 0v2" : "M5 7V5a3 3 0 0 1 5.8-1.1"} />
			<rect x="3" y="7" width="10" height="7.5" rx="1" />
			<path d="M8 10v1.8" />
		</svg>
	);
}

/** An animation of a switch's knob: its keyframes and timing. */
export interface Tug {
	keyframes: Keyframe[];
	options: KeyframeAnimationOptions;
}

/**
 * How a held switch answers an attempt to move its value. Its knob gives
 * twice toward off and springs back each time, moved by transform, which the
 * compositor draws smoothly even on phones. Where motion is to be reduced the
 * knob stays put and dims twice instead, so the answer is still seen.
 */
export function tugFor(reduced: boolean): Tug {
	if (reduced)
		return {
			keyframes: [
				{ filter: "none" },
				{ filter: "brightness(0.6)", offset: 0.25 },
				{ filter: "none", offset: 0.5 },
				{ filter: "brightness(0.6)", offset: 0.75 },
				{ filter: "none" },
			],
			options: { duration: 760, pseudoElement: "::before" },
		};
	return {
		keyframes: [
			{ transform: "none" },
			{ transform: "translateX(-7px)", offset: 0.18 },
			{ transform: "none", offset: 0.42 },
			{ transform: "translateX(-5px)", offset: 0.6 },
			{ transform: "none" },
		],
		options: {
			duration: 760,
			easing: "ease-in-out",
			pseudoElement: "::before",
		},
	};
}

/**
 * Tugs at the switch holding a value someone tried to move (see tugFor). A
 * tug still under way is left to finish, so a drag does not stack them up.
 */
export function tugAtSwitch(id: string) {
	const input = document.getElementById(id);
	if (!input) return;
	if (input.getAnimations({ subtree: true }).some((a) => a.id === "tug"))
		return;
	const { keyframes, options } = tugFor(prefersReducedMotion());
	input.animate(keyframes, { ...options, id: "tug" });
}
