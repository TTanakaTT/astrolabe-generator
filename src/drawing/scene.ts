import type { ChartText } from "../i18n/chart";
import type { AstrolabeState, SunPosition } from "../state/types";
import { alidadeSvg, backSvg } from "./back";
import { ROUT, VIEW_BOX } from "./constants";
import { createGeometry } from "./geometry";
import { limbSvg } from "./limb";
import { plateSvg } from "./plate";
import { type ReteStar, reteSvg } from "./rete";
import { ruleSvg } from "./rule";
import { starLabelsSvg } from "./starLabels";
import { svgStyle } from "./style";
import { esc, rotate } from "./svg";
import { throneSvg } from "./throne";

/**
 * Everything needed to draw one view, split into a static part and the
 * rotating parts (rete and rule). Rotation is applied separately so that
 * dragging only has to update a transform.
 */
export interface Scene {
	style: string;
	defs: string;
	/** Fixed artwork underneath the rete. */
	base: string;
	/** Rete artwork at sidereal time 0, or null when not shown. */
	rete: string | null;
	/** Stars whose names are laid out in screen space (upright labels), or null. */
	uprightStars: readonly ReteStar[] | null;
	/** Rule artwork drawn unrotated, or null when not shown. */
	rule: string | null;
}

export interface Rotation {
	rete: number;
	rule: number;
}

export function buildScene(
	st: AstrolabeState,
	chartText: ChartText,
	sun: SunPosition | null,
): Scene {
	const g = createGeometry(st, chartText, sun);
	const scene: Scene = {
		style: svgStyle(st),
		defs: "",
		base: "",
		rete: null,
		uprightStars: null,
		rule: null,
	};

	const addRete = () => {
		const rete = reteSvg(g);
		scene.rete = rete.body;
		if (st.starNames && st.starUpright) scene.uprightStars = rete.stars;
	};

	if (st.view === "back") {
		if (st.throne) scene.base += throneSvg();
		scene.base += backSvg(g);
		if (st.alidade) scene.base += alidadeSvg(st.alidadeAngle);
	} else {
		if (st.throne) scene.base += throneSvg();
		scene.base += limbSvg(g);
		const plate = plateSvg(g);
		scene.defs += plate.defs;
		scene.base += plate.svg;
		// The rete is built even when it is not laid on the front, so that it
		// can be shown when it is taken off the plate.
		addRete();
		if (st.rule) scene.rule = ruleSvg();
	}
	return scene;
}

/** A drawing saved or printed on its own. */
export type Part = "front" | "plate" | "rete" | "back";

/**
 * The drawings that make up the current view: the back, the assembled front,
 * or the plate and the rete apart.
 */
export function viewParts(st: AstrolabeState): Part[] {
	if (st.view === "back") return ["back"];
	return st.separated ? ["plate", "rete"] : ["front"];
}

/** The pieces of a scene that belong to one part. */
export function partScene(scene: Scene, part: Part, st: AstrolabeState): Scene {
	switch (part) {
		case "back":
			return scene;
		case "front":
			return st.rete ? scene : { ...scene, rete: null, uprightStars: null };
		case "plate":
			return { ...scene, rete: null, uprightStars: null, rule: null };
		case "rete":
			return { ...scene, defs: "", base: "", rule: null };
	}
}

export const viewBoxAttr = `${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.w} ${VIEW_BOX.h}`;

export interface SerializeOptions {
	/** Explicit width/height attributes, e.g. ["180mm", "200mm"]. */
	size?: [string, string];
	/** Paint a white background (needed for raster export). */
	background?: boolean;
	ariaLabel?: string;
}

/** Serialize a scene into a standalone SVG document string. */
export function serializeScene(
	scene: Scene,
	rot: Rotation,
	opt: SerializeOptions = {},
): string {
	const size = opt.size
		? ` width="${opt.size[0]}" height="${opt.size[1]}"`
		: "";
	const bg = opt.background
		? `<rect x="${VIEW_BOX.x}" y="${VIEW_BOX.y}" width="${VIEW_BOX.w}" height="${VIEW_BOX.h}" fill="#fff"/>`
		: "";
	let body = scene.base;
	if (scene.rete !== null)
		body += `<g id="rete" transform="${rotate(rot.rete)}">${scene.rete}</g>`;
	if (scene.uprightStars)
		body += `<g id="reteLabels">${starLabelsSvg(scene.uprightStars, rot.rete)}</g>`;
	if (scene.rule !== null)
		body += `<g id="rule" transform="${rotate(rot.rule)}">${scene.rule}</g>`;
	const label = opt.ariaLabel
		? ` role="img" aria-label="${esc(opt.ariaLabel)}"`
		: "";
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxAttr}"${size}${label}>` +
		`<style>${scene.style}</style><defs>${scene.defs}</defs>${bg}${body}</svg>`
	);
}

/** Physical export size in millimetres for the configured outer diameter. */
export function exportSizeMm(st: AstrolabeState): { w: number; h: number } {
	const k = st.diameter / (2 * ROUT); // millimetres per SVG unit
	return { w: VIEW_BOX.w * k, h: VIEW_BOX.h * k };
}
