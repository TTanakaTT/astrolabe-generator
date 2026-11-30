import { describe, expect, it } from "vitest";
import { daysInMonth, joinLocal, splitLocal } from "./datetimeParts";

describe("splitLocal and joinLocal", () => {
	it("take a moment apart and put it back", () => {
		const dt = "2026-11-30T09:05";
		expect(splitLocal(dt)).toEqual({
			year: 2026,
			month: 11,
			day: 30,
			hour: 9,
			minute: 5,
		});
		expect(joinLocal(splitLocal(dt))).toBe(dt);
	});

	it("holds the day to the length of its month", () => {
		const p = splitLocal("2026-01-31T12:00");
		expect(joinLocal({ ...p, month: 2 })).toBe("2026-02-28T12:00");
		expect(joinLocal({ ...p, year: 2028, month: 2 })).toBe("2028-02-29T12:00");
	});

	it("holds each part to its range", () => {
		const p = splitLocal("2026-06-15T12:30");
		expect(joinLocal({ ...p, month: 13 })).toBe("2026-12-15T12:30");
		expect(joinLocal({ ...p, hour: 24, minute: 75 })).toBe("2026-06-15T23:59");
		expect(joinLocal({ ...p, day: 0 })).toBe("2026-06-01T12:30");
	});
});

describe("daysInMonth", () => {
	it("knows the leap years", () => {
		expect(daysInMonth(2024, 2)).toBe(29);
		expect(daysInMonth(2100, 2)).toBe(28);
		expect(daysInMonth(2000, 2)).toBe(29);
		expect(daysInMonth(2026, 4)).toBe(30);
	});
});
