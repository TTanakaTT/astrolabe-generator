import type { AstrolabeState } from "../state/types";
import { colorStyle, monoStyle } from "./finish";

const FONTS: Record<AstrolabeState["font"], string> = {
	serif:
		"'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP','Noto Serif CJK JP','Times New Roman',serif",
	sans: "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans JP','Noto Sans CJK JP','Helvetica Neue',Arial,sans-serif",
};

/**
 * Stylesheet embedded in the SVG.
 * t = thin, n = normal, k = thick strokes; m-<part> = the metal of a part;
 * re/rf = rete edge/fill; rb = rule and alidade; sil = silhouette of a shadow.
 * The line width setting applies to black and white only.
 */
export function svgStyle(st: AstrolabeState): string {
	return (
		(st.finish === "color"
			? colorStyle(st.view === "back")
			: monoStyle(st.lw)) +
		`text{font-family:${FONTS[st.font] ?? FONTS.serif};fill:#000;stroke:none}`
	);
}
