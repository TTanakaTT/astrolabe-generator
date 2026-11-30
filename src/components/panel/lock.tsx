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

/**
 * Tugs at the switch holding a value someone tried to move: its knob gives
 * twice toward off and springs back each time, as a held switch would. A tug
 * still under way is left to finish, so a drag does not stack them up.
 */
export function tugAtSwitch(id: string) {
	const input = document.getElementById(id);
	if (!input || prefersReducedMotion()) return;
	if (input.getAnimations({ subtree: true }).length > 0) return;
	input.animate(
		// Moved by transform, which the compositor draws smoothly even on
		// phones; the strip in the slot stays where it is meanwhile.
		[
			{ transform: "none" },
			{ transform: "translateX(-7px)", offset: 0.18 },
			{ transform: "none", offset: 0.42 },
			{ transform: "translateX(-5px)", offset: 0.6 },
			{ transform: "none" },
		],
		{ duration: 760, easing: "ease-in-out", pseudoElement: "::before" },
	);
}
