/**
 * The moment observed is kept as YYYY-MM-DDTHH:MM and entered in two fields,
 * a date (YYYY-MM-DD) and a time (HH:MM).
 */

export const datePart = (dt: string) => dt.slice(0, 10);
export const timePart = (dt: string) => dt.slice(11, 16);

/**
 * The moment with its date or its time replaced by what a field holds, or
 * null while the field holds nothing whole (as while a part is being typed).
 */
export function withDate(dt: string, date: string): string | null {
	return /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T${timePart(dt)}` : null;
}

export function withTime(dt: string, time: string): string | null {
	// Some browsers add seconds when a step allows them; the minute is kept.
	const m = /^(\d{2}:\d{2})(:\d{2}(\.\d+)?)?$/.exec(time);
	return m ? `${datePart(dt)}T${m[1]}` : null;
}
