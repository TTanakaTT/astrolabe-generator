import {
	type PointerEvent,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { atan2, norm180 } from "../astro/math";
import {
	GROOVE_OFFSET,
	grooveArt,
	lightTransform,
	materialDefs,
	RIM_OFFSET,
	SHADOW_OFFSET,
} from "../drawing/finish";
import {
	bestOrientation,
	type Orientation,
	type PartFrames,
	type Point,
	separationLayout,
	viewBoxString,
} from "../drawing/layout";
import type { Rotation, Scene } from "../drawing/scene";
import { rotate } from "../drawing/svg";
import { useMaterialImages } from "../hooks/useMaterialImages";
import { useTween } from "../hooks/useTween";
import { SvgMarkup } from "./SvgMarkup";

/** Time for the rete to come fully off the plate, in milliseconds. */
const SEPARATE_MS = 1100;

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

	const images = useMaterialImages(scene.finish === "color");
	const defs = useMemo(
		() => scene.defs + (images ? materialDefs(images) : ""),
		[scene.defs, images],
	);
	const reteGrooves = useMemo(
		() =>
			scene.reteShadow !== null && scene.rete ? grooveArt(scene.rete) : null,
		[scene.rete, scene.reteShadow],
	);
	const armGrooves = useMemo(
		() => (scene.armShadow !== null && scene.arm ? grooveArt(scene.arm) : null),
		[scene.arm, scene.armShadow],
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
				<SvgMarkup tag="defs" markup={defs} />
				<g transform={translate(layout.plate)}>
					<SvgMarkup markup={scene.base} />
				</g>
				{scene.rete !== null && (
					<g transform={translate(layout.rete)}>
						<LightBelow
							silhouette={scene.reteShadow}
							offset={SHADOW_OFFSET.rete}
							rot={rotation.rete}
						/>
						<g ref={reteLayer}>
							<SvgMarkup
								id="rete"
								transform={rotate(rotation.rete)}
								markup={scene.rete}
							/>
						</g>
						<Grooves markup={reteGrooves} rot={rotation.rete} />
					</g>
				)}
				{scene.arm !== null && (
					<g transform={translate(layout.plate)}>
						<LightBelow
							silhouette={scene.armShadow}
							offset={SHADOW_OFFSET.arm}
							rot={rotation.arm}
						/>
						<g ref={armLayer}>
							<SvgMarkup
								id={scene.armId}
								transform={rotate(rotation.arm)}
								markup={scene.arm}
							/>
						</g>
						<Grooves markup={armGrooves} rot={rotation.arm} />
					</g>
				)}
				{scene.gloss !== null && (
					<g transform={translate(layout.plate)}>
						<SvgMarkup markup={scene.gloss} />
					</g>
				)}
			</svg>
		</div>
	);
}

/**
 * What the light lays under a turning part in colour, as in `turningPart`:
 * the shadow it casts and its lit edge. The light stays put as it turns.
 */
function LightBelow({
	silhouette,
	offset,
	rot,
}: {
	silhouette: string | null;
	offset: readonly [number, number];
	rot: number;
}) {
	if (silhouette === null) return null;
	return (
		<>
			<g opacity={0.45} filter="url(#castShadow)">
				<SvgMarkup
					transform={lightTransform(offset, rot)}
					markup={silhouette}
				/>
			</g>
			<g className="lit" opacity={0.7}>
				<SvgMarkup
					transform={lightTransform(RIM_OFFSET, rot)}
					markup={silhouette}
				/>
			</g>
		</>
	);
}

/** The light edges of a turning part's grooves, as in `grooves`. */
function Grooves({ markup, rot }: { markup: string | null; rot: number }) {
	if (markup === null) return null;
	return (
		<g className="gl">
			<SvgMarkup
				transform={lightTransform(GROOVE_OFFSET, rot)}
				markup={markup}
			/>
		</g>
	);
}
