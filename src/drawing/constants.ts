/** Drawing dimensions in SVG user units. */

/** Plate radius (the outer declination circle). */
export const R = 200;
export const W_HOUR = 20;
export const W_DEG = 20;
export const RIM = 4;
export const R1 = R + W_HOUR;
export const R2 = R1 + W_DEG;
export const ROUT = R2 + RIM;
export const THRONE_H = 58;

export const VIEW_BOX = {
	x: -(ROUT + 10),
	y: -(ROUT + THRONE_H + 10),
	w: 2 * (ROUT + 10),
	h: 2 * ROUT + THRONE_H + 20,
};

export const ZODIAC_SYMBOLS = [
	"♈",
	"♉",
	"♊",
	"♋",
	"♌",
	"♍",
	"♎",
	"♏",
	"♐",
	"♑",
	"♒",
	"♓",
].map(
	// U+FE0E forces text (not emoji) presentation.
	(c) => `${c}\uFE0E`,
);

export const ROMAN_HOURS = [
	"XII",
	"I",
	"II",
	"III",
	"IV",
	"V",
	"VI",
	"VII",
	"VIII",
	"IX",
	"X",
	"XI",
];
