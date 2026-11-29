import { useEffect, useRef, useState } from "react";

const easeInOut = (k: number) =>
	k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

function prefersReducedMotion(): boolean {
	return (
		typeof matchMedia === "function" &&
		matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * A number that moves smoothly to `target`, taking `duration` milliseconds
 * for a full step of 1. Jumps straight there when the user prefers reduced
 * motion.
 */
export function useTween(target: number, duration: number): number {
	const [value, setValue] = useState(target);
	const current = useRef(target);

	useEffect(() => {
		const from = current.current;
		if (from === target) return;
		const span = Math.abs(target - from) * duration;
		if (span <= 0 || prefersReducedMotion()) {
			current.current = target;
			setValue(target);
			return;
		}
		let start: number | null = null;
		let frame = 0;
		const step = (now: number) => {
			start ??= now;
			const k = Math.min(1, (now - start) / span);
			current.current = from + (target - from) * easeInOut(k);
			setValue(current.current);
			if (k < 1) frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	}, [target, duration]);

	return value;
}
