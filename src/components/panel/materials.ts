import type { CSSProperties } from "react";
import { agedMetalSvg, svgUrl } from "../../materials/agedMetal";

/**
 * The metals of the control panel, as CSS custom properties: the plates the
 * controls are printed on, and the heavier, darker frame holding them.
 */
export const panelMaterials = {
	"--plate-texture": svgUrl(agedMetalSvg({ seed: 3 })),
	"--frame-texture": svgUrl(
		agedMetalSvg({ seed: 11, size: 240, base: "#8d877b", wear: 0.8 }),
	),
} as CSSProperties;

/**
 * Where each plate's texture starts, so that the plates in the stack do not
 * look cut from one sheet, and a plate's tab shows the same piece of metal.
 */
export const plateShift = (index: number) =>
	({
		"--plate-shift": `${-index * 157}px ${-index * 263}px`,
	}) as CSSProperties;
