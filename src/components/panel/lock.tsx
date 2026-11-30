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
 * Tugs at the switch holding a value someone tried to move: its knob gives a
 * little toward off and springs back, and its padlock rattles. A tug still
 * under way is left to finish, so a drag does not stack them up.
 */
export function tugAtSwitch(id: string) {
	const input = document.getElementById(id);
	if (!input) return;
	if (input.getAnimations({ subtree: true }).length > 0) return;
	const icon = input.closest(".row")?.querySelector(".lock-icon");
	const timing = { duration: 420, easing: "ease-out" };
	icon?.animate(
		[
			{ transform: "rotate(0)" },
			{ transform: "rotate(-16deg)", offset: 0.25 },
			{ transform: "rotate(12deg)", offset: 0.55 },
			{ transform: "rotate(0)" },
		],
		timing,
	);
	if (prefersReducedMotion()) return;
	input.animate(
		[{ left: "21px" }, { left: "14px", offset: 0.35 }, { left: "21px" }],
		{ ...timing, pseudoElement: "::before" },
	);
}
