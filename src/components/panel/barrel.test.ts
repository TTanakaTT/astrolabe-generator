import { describe, expect, it } from "vitest";
import { decimalsOf, drumText, fitsDrums, placesFor } from "./barrel";

describe("decimalsOf", () => {
	it("counts the places a step needs after the point", () => {
		expect(decimalsOf(0.01)).toBe(2);
		expect(decimalsOf(0.1)).toBe(1);
		expect(decimalsOf(1)).toBe(0);
		expect(decimalsOf(5)).toBe(0);
	});
});

describe("placesFor", () => {
	it("counts the places before the point for the largest size", () => {
		expect(placesFor(-89.5, 89.5)).toBe(2);
		expect(placesFor(-180, 180)).toBe(3);
		expect(placesFor(20, 2000)).toBe(4);
		expect(placesFor(1, 12)).toBe(2);
		expect(placesFor(0, 9)).toBe(1);
	});
});

describe("drumText", () => {
	it("pads with zeros and keeps a fixed number of decimals", () => {
		expect(drumText("35.68", 2, 2)).toBe("35.68");
		expect(drumText("5.5", 2, 2)).toBe("05.50");
		expect(drumText("139.", 3, 2)).toBe("139.00");
		expect(drumText("180", 4, 0)).toBe("0180");
		expect(drumText("7", 2, 0)).toBe("07");
	});

	it("shows the size of a negative number", () => {
		expect(drumText("-33.87", 2, 2)).toBe("33.87");
	});

	it("shows zeros for what is not yet a number", () => {
		expect(drumText("", 3, 2)).toBe("000.00");
		expect(drumText("-", 2, 2)).toBe("00.00");
		expect(drumText(".", 2, 2)).toBe("00.00");
	});

	it("rounds to the places it has", () => {
		expect(drumText("12.345", 2, 2)).toBe("12.35");
		expect(drumText("2.6", 2, 0)).toBe("03");
	});
});

describe("fitsDrums", () => {
	it("takes no more places than there are drums", () => {
		expect(fitsDrums("139.54", 3, 2)).toBe(true);
		expect(fitsDrums("1395", 3, 2)).toBe(false);
		expect(fitsDrums("13.545", 3, 2)).toBe(false);
		expect(fitsDrums("12.", 2, 2)).toBe(true);
	});

	it("does not count leading zeros or a minus", () => {
		expect(fitsDrums("0035", 2, 0)).toBe(true);
		expect(fitsDrums("-89.5", 2, 2)).toBe(true);
		expect(fitsDrums("", 2, 0)).toBe(true);
	});
});
