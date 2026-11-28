/** Math helpers. All angles are in degrees. */

export const DEG = Math.PI / 180;

export const sin = (a: number) => Math.sin(a * DEG);
export const cos = (a: number) => Math.cos(a * DEG);
export const tan = (a: number) => Math.tan(a * DEG);
export const asin = (x: number) =>
	Math.asin(Math.max(-1, Math.min(1, x))) / DEG;
export const acos = (x: number) =>
	Math.acos(Math.max(-1, Math.min(1, x))) / DEG;
export const atan2 = (y: number, x: number) => Math.atan2(y, x) / DEG;

export const norm360 = (a: number) => ((a % 360) + 360) % 360;
export const norm180 = (a: number) => {
	const v = norm360(a);
	return v > 180 ? v - 360 : v;
};
export const clamp = (v: number, lo: number, hi: number) =>
	Math.max(lo, Math.min(hi, v));

/** Round to two decimals for compact SVG output. */
export const round2 = (v: number) => Math.round(v * 100) / 100;

export type Point = [number, number];
