import { describe, expect, it } from "vitest";
import { counterCells, numberText, withSign } from "./NumberInput";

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

describe("counterCells", () => {
	it("counts a drum for each place, and the point", () => {
		expect(counterCells(-89.5, 89.5, 0.01)).toBe(5);
		expect(counterCells(-180, 180, 0.01)).toBe(6);
		expect(counterCells(21, 25, 0.01)).toBe(5);
		expect(counterCells(20, 2000, 1)).toBe(4);
		expect(counterCells(0, 10, 0.1)).toBe(4);
	});
});
