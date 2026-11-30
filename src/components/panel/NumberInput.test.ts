import { describe, expect, it } from "vitest";
import {
	counterCells,
	formatCounter,
	numberText,
	placesOf,
	withSign,
} from "./NumberInput";

describe("numberText", () => {
	it("keeps only digits and one decimal point", () => {
		expect(numberText("35.6a8", 0.01, 0)).toBe("35.68");
		expect(numberText("1.2.3", 0.01, 0)).toBe("1.23");
		expect(numberText("abc", 0.01, 0)).toBe("");
	});

	it("reads a decimal comma as a point", () => {
		expect(numberText("23,44", 0.01, 0)).toBe("23.44");
	});

	it("drops what follows a decimal point for whole steps", () => {
		expect(numberText("180.5mm", 1, 20)).toBe("180.");
		expect(numberText("180,5", 1, 20)).toBe("180.");
	});

	it("keeps a leading minus only where the value can be negative", () => {
		expect(numberText("-12", 0.01, -90)).toBe("-12");
		expect(numberText("-12", 0.01, 0)).toBe("12");
		expect(numberText("1-2", 0.01, -90)).toBe("12");
	});
});

describe("withSign", () => {
	it("gives a size the sign of the key chosen", () => {
		expect(withSign(33.87, true)).toBe(-33.87);
		expect(withSign(33.87, false)).toBe(33.87);
	});

	it("keeps the sign of a number typed or pasted with a minus", () => {
		expect(withSign(-33.87, false)).toBe(-33.87);
		expect(withSign(-33.87, true)).toBe(-33.87);
	});
});

describe("placesOf and counterCells", () => {
	it("count a drum for each place, and the point", () => {
		const cells = (min: number, max: number, step: number) =>
			counterCells(placesOf(min, max, step));
		expect(cells(-89.5, 89.5, 0.01)).toBe(5);
		expect(cells(-180, 180, 0.01)).toBe(6);
		expect(cells(21, 25, 0.01)).toBe(5);
		expect(cells(20, 2000, 1)).toBe(4);
		expect(cells(0, 10, 0.1)).toBe(4);
	});
});

describe("formatCounter", () => {
	it("fills every place with zeros", () => {
		expect(formatCounter(23, { whole: 2, decimals: 2 })).toBe("23.00");
		expect(formatCounter(5.5, { whole: 2, decimals: 2 })).toBe("05.50");
		expect(formatCounter(180, { whole: 4, decimals: 0 })).toBe("0180");
		expect(formatCounter(139.54, { whole: 3, decimals: 2 })).toBe("139.54");
	});

	it("keeps a minus in front", () => {
		expect(formatCounter(-5.5, { whole: 2, decimals: 2 })).toBe("-05.50");
	});
});
