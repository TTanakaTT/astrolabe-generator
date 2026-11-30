import { useEffect, useRef } from "react";
import { fingerState } from "./fingerState";

/** What a fingertip can press: keys, buttons, tabs, switches and faders. */
const PRESSABLE = ".bank, .push, .key, .ptab, .row.check, input[type='range']";

/** Whether the element under the pointer is a control that can be pressed now. */
function overPressable(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false;
	const control = target.closest(PRESSABLE);
	if (!control) return false;
	return !(
		control.matches(":disabled") ||
		control.closest("[data-disabled='true']") ||
		control.querySelector(":scope > input:disabled")
	);
}

/**
 * In place of a change of colour under the pointer, the shadow of a fingertip
 * held over the controls: it follows the pointer, falling below and to the
 * right of it as from a light above and to the left, and draws in and
 * sharpens as the finger comes down to press.
 */
export function FingerShadow() {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const shadow = ref.current;
		if (!shadow) return;
		let x = 0;
		let y = 0;
		let type = "mouse";
		let over = false;
		let pressing = false;
		let frame = 0;

		const draw = () => {
			frame = 0;
			shadow.style.transform = `translate(${x}px, ${y}px)`;
			shadow.dataset.state = fingerState(type, over, pressing);
		};
		const update = (e: PointerEvent) => {
			x = e.clientX;
			y = e.clientY;
			type = e.pointerType;
			over = overPressable(e.target);
			if (!frame) frame = requestAnimationFrame(draw);
		};
		const press = (e: PointerEvent) => {
			pressing = true;
			update(e);
		};
		const release = (e: PointerEvent) => {
			pressing = false;
			update(e);
		};
		const leave = () => {
			over = false;
			if (!frame) frame = requestAnimationFrame(draw);
		};

		window.addEventListener("pointermove", update, { passive: true });
		window.addEventListener("pointerdown", press, { passive: true });
		window.addEventListener("pointerup", release, { passive: true });
		window.addEventListener("pointercancel", release, { passive: true });
		document.documentElement.addEventListener("pointerleave", leave);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("pointermove", update);
			window.removeEventListener("pointerdown", press);
			window.removeEventListener("pointerup", release);
			window.removeEventListener("pointercancel", release);
			document.documentElement.removeEventListener("pointerleave", leave);
		};
	}, []);

	return (
		<div ref={ref} className="finger-shadow" data-state="away" aria-hidden />
	);
}
