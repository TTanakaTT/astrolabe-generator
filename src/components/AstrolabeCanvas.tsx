import {
	type PointerEvent,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { atan2, norm180 } from "../astro/math";
import {
	bestOrientation,
	type Orientation,
	type PartFrames,
	type Point,
	separationLayout,
	viewBoxString,
} from "../drawing/layout";
import type { Rotation, Scene } from "../drawing/scene";
import { starLabelsSvg } from "../drawing/starLabels";
import { rotate } from "../drawing/svg";
import { useTween } from "../hooks/useTween";
import { detentsPassed } from "../sound/detents";
import { playSound } from "../sound/sound";
import { SvgMarkup } from "./SvgMarkup";

/** Time for the rete to come fully off the plate, in milliseconds. */
const SEPARATE_MS = 1100;

/** Degrees between the clicks heard while turning a part. */
const DETENT_DEG = 2;

/** What a drag turns: the rete, or the arm (the rule or the alidade). */
export type DragTarget = "rete" | "arm";

interface Props {
	scene: Scene;
	rotation: Rotation;
	ariaLabel: string;
	/** Rete taken off the plate and shown beside it. */
	separated: boolean;
	/** What a drag turns, or null when dragging is disabled. */
	dragTarget: DragTarget | null;
	onRotate: (target: DragTarget, delta: number) => void;
}

const translate = (p: Point) => `translate(${p.x} ${p.y})`;

/**
 * Renders a scene. The artwork comes as pre-built SVG markup; only the
 * rotation and placement transforms change while dragging or while the rete
 * is taken off the plate.
 */
export function AstrolabeCanvas({
	scene,
	rotation,
	ariaLabel,
	separated,
	dragTarget,
	onRotate,
}: Props) {
	const boxRef = useRef<HTMLDivElement>(null);
	const reteLayer = useRef<SVGGElement>(null);
	const armLayer = useRef<SVGGElement>(null);
	const lastAngle = useRef<number | null>(null);
	/** Degrees turned in this drag, for the detent clicks. */
	const turned = useRef(0);
	const [dragging, setDragging] = useState(false);
	const [size, setSize] = useState({ w: 1, h: 1 });

	// Lay the separated parts out along the longer side of the frame.
	useLayoutEffect(() => {
		const box = boxRef.current;
		if (!box) return;
		const measure = () => setSize({ w: box.clientWidth, h: box.clientHeight });
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(box);
		return () => observer.disconnect();
	}, []);

	const frames: PartFrames = { plate: scene.frame, rete: scene.reteFrame };
	const orientation: Orientation = bestOrientation(size.w, size.h, frames);
	const t = useTween(separated ? 1 : 0, SEPARATE_MS);
	const layout = separationLayout(t, orientation, frames);

	const uprightLabels = useMemo(
		() =>
			scene.uprightStars
				? starLabelsSvg(scene.uprightStars, rotation.rete, scene.plateRadius)
				: null,
		[scene.uprightStars, scene.plateRadius, rotation.rete],
	);

	/** Angle of the pointer around the centre of the part being turned, clockwise from the top. */
	const angleAt = (e: PointerEvent, target: DragTarget): number | null => {
		const layer = (target === "rete" ? reteLayer : armLayer).current;
		const ctm = layer?.getScreenCTM();
		if (!ctm) return null;
		const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
		return atan2(p.x, -p.y);
	};

	const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
		if (!dragTarget) return;
		lastAngle.current = angleAt(e, dragTarget);
		turned.current = 0;
		e.currentTarget.setPointerCapture(e.pointerId);
		setDragging(true);
		e.preventDefault();
	};

	const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
		if (!dragging || !dragTarget || lastAngle.current === null) return;
		const a = angleAt(e, dragTarget);
		if (a === null) return;
		const delta = norm180(a - lastAngle.current);
		lastAngle.current = a;
		const from = turned.current;
		turned.current += delta;
		if (detentsPassed(from, turned.current, DETENT_DEG)) playSound("detent");
		onRotate(dragTarget, delta);
	};

	const endDrag = () => {
		lastAngle.current = null;
		setDragging(false);
	};

	const className = [
		"canvas",
		dragTarget ? "draggable" : "",
		dragging ? "dragging" : "",
	]
		.filter(Boolean)
		.join(" ");

	return (
		<div
			ref={boxRef}
			className={className}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={endDrag}
			onPointerCancel={endDrag}
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox={viewBoxString(layout.viewBox)}
				role="img"
				aria-label={ariaLabel}
			>
				<style>{scene.style}</style>
				<SvgMarkup tag="defs" markup={scene.defs} />
				<g transform={translate(layout.plate)}>
					<SvgMarkup markup={scene.base} />
				</g>
				{scene.rete !== null && (
					<g ref={reteLayer} transform={translate(layout.rete)}>
						<SvgMarkup
							id="rete"
							transform={rotate(rotation.rete)}
							markup={scene.rete}
						/>
						{uprightLabels !== null && (
							<SvgMarkup id="reteLabels" markup={uprightLabels} />
						)}
					</g>
				)}
				{scene.arm !== null && (
					<g ref={armLayer} transform={translate(layout.plate)}>
						<SvgMarkup
							id={scene.armId}
							transform={rotate(rotation.arm)}
							markup={scene.arm}
						/>
					</g>
				)}
			</svg>
		</div>
	);
}
