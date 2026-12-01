import { useEffect, useState } from "react";
import { MATERIALS, type MaterialImages } from "../drawing/finish";
import { materialImages } from "../materials/parts";
import { rasterize } from "../materials/texture";

let screenImages: Promise<MaterialImages> | null = null;

/**
 * The metals drawn once into bitmaps for the screen, so that turning a part
 * does not work out the textures' noise again. A metal that cannot be drawn
 * is shown from its SVG.
 */
function loadScreenImages(): Promise<MaterialImages> {
	screenImages ??= (async () => {
		const svgs = materialImages();
		const entries = await Promise.all(
			MATERIALS.map(async (m) => {
				const url = await rasterize(svgs[m], 1).catch(() => svgs[m]);
				return [m, url] as const;
			}),
		);
		return Object.fromEntries(entries) as MaterialImages;
	})();
	return screenImages;
}

/**
 * The images of the metals for the drawing on screen, made the first time
 * they are wanted; null while they are being made or when `wanted` is false.
 */
export function useMaterialImages(wanted: boolean): MaterialImages | null {
	const [images, setImages] = useState<MaterialImages | null>(null);
	useEffect(() => {
		if (!wanted || images) return;
		let live = true;
		void loadScreenImages().then((i) => {
			if (live) setImages(i);
		});
		return () => {
			live = false;
		};
	}, [wanted, images]);
	return wanted ? images : null;
}
