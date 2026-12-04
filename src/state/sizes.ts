/**
 * The sizes the instrument is drawn at, as outer diameters in millimetres.
 * Each is named after the sheet of paper it is made for: the largest round
 * size whose drawing, throne included, prints on that sheet inside margins
 * of 10 mm.
 */
export const DIAMETERS = [120, 180, 260] as const;

/** The size nearest to `mm`, for links made when any size could be typed in. */
export function nearestDiameter(mm: number): number {
	return DIAMETERS.reduce((best, d) =>
		Math.abs(d - mm) < Math.abs(best - mm) ? d : best,
	);
}
