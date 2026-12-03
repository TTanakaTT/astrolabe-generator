import { asin, atan2, cos, norm360, sin } from "./math";

/** Mean obliquity of the ecliptic for a (decimal) year. */
export function obliquity(year: number): number {
	const T = (year - 2000) / 100;
	return 23.439291 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
}

/** Precess J2000.0 equatorial coordinates to the given year (IAU 1976). */
export function precess(
	ra: number,
	dec: number,
	year: number,
): [number, number] {
	const T = (year - 2000) / 100;
	if (Math.abs(T) < 1e-9) return [ra, dec];
	const as = 1 / 3600;
	const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) * as;
	const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) * as;
	const th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) * as;
	const A = cos(dec) * sin(ra + zeta);
	const B = cos(th) * cos(dec) * cos(ra + zeta) - sin(th) * sin(dec);
	const C = sin(th) * cos(dec) * cos(ra + zeta) + cos(th) * sin(dec);
	return [norm360(atan2(A, B) + z), asin(C)];
}

/** Ecliptic longitude (latitude 0) to right ascension and declination. */
export const eclToEq = (lam: number, eps: number): [number, number] => [
	norm360(atan2(sin(lam) * cos(eps), cos(lam))),
	asin(sin(eps) * sin(lam)),
];

export const jdFromDate = (d: Date) => d.getTime() / 86400000 + 2440587.5;

/** Julian date at 0h UT of a Gregorian calendar date. */
export function jdCal(year: number, month: number, day: number): number {
	let y = year;
	let m = month;
	if (m <= 2) {
		y -= 1;
		m += 12;
	}
	const A = Math.floor(y / 100);
	const B = 2 - A + Math.floor(A / 4);
	return (
		Math.floor(365.25 * (y + 4716)) +
		Math.floor(30.6001 * (m + 1)) +
		day +
		B -
		1524.5
	);
}

/** Apparent ecliptic longitude of the Sun (low-precision formula). */
export function sunLon(jd: number): number {
	const d = jd - 2451545;
	const L = 280.46 + 0.9856474 * d;
	const g = 357.528 + 0.9856003 * d;
	return norm360(L + 1.915 * sin(g) + 0.02 * sin(2 * g));
}

/**
 * The Sun's mean longitude, which grows evenly through the year, and the
 * longitude of its apogee, where it moves slowest, for a Julian day.
 */
export function sunMean(jd: number): { lon: number; apogee: number } {
	const d = jd - 2451545;
	const L = 280.46 + 0.9856474 * d;
	const g = 357.528 + 0.9856003 * d;
	return { lon: norm360(L), apogee: norm360(L - g + 180) };
}

/** Greenwich mean sidereal time in degrees. */
export function gmst(jd: number): number {
	const T = (jd - 2451545) / 36525;
	return norm360(
		280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T,
	);
}

/** Altitude / azimuth (from north, eastward) to hour angle / declination. */
export function altAzToHD(
	alt: number,
	az: number,
	phi: number,
): [number, number] {
	const de = asin(sin(phi) * sin(alt) + cos(phi) * cos(alt) * cos(az));
	const y = -cos(alt) * sin(az);
	const x = cos(phi) * sin(alt) - sin(phi) * cos(alt) * cos(az);
	return [atan2(y, x), de];
}

export const isLeapYear = (y: number) =>
	(y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
