import { describe, expect, it } from "vitest";
import {
	complete,
	DATE_FORM,
	formLength,
	partAt,
	stepPart,
	TIME_FORM,
	tidy,
} from "./fixedFormat";

describe("formLength", () => {
	it("counts the figures and separators", () => {
		expect(formLength(DATE_FORM)).toBe(10);
		expect(formLength(TIME_FORM)).toBe(5);
	});
});

describe("tidy", () => {
	it("puts in the separators as the digits are typed", () => {
		expect(tidy("20261130", DATE_FORM).text).toBe("2026-11-30");
		expect(tidy("0845", TIME_FORM).text).toBe("08:45");
		expect(tidy("20261", DATE_FORM).text).toBe("2026-1");
	});

	it("ends a part early at a separator, leaving it short until later", () => {
		expect(tidy("1:", TIME_FORM).text).toBe("1:");
		expect(tidy("1:00", TIME_FORM).text).toBe("1:00");
		expect(tidy("2026/1/5", DATE_FORM).text).toBe("2026-1-5");
	});

	it("drops what does not fit", () => {
		expect(tidy("12:345", TIME_FORM).text).toBe("12:34");
		expect(tidy("::12", TIME_FORM).text).toBe("12");
		expect(tidy("1::2", TIME_FORM).text).toBe("1:2");
	});

	it("keeps an existing value as it is", () => {
		expect(tidy("2026-11-30", DATE_FORM).text).toBe("2026-11-30");
		expect(tidy("2026-1-30", DATE_FORM).text).toBe("2026-1-30");
	});

	it("says where each character typed ends up", () => {
		const { caret } = tidy("1234", TIME_FORM);
		// "12" then a separator put in before the "3".
		expect(caret).toEqual([0, 1, 2, 4, 5]);
	});
});

describe("complete", () => {
	it("pads short parts with zeros", () => {
		expect(complete("1:00", TIME_FORM)).toBe("01:00");
		expect(complete("9:5", TIME_FORM)).toBe("09:05");
		expect(complete("2026-1-5", DATE_FORM)).toBe("2026-01-05");
	});

	it("refuses missing parts and values out of range", () => {
		expect(complete("12", TIME_FORM)).toBeNull();
		expect(complete("12:", TIME_FORM)).toBeNull();
		expect(complete("24:00", TIME_FORM)).toBeNull();
		expect(complete("2026-02-30", DATE_FORM)).toBeNull();
		expect(complete("2028-02-29", DATE_FORM)).toBe("2028-02-29");
		expect(complete("0999-01-01", DATE_FORM)).toBeNull();
	});
});

describe("partAt", () => {
	it("finds the part the caret stands in", () => {
		expect(partAt("2026-11-30", 2, DATE_FORM)).toBe(0);
		expect(partAt("2026-11-30", 6, DATE_FORM)).toBe(1);
		expect(partAt("2026-11-30", 10, DATE_FORM)).toBe(2);
		expect(partAt("08:45", 1, TIME_FORM)).toBe(0);
	});
});

describe("stepPart", () => {
	it("steps one part, coming round at its ends", () => {
		expect(stepPart("08:59", 1, 1, TIME_FORM)).toBe("08:00");
		expect(stepPart("00:10", 0, -1, TIME_FORM)).toBe("23:10");
		expect(stepPart("2026-12-15", 1, 1, DATE_FORM)).toBe("2026-01-15");
	});

	it("brings the day back into a shorter month", () => {
		expect(stepPart("2026-01-31", 1, 1, DATE_FORM)).toBe("2026-02-28");
		expect(stepPart("2026-02-28", 2, 1, DATE_FORM)).toBe("2026-02-01");
	});
});
