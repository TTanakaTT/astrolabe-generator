import { clamp } from "../../astro/math";

/** A local date and time, to the minute, taken apart. */
export interface DateTimeParts {
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
}

export type DateTimePart = keyof DateTimeParts;

/** The range each part can take; a day is further held to its month. */
export const PART_RANGE: Record<DateTimePart, [number, number]> = {
	year: [1000, 9999],
	month: [1, 12],
	day: [1, 31],
	hour: [0, 23],
	minute: [0, 59],
};

/** Days in a month (1–12) of a year. */
export function daysInMonth(year: number, month: number): number {
	return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Takes apart a moment written as YYYY-MM-DDTHH:MM. */
export function splitLocal(dt: string): DateTimeParts {
	const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(dt);
	const [year, month, day, hour, minute] = m
		? m.slice(1).map(Number)
		: [2000, 1, 1, 0, 0];
	return { year, month, day, hour, minute };
}

/**
 * Puts the parts back together as YYYY-MM-DDTHH:MM, each held to its range
 * and the day to the length of its month, so that moving from the 31st into
 * a shorter month lands on its last day.
 */
export function joinLocal(p: DateTimeParts): string {
	const held = (k: DateTimePart, v: number) =>
		clamp(Math.round(v), PART_RANGE[k][0], PART_RANGE[k][1]);
	const year = held("year", p.year);
	const month = held("month", p.month);
	const day = clamp(held("day", p.day), 1, daysInMonth(year, month));
	const pad = (v: number) => String(v).padStart(2, "0");
	return `${year}-${pad(month)}-${pad(day)}T${pad(held("hour", p.hour))}:${pad(held("minute", p.minute))}`;
}
