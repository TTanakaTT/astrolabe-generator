import { useEffect, useRef } from "react";
import type { Rotation, Scene } from "../drawing/scene";
import { buildPrintSheet, removePrintSheet } from "../export/exporters";
import type { AstrolabeState } from "../state/types";

/**
 * Prepare the printed pages whenever the browser prints from its own menu,
 * from the scene `scene` gives at that moment.
 */
export function usePrintSheet(
	state: AstrolabeState,
	scene: () => Scene,
	rotation: Rotation,
): void {
	const build = useRef(() => {});
	build.current = () => buildPrintSheet(state, scene(), rotation);

	useEffect(() => {
		const before = () => build.current();
		window.addEventListener("beforeprint", before);
		window.addEventListener("afterprint", removePrintSheet);
		return () => {
			window.removeEventListener("beforeprint", before);
			window.removeEventListener("afterprint", removePrintSheet);
			removePrintSheet();
		};
	}, []);
}
