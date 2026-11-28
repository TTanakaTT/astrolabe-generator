import { describe, expect, it } from "vitest";
import {
	eclToEq,
	gmst,
	isLeapYear,
	jdCal,
	jdFromDate,
	obliquity,
	sunLon,
} from "./astronomy";

/** Smallest difference between two angles in degrees. */
const angleDiff = (a: number, b: number) =>
	Math.abs(((a - b + 540) % 360) - 180);

describe("astronomy", () => {
	it("gives the obliquity of the ecliptic at J2000.0", () => {
		expect(obliquity(2000)).toBeCloseTo(23.4393, 4);
	});

	it("computes Julian dates", () => {
		expect(jdCal(2000, 1, 1)).toBe(2451544.5);
		expect(jdFromDate(new Date(Date.UTC(2000, 0, 1, 12)))).toBe(2451545);
	});

	it("puts the Sun near 0° at the March equinox and 90° at the June solstice", () => {
		// 2024 March equinox 03:06 UT, June solstice 20:51 UT.
		expect(
			angleDiff(sunLon(jdFromDate(new Date(Date.UTC(2024, 2, 20, 3, 6)))), 0),
		).toBeLessThan(0.05);
		expect(
			angleDiff(
				sunLon(jdFromDate(new Date(Date.UTC(2024, 5, 20, 20, 51)))),
				90,
			),
		).toBeLessThan(0.05);
	});

	it("gives Greenwich mean sidereal time at J2000.0", () => {
		expect(gmst(2451545)).toBeCloseTo(280.4606, 3);
	});

	it("converts ecliptic longitude to equatorial coordinates", () => {
		const [ra, dec] = eclToEq(90, 23.44);
		expect(ra).toBeCloseTo(90, 6);
		expect(dec).toBeCloseTo(23.44, 6);
	});

	it("knows leap years", () => {
		expect([1900, 2000, 2024, 2026].map(isLeapYear)).toEqual([
			false,
			true,
			true,
			false,
		]);
	});
});
