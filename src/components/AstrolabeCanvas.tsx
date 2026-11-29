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
	type Point,
	separationLayout,
	viewBoxString,
} from "../drawing/layout";
import type { Rotation, Scene } from "../drawing/scene";
import { starLabelsSvg } from "../drawing/starLabels";
import { rotate } from "../drawing/svg";
import { useTween } from "../hooks/useTween";
import { SvgMarkup } from "./SvgMarkup";

/** Time for the rete to come fully off the plate, in milliseconds. */
const SEPARATE_MS = 1100;

interface Props {
	scene: Scene;
	rotation: Rotation;
	ariaLabel: string;
	/** Rete taken off the plate and shown beside it. */
	separated: boolean;
	/** Rete laid on the plate when the two are together. */
	reteOnPlate: boolean;
	/** What a drag turns, or null when dragging is disabled. */
	dragTarget: "rete" | "rule" | null;
	onRotate: (target: "rete" | "rule", delta: number) => void;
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
	reteOnPlate,
	dragTarget,
	onRotate,
}: Props) {
	const boxRef = useRef<HTMLDivElement>(null);
	const reteLayer = useRef<SVGGElement>(null);
	const ruleLayer = useRef<SVGGElement>(null);
	const lastAngle = useRef<number | null>(null);
	const [dragging, setDragging] = useState(false);
	const [orientation, setOrientation] = useState<Orientation>("row");

	// Lay the separated parts out along the longer side of the frame.
	useLayoutEffect(() => {
		const box = boxRef.current;
		if (!box) return;
		const measure = () =>
			setOrientation(bestOrientation(box.clientWidth, box.clientHeight));
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(box);
		return () => observer.disconnect();
	}, []);

	const t = useTween(separated ? 1 : 0, SEPARATE_MS);
	const layout = separationLayout(t, orientation);

	const uprightLabels = useMemo(
		() =>
			scene.uprightStars
				? starLabelsSvg(scene.uprightStars, rotation.rete)
				: null,
		[scene.uprightStars, rotation.rete],
	);

	/** Angle of the pointer around the centre of the part being turned, clockwise from the top. */
	const angleAt = (e: PointerEvent, target: "rete" | "rule"): number | null => {
		const layer = (target === "rete" ? reteLayer : ruleLayer).current;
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

	// A rete that is not laid on the front fades in as it comes off the plate;
	// the rule lifts away first.
	const reteOpacity = reteOnPlate ? 1 : t;
	const ruleOpacity = 1 - t;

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
					<g
						ref={reteLayer}
						transform={translate(layout.rete)}
						opacity={reteOpacity}
						visibility={reteOpacity > 0 ? undefined : "hidden"}
					>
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
				{scene.rule !== null && (
					<g
						ref={ruleLayer}
						transform={translate(layout.plate)}
						opacity={ruleOpacity}
						visibility={ruleOpacity > 0 ? undefined : "hidden"}
					>
						<SvgMarkup
							id="rule"
							transform={rotate(rotation.rule)}
							markup={scene.rule}
						/>
					</g>
				)}
			</svg>
		</div>
	);
}
