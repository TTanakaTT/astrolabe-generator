import {
	type CSSProperties,
	type PointerEvent,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { atan2, norm180 } from "../astro/math";
import type { Box } from "../drawing/dims";
import {
	GROOVE_OFFSET,
	grooveArt,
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
	/** Told when a drag starts and ends. */
	onDragging?: (dragging: boolean) => void;
}

/** Where the drawing's units land on the screen: `px = origin + unit * scale`. */
interface Fit {
	scale: number;
	x: number;
	y: number;
}

/** Fits the view box `vb` into a frame `w` by `h` pixels, centred. */
function fitBox(vb: Box, w: number, h: number): Fit {
	const scale = Math.max(Math.min(w / vb.w, h / vb.h), 1e-6);
	return {
		scale,
		x: (w - vb.w * scale) / 2 - vb.x * scale,
		y: (h - vb.h * scale) / 2 - vb.y * scale,
	};
}

const translate = (p: Point) => `translate(${p.x} ${p.y})`;

/**
 * Renders a scene. The fixed artwork is drawn once; each turning part (and
 * in colour its shadow, its lit edge and the light edges of its grooves) is
 * drawn once, unturned, in a layer of its own that the browser turns and
 * moves as a whole, so that dragging redraws nothing.
 */
export function AstrolabeCanvas({
	scene,
	rotation,
	ariaLabel,
	separated,
	dragTarget,
	onRotate,
	onDragging,
}: Props) {
	const layersRef = useRef<HTMLDivElement>(null);
	const lastAngle = useRef<number | null>(null);
	const [dragging, setDragging] = useState(false);
	const [size, setSize] = useState({ w: 1, h: 1 });

	useLayoutEffect(() => {
		const box = layersRef.current;
		if (!box) return;
		const measure = () => setSize({ w: box.clientWidth, h: box.clientHeight });
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(box);
		return () => observer.disconnect();
	}, []);

	// Lay the separated parts out along the longer side of the frame.
	const frames: PartFrames = { plate: scene.frame, rete: scene.reteFrame };
	const orientation: Orientation = bestOrientation(size.w, size.h, frames);
	const t = useTween(separated ? 1 : 0, SEPARATE_MS);
	const layout = separationLayout(t, orientation, frames);
	const fit = fitBox(layout.viewBox, size.w, size.h);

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
	// Room for a turning part at any angle, with its shadow.
	const reteBox = scene.reteFrame;
	const armBox = turningBox(scene.frame);

	/** Angle of the pointer around the centre of the part being turned, clockwise from the top. */
	const angleAt = (e: PointerEvent, target: DragTarget): number | null => {
		const el = layersRef.current;
		if (!el) return null;
		const r = el.getBoundingClientRect();
		const c = target === "rete" ? layout.rete : layout.plate;
		const x = e.clientX - (r.left + fit.x + c.x * fit.scale);
		const y = e.clientY - (r.top + fit.y + c.y * fit.scale);
		return atan2(x, -y);
	};

	const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
		if (!dragTarget) return;
		lastAngle.current = angleAt(e, dragTarget);
		e.currentTarget.setPointerCapture(e.pointerId);
		setDragging(true);
		onDragging?.(true);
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
		onDragging?.(false);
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
			className={className}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={endDrag}
			onPointerCancel={endDrag}
		>
			<div ref={layersRef} className="layers" role="img" aria-label={ariaLabel}>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					className="layer"
					viewBox={viewBoxString(layout.viewBox)}
					aria-hidden="true"
				>
					<style>{scene.style}</style>
					<SvgMarkup tag="defs" markup={defs} />
					<g transform={translate(layout.plate)}>
						<SvgMarkup markup={scene.base} />
					</g>
				</svg>
				{scene.rete !== null && (
					<TurningLayers
						id="rete"
						art={scene.rete}
						silhouette={scene.reteShadow}
						grooves={reteGrooves}
						shadowOffset={SHADOW_OFFSET.rete}
						box={reteBox}
						at={layout.rete}
						fit={fit}
						rot={rotation.rete}
					/>
				)}
				{scene.arm !== null && (
					<TurningLayers
						id={scene.armId}
						art={scene.arm}
						silhouette={scene.armShadow}
						grooves={armGrooves}
						shadowOffset={SHADOW_OFFSET.arm}
						box={armBox}
						at={layout.plate}
						fit={fit}
						rot={rotation.arm}
					/>
				)}
			</div>
		</div>
	);
}

/**
 * A square about the centre that holds whatever turns over a face drawn in
 * `frame`, at any angle.
 */
function turningBox(frame: Box): Box {
	const r = Math.max(-frame.x, frame.x + frame.w, frame.y + frame.h);
	return { x: -r, y: -r, w: 2 * r, h: 2 * r };
}

interface TurningProps {
	id: string;
	art: string;
	/** Outline of the part's metal (colour only), or null. */
	silhouette: string | null;
	/** The part's deep lines (colour only), or null. */
	grooves: string | null;
	shadowOffset: readonly [number, number];
	/** Room the part needs about its centre, in drawing units. */
	box: Box;
	/** Where the part's centre lies in the drawing. */
	at: Point;
	fit: Fit;
	rot: number;
}

/**
 * A turning part and, in colour, what the light gives it: its shadow below,
 * its lit edge, and the light edges of its grooves above. Each is a layer
 * moved by its own offset towards or away from the light, which stays put
 * however the part turns.
 */
function TurningLayers({
	id,
	art,
	silhouette,
	grooves,
	shadowOffset,
	box,
	at,
	fit,
	rot,
}: TurningProps) {
	const layer = (
		key: string,
		markup: string,
		offset: readonly [number, number],
		extra: { className?: string; opacity?: number; filter?: string } = {},
	) => {
		const s = fit.scale;
		const style = {
			left: `${fit.x + (at.x + box.x) * s}px`,
			top: `${fit.y + (at.y + box.y) * s}px`,
			width: `${box.w * s}px`,
			height: `${box.h * s}px`,
			transformOrigin: `${-box.x * s}px ${-box.y * s}px`,
			transform: `translate(${offset[0] * s}px, ${offset[1] * s}px) rotate(${rot}deg)`,
			opacity: extra.opacity,
		} as CSSProperties;
		return (
			<svg
				key={key}
				xmlns="http://www.w3.org/2000/svg"
				className="layer turning"
				viewBox={viewBoxString(box)}
				style={style}
				aria-hidden="true"
			>
				<SvgMarkup
					id={key === "art" ? id : undefined}
					markup={markup}
					className={extra.className}
					filter={extra.filter}
				/>
			</svg>
		);
	};
	if (silhouette === null) return layer("art", art, [0, 0]);
	return (
		<>
			{layer("shadow", silhouette, shadowOffset, {
				opacity: 0.45,
				filter: "url(#castShadow)",
			})}
			{layer("lit", silhouette, RIM_OFFSET, { className: "lit", opacity: 0.7 })}
			{layer("art", art, [0, 0])}
			{grooves !== null &&
				layer("grooves", grooves, GROOVE_OFFSET, { className: "gl" })}
		</>
	);
}
