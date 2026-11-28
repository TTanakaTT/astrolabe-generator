import { round2 as n, cos, sin } from '../astro/math';
import { ROUT } from './constants';
import { circ } from './svg';

/** The suspension throne (kursi) and ring at the top of the instrument. */
export function throneSvg(): string {
  const a = 14;
  const xb = ROUT * sin(a);
  const yb = -ROUT * cos(a);
  const w = 21;
  const yc = -ROUT - 25;
  const d =
    `M${n(-xb)},${n(yb)}C${n(-xb * 0.5)},${n(yb - 5)} ${n(-w - 5)},${n(yc + 15)} ${n(-w)},${n(yc)}` +
    `A${w},${w} 0 0 1 ${w},${n(yc)}C${n(w + 5)},${n(yc + 15)} ${n(xb * 0.5)},${n(yb - 5)} ${n(xb)},${n(yb)}Z`;
  const di = `M${n(-w + 6)},${n(yc + 4)}A${w - 6},${w - 6} 0 0 1 ${n(w - 6)},${n(yc + 4)}`;
  const ringY = yc - w - 3;
  return (
    `<g id="throne"><path class="k fw" d="${d}"/><path class="t" d="${di}"/>` +
    circ(0, yc - 8, 4.2, 'n') +
    circ(0, ringY, 10, 'k') +
    circ(0, ringY, 6.8, 'n') +
    '</g>'
  );
}
