import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./reducedMotion";

/**
 * The frame a drawing is fitted into: its size in pixels, and how far it
 * stands from where the frame now lies on the page.
 */
export interface Frame {
	w: number;
	h: number;
	dx: number;
	dy: number;
}

const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** The frame `k` of the way from `a` to `b`, eased. */
export function frameBetween(a: Frame, b: Frame, k: number): Frame {
	const e = easeOut(Math.min(Math.max(k, 0), 1));
	const at = (p: number, q: number) => p + (q - p) * e;
	return {
		w: at(a.w, b.w),
		h: at(a.h, b.h),
		dx: at(a.dx, b.dx),
		dy: at(a.dy, b.dy),
	};
}

export const sameFrame = (a: Frame, b: Frame) =>
	a.w === b.w && a.h === b.h && a.dx === b.dx && a.dy === b.dy;

/**
 * A frame that glides over `duration` milliseconds to each one it is sent
 * to, starting from where it stands, moved by `shift` when the frame itself
 * has moved on the page. The first frame, and every frame when the user
 * prefers reduced motion, is taken at once.
 */
export function useGlide(duration: number) {
	const [frame, setFrame] = useState<Frame>({ w: 1, h: 1, dx: 0, dy: 0 });
	const current = useRef<Frame | null>(null);
	const raf = useRef(0);

	const glide = useCallback(
		(to: Frame, shift: { x: number; y: number } = { x: 0, y: 0 }) => {
			cancelAnimationFrame(raf.current);
			const now = current.current;
			if (now === null || prefersReducedMotion()) {
				current.current = to;
				setFrame(to);
				return;
			}
			const from = { ...now, dx: now.dx + shift.x, dy: now.dy + shift.y };
			let start: number | null = null;
			const step = (t: number) => {
				start ??= t;
				const k = (t - start) / duration;
				const next = k >= 1 ? to : frameBetween(from, to, k);
				current.current = next;
				setFrame(next);
				if (k < 1) raf.current = requestAnimationFrame(step);
			};
			// The first step is taken now, so that the frame never shows for
			// a moment at its new place.
			current.current = from;
			setFrame(from);
			raf.current = requestAnimationFrame(step);
		},
		[duration],
	);

	useEffect(() => () => cancelAnimationFrame(raf.current), []);

	return [frame, glide] as const;
}
