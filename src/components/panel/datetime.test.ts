import { describe, expect, it } from "vitest";
import { datePart, timePart, withDate, withTime } from "./datetime";

const dt = "2026-11-30T17:06";

describe("datePart and timePart", () => {
	it("take the date and the time from a moment", () => {
		expect(datePart(dt)).toBe("2026-11-30");
		expect(timePart(dt)).toBe("17:06");
	});
});

describe("withDate", () => {
	it("replaces the date and keeps the time", () => {
		expect(withDate(dt, "2027-02-14")).toBe("2027-02-14T17:06");
	});

	it("gives nothing for an empty or partly typed date", () => {
		expect(withDate(dt, "")).toBeNull();
		expect(withDate(dt, "2027-02")).toBeNull();
	});
});

describe("withTime", () => {
	it("replaces the time and keeps the date", () => {
		expect(withTime(dt, "08:45")).toBe("2026-11-30T08:45");
	});

	it("drops seconds", () => {
		expect(withTime(dt, "08:45:30")).toBe("2026-11-30T08:45");
		expect(withTime(dt, "08:45:30.250")).toBe("2026-11-30T08:45");
	});

	it("gives nothing for an empty time", () => {
		expect(withTime(dt, "")).toBeNull();
	});
});
