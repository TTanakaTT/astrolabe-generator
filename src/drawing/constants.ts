/** Drawing dimensions in SVG user units. */

/** Width of the hour ring on the front limb. */
export const W_HOUR = 20;
/** Width of the degree ring on the front limb. */
export const W_DEG = 20;
export const RIM = 4;
/** Outer radius of the instrument. */
export const ROUT = 244;
/** Radius of the head of the pin through the centre, that holds the parts together. */
export const PIN_R = 3;
/** Height of the throne, with the shackle and the ring, above the rim. */
export const THRONE_H = 133;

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
