import {
	type CSSProperties,
	type PointerEvent,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";
import { scrollForSlider, scrollFraction } from "./gauge";

interface Props {
	/** The box whose content scrolls behind the frame. */
	target: RefObject<HTMLElement | null>;
}

/**
 * A slider running in a slot cut into the frame, in place of a scroll bar:
 * it shows how far down the plate has been moved and can be pushed along the
 * slot to move it. The box still scrolls by wheel, touch and keyboard as
 * usual; the slider follows. It is left out while everything fits.
 */
export function ScrollGauge({ target }: Props) {
	const [at, setAt] = useState<number | null>(null);
	const slot = useRef<HTMLSpanElement>(null);
	const slider = useRef<HTMLSpanElement>(null);
	// Where along the slider it was taken hold of, while it is being moved.
	const grip = useRef<number | null>(null);

	useEffect(() => {
		const box = target.current;
		if (!box) return;
		const update = () =>
			setAt(scrollFraction(box.scrollTop, box.scrollHeight, box.clientHeight));
		update();
		box.addEventListener("scroll", update, { passive: true });
		const resize = new ResizeObserver(update);
		resize.observe(box);
		for (const child of box.children) resize.observe(child);
		return () => {
			box.removeEventListener("scroll", update);
			resize.disconnect();
		};
	}, [target]);

	const moveTo = (clientY: number) => {
		const box = target.current;
		const s = slot.current;
		const k = slider.current;
		if (!box || !s || !k || grip.current === null) return;
		const travel = s.clientHeight - k.offsetHeight;
		const top = clientY - s.getBoundingClientRect().top - grip.current;
		box.scrollTop = scrollForSlider(
			top,
			travel,
			box.scrollHeight - box.clientHeight,
		);
	};

	const onPointerDown = (e: PointerEvent<HTMLSpanElement>) => {
		const k = slider.current;
		if (!k || e.button !== 0) return;
		e.preventDefault();
		const r = k.getBoundingClientRect();
		// Taken by the slider, it moves from where it was held; pressed
		// elsewhere in the slot, it comes to the pointer.
		grip.current = e.target === k ? e.clientY - r.top : k.offsetHeight / 2;
		e.currentTarget.setPointerCapture(e.pointerId);
		moveTo(e.clientY);
	};

	const onPointerMove = (e: PointerEvent<HTMLSpanElement>) => {
		if (grip.current !== null) moveTo(e.clientY);
	};

	const release = () => {
		grip.current = null;
	};

	if (at === null) return null;
	return (
		<div className="gauge" aria-hidden="true">
			<span
				ref={slot}
				className="gauge-slot"
				style={{ "--at": at } as CSSProperties}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={release}
				onPointerCancel={release}
			>
				<span ref={slider} className="gauge-slider" />
			</span>
		</div>
	);
}
