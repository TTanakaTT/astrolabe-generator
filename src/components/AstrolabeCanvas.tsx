import {
	type CSSProperties,
	type PointerEvent,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { atan2, norm180 } from "../astro/math";
import type { Box } from "../drawing/dims";
import {
	bevel,
	GROOVE_OFFSET,
	grooveArt,
	litPinHead,
	type MaterialImages,
	materialDefs,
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
import { useTween } from "../hooks/useTween";
import { SvgMarkup } from "./SvgMarkup";

/** Time for the rete to come fully off the plate, in milliseconds. */
const SEPARATE_MS = 1100;

/**
 * How long a turning part must rest before the bevel of its edges is drawn
 * again for its new angle, in milliseconds.
 */
const BEVEL_SETTLE_MS = 180;

/**
 * How far, in degrees, a part may turn from the angle its bevel was drawn
 * for before the bevel is hidden: further, and the light on its edges would
 * be visibly wrong, and then jump when drawn again. It fades out while the
 * part turns and back in once it rests.
 */
const BEVEL_DRIFT = 4;

/** Room for the head of the pin about the centre, in drawing units. */
const PIN_BOX: Box = { x: -8, y: -8, w: 16, h: 16 };

/** What a drag turns: the rete, or the arm (the rule or the alidade). */
export type DragTarget = "rete" | "arm";

interface Props {
	scene: Scene;
	rotation: Rotation;
	ariaLabel: string;
	/** Images of the metals for a coloured scene, or null. */
	images: MaterialImages | null;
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

/**
 * Renders a scene. Every part is drawn once, at rest, in a layer of its own
 * that the browser moves, turns and scales as a whole: the fixed parts, and
 * each turning part with its shadow and the light on it. Dragging a part or
 * taking the rete off the plate redraws nothing; the layers are drawn again
 * at the new size only once the parts come to rest.
 */
export function AstrolabeCanvas({
	scene,
	rotation,
	ariaLabel,
	images,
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
	const target = separated ? 1 : 0;
	const t = useTween(target, SEPARATE_MS);
	const layout = separationLayout(t, orientation, frames);
	const fit = fitBox(layout.viewBox, size.w, size.h);
	// The layers are drawn at the scale of the parts at rest, and scaled as a
	// whole while they move apart or together.
	const restScale = useRef(fit.scale);
	if (t === target) restScale.current = fit.scale;
	const s = restScale.current;
	const k = fit.scale / s;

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
	const pinMarkup = useMemo(() => litPinHead("pin"), []);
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

	const f = scene.frame;
	const worldStyle = {
		transform: `translate(${fit.x}px, ${fit.y}px) scale(${k})`,
	} as CSSProperties;

	return (
		<div
			className={className}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={endDrag}
			onPointerCancel={endDrag}
		>
			<div ref={layersRef} className="layers" role="img" aria-label={ariaLabel}>
				<div className="world" style={worldStyle}>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						className="layer"
						viewBox={viewBoxString(f)}
						style={placeStyle(f, layout.plate, [0, 0], 0, s)}
						aria-hidden="true"
					>
						<style>{scene.style}</style>
						<SvgMarkup tag="defs" markup={defs} />
						<SvgMarkup markup={scene.base} />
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
							scale={s}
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
							scale={s}
							rot={rotation.arm}
						/>
					)}
					{scene.arm !== null && scene.armShadow !== null && (
						// The head of the pin through the centre, over the arm. It is
						// round, so it does not turn with the arm, and the light on it
						// is never drawn again.
						<svg
							xmlns="http://www.w3.org/2000/svg"
							className="layer"
							viewBox={viewBoxString(PIN_BOX)}
							style={placeStyle(PIN_BOX, layout.plate, [0, 0], 0, s)}
							aria-hidden="true"
						>
							<SvgMarkup markup={pinMarkup} />
						</svg>
					)}
				</div>
			</div>
		</div>
	);
}

/**
 * Style that places a layer drawn from `box` (in drawing units, about the
 * part's centre) with the part's centre at `at`, moved by `offset` and
 * turned by `rot` degrees, at `s` pixels to the unit.
 */
function placeStyle(
	box: Box,
	at: Point,
	offset: readonly [number, number],
	rot: number,
	s: number,
	opacity?: number,
): CSSProperties {
	return {
		left: `${box.x * s}px`,
		top: `${box.y * s}px`,
		width: `${box.w * s}px`,
		height: `${box.h * s}px`,
		transformOrigin: `${-box.x * s}px ${-box.y * s}px`,
		transform: `translate(${(at.x + offset[0]) * s}px, ${(at.y + offset[1]) * s}px)${rot ? ` rotate(${rot}deg)` : ""}`,
		opacity,
	};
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
	/** Pixels to the drawing unit. */
	scale: number;
	rot: number;
}

/**
 * A turning part and, in colour, what the light gives it: its shadow below,
 * the bevel of its edges, and the light edges of its grooves above. The
 * shadow and the grooves' light are moved by their own offsets, which stay
 * put however the part turns. The bevel depends on the angle, so it fades
 * out while the part turns and is drawn again for the new angle once the
 * part comes to rest.
 */
function TurningLayers({
	id,
	art,
	silhouette,
	grooves,
	shadowOffset,
	box,
	at,
	scale,
	rot,
}: TurningProps) {
	const [restRot, setRestRot] = useState(rot);
	useEffect(() => {
		if (rot === restRot) return;
		const timer = setTimeout(() => setRestRot(rot), BEVEL_SETTLE_MS);
		return () => clearTimeout(timer);
	}, [rot, restRot]);
	const bevelMarkup = useMemo(
		() => (silhouette === null ? null : bevel(silhouette, `bv-${id}`, restRot)),
		[silhouette, id, restRot],
	);

	const layer = (
		key: string,
		markup: string,
		offset: readonly [number, number],
		extra: { className?: string; opacity?: number; filter?: string } = {},
	) => (
		<svg
			key={key}
			xmlns="http://www.w3.org/2000/svg"
			className={`layer turning ${key}`}
			viewBox={viewBoxString(box)}
			style={placeStyle(box, at, offset, rot, scale, extra.opacity)}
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
	if (silhouette === null || bevelMarkup === null)
		return layer("art", art, [0, 0]);
	return (
		<>
			{layer("shadow", silhouette, shadowOffset, {
				opacity: 0.45,
				filter: "url(#castShadow)",
			})}
			{layer("art", art, [0, 0])}
			{layer("bevel", bevelMarkup, [0, 0], {
				opacity: Math.abs(norm180(rot - restRot)) > BEVEL_DRIFT ? 0 : 1,
			})}
			{grooves !== null &&
				layer("grooves", grooves, GROOVE_OFFSET, { className: "gl" })}
		</>
	);
}
