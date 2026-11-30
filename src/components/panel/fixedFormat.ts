/**
 * Fields of a fixed form, such as a date (YYYY-MM-DD) or a time (HH:MM): runs
 * of digits, each a set length, with a separator between them.
 */
export interface FixedForm {
	/** The number of digits in each part. */
	parts: number[];
	/** What stands between the parts. */
	separator: string;
	/** The lowest and highest value of each part. */
	ranges: (text: string[]) => [number, number][];
}

const days = (year: number, month: number) =>
	new Date(Date.UTC(year, month, 0)).getUTCDate();

export const DATE_FORM: FixedForm = {
	parts: [4, 2, 2],
	separator: "-",
	ranges: ([y, m]) => [
		[1000, 9999],
		[1, 12],
		[1, days(Number(y) || 2000, Number(m) || 1)],
	],
};

export const TIME_FORM: FixedForm = {
	parts: [2, 2],
	separator: ":",
	ranges: () => [
		[0, 23],
		[0, 59],
	],
};

/** The number of figures the field shows, separators included. */
export const formLength = (form: FixedForm) =>
	form.parts.reduce((a, b) => a + b, 0) + form.parts.length - 1;

/**
 * Tidies what has been typed into the form, as it is typed: digits fill each
 * part, running on into the next once a part is full, and any other mark
 * ends a part early. Short parts are kept as they are until the field is
 * left (see `complete`). Also gives, for each count of characters typed, how
 * many characters of the result they make, so that the caret can be kept in
 * its place.
 */
export function tidy(
	typed: string,
	form: FixedForm,
): { text: string; caret: number[] } {
	const parts = [""];
	const caret = [0];
	const render = () => parts.join(form.separator);
	for (const ch of typed) {
		const i = parts.length - 1;
		const last = i === form.parts.length - 1;
		if (/\d/.test(ch)) {
			if (parts[i].length < form.parts[i]) parts[i] += ch;
			else if (!last) parts.push(ch);
		} else if (parts[i] !== "" && !last) {
			parts.push("");
		}
		caret.push(render().length);
	}
	return { text: render(), caret };
}

/**
 * The value of a field once it is left: every part present, padded with
 * leading zeros and within its range; otherwise null.
 */
export function complete(text: string, form: FixedForm): string | null {
	const parts = text.split(form.separator);
	if (parts.length !== form.parts.length) return null;
	if (parts.some((p, i) => !/^\d+$/.test(p) || p.length > form.parts[i]))
		return null;
	const padded = parts.map((p, i) => p.padStart(form.parts[i], "0"));
	const ranges = form.ranges(padded);
	const fits = padded.every((p, i) => {
		const v = Number(p);
		return v >= ranges[i][0] && v <= ranges[i][1];
	});
	return fits ? padded.join(form.separator) : null;
}

/** Which part the caret at `at` stands in. */
export function partAt(text: string, at: number, form: FixedForm): number {
	const before = text.slice(0, at).split(form.separator).length - 1;
	return Math.min(before, form.parts.length - 1);
}

/**
 * Steps one part of a whole value up or down by one, coming round from its
 * highest value to its lowest and back, the others left as they are. A day
 * past the end of its month after a change of month is brought back to its
 * last day.
 */
export function stepPart(
	value: string,
	part: number,
	dir: number,
	form: FixedForm,
): string {
	const parts = value.split(form.separator);
	const [lo, hi] = form.ranges(parts)[part];
	const v = Number(parts[part]) + dir;
	const next = v > hi ? lo : v < lo ? hi : v;
	parts[part] = String(next).padStart(form.parts[part], "0");
	const ranges = form.ranges(parts);
	const held = parts.map((p, i) =>
		String(Math.min(Math.max(Number(p), ranges[i][0]), ranges[i][1])).padStart(
			form.parts[i],
			"0",
		),
	);
	return held.join(form.separator);
}
