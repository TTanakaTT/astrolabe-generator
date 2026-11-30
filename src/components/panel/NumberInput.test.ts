import { describe, expect, it } from "vitest";
import { numberText } from "./NumberInput";

describe("numberText", () => {
	it("keeps only digits and one decimal point", () => {
		expect(numberText("35.6a8", 0.01, 0)).toBe("35.68");
		expect(numberText("1.2.3", 0.01, 0)).toBe("1.23");
		expect(numberText("abc", 0.01, 0)).toBe("");
	});

	it("reads a decimal comma as a point", () => {
		expect(numberText("23,44", 0.01, 0)).toBe("23.44");
	});

	it("drops the decimal point for whole steps", () => {
		expect(numberText("180.5mm", 1, 20)).toBe("1805");
	});

	it("keeps a leading minus only where the value can be negative", () => {
		expect(numberText("-12", 0.01, -90)).toBe("-12");
		expect(numberText("-12", 0.01, 0)).toBe("12");
		expect(numberText("1-2", 0.01, -90)).toBe("12");
	});
});
