import { R1 } from './constants';
import { circ, line } from './svg';

/** The rule (straight-edge) on the front, drawn unrotated. */
export function ruleSvg(): string {
  const L = R1 - 1;
  const w = 5;
  const d = `M0,${-L}L${w},${-L + 16}V${L - 16}L0,${L}L${-w},${L - 16}V${-L + 16}Z`;
  return `<path class="rb" d="${d}"/>${line(0, -L, 0, L, 't')}${circ(0, 0, 6, 'n fw')}${circ(0, 0, 1.6, 't')}`;
}
