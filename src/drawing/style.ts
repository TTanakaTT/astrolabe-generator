import { round2 as n } from '../astro/math';
import type { AstrolabeState } from '../state/types';

const FONTS: Record<AstrolabeState['font'], string> = {
  serif: "'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP','Noto Serif CJK JP','Times New Roman',serif",
  sans: "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans JP','Noto Sans CJK JP','Helvetica Neue',Arial,sans-serif",
};

/**
 * Stylesheet embedded in the SVG.
 * t = thin, n = normal, k = thick strokes; fw = white fill; re/rf/rl = rete outline/fill/line; rb = movable bars.
 */
export function svgStyle(st: AstrolabeState): string {
  const w = st.lw;
  return (
    `.t{fill:none;stroke:#000;stroke-width:${n(0.32 * w)}}.n{fill:none;stroke:#000;stroke-width:${n(0.6 * w)}}` +
    `.k{fill:none;stroke:#000;stroke-width:${n(1.1 * w)}}.fw{fill:#fff}.dash{stroke-dasharray:3 2}.dot{fill:#000;stroke:none}` +
    `text{font-family:${FONTS[st.font] ?? FONTS.serif};fill:#000;stroke:none}` +
    `.halo{paint-order:stroke;stroke:#fff;stroke-width:2.2;stroke-linejoin:round}` +
    `.re{fill:none;stroke:#000;stroke-width:${n(2.2 * w)};fill-rule:evenodd}.rf{fill:#fff;stroke:none;fill-rule:evenodd}` +
    `.rl{fill:none;stroke:#000;stroke-width:${n(0.7 * w)};fill-rule:evenodd}` +
    `.rb{fill:#fff;fill-opacity:.82;stroke:#000;stroke-width:${n(0.8 * w)}}`
  );
}
