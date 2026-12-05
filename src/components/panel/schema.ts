import { effectiveObliquity } from "../../state/derive";
import { PRESETS } from "../../state/presets";
import { RESOLUTIONS } from "../../state/sizes";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";

/**
 * Declarative description of the control panel.
 *
 * The panel has three tabs. "Observe" holds what you turn and set on the
 * instrument, and "Design" how it is made: the lines, scales and words
 * engraved on it and the shapes of its parts. Both are divided by part, the
 * front in the order the parts are stacked (mater, plate, rete, rule), then
 * the back (mater, alidade). "Design" opens with what the whole instrument
 * shares (the typeface) and ends with the astronomical constants.
 * "Output" covers how the screen and the drawing are shown, and saving it.
 *
 * Labels come from the locale files: `controls.<key>.label`,
 * `controls.<key>.hint`, `controls.<key>.note`, `controls.<key>.signs`,
 * `controls.<key>.options.<value>` and `controls.<key>.captions.<value>`; tab
 * names from `tabs.<tab>`; section texts from `sections.<id>.title` and
 * `sections.<id>.sub`. A section is named after its part, so a part shown on
 * two tabs reads the same on both.
 */

export type UnitKey = "deg" | "hours" | "mag";

/**
 * A switch that holds a value at one worked out for it (the rule pointed at
 * the Sun, the obliquity for the date). While it is on, the control shows
 * the value held and does not move; trying to move it tugs at the switch.
 */
export interface Lock {
	/**
	 * The switch, drawn with a padlock between the control's name and the
	 * control itself, with its words from `controls.<by>.label`.
	 */
	by: StateKey;
	/** Whether the value is held now. */
	on: (st: AstrolabeState, sun: SunPosition | null) => boolean;
	/** The value it is held at. */
	value: (st: AstrolabeState, sun: SunPosition | null) => number;
}

interface FieldBase {
	key: StateKey;
	hint?: boolean;
	/** A few words after the label saying what the line or scale shows. */
	note?: boolean;
	lock?: Lock;
}

/**
 * A slider read against a printed scale. The exact value is not shown: the
 * scale has a labelled tick every `major` and a short tick every `minor`.
 */
export interface SliderField extends FieldBase {
	type: "slider";
	min: number;
	max: number;
	step: number;
	unit?: UnitKey;
	major: number;
	minor: number;
}

export interface NumberField extends FieldBase {
	type: "number";
	min: number;
	max: number;
	step: number;
	unit?: UnitKey;
	/**
	 * Enter the size of a signed value, with a pair of keys for the sign
	 * (`controls.<key>.signs.pos`, `.neg` and `.label`), e.g. N and S for
	 * latitude: phone number pads have no minus key.
	 */
	signs?: boolean;
}

/**
 * One of a few values, shown as a block of joined keys. The block is a full
 * rectangle: `columns` keys per row (all options in one row by default), and
 * the number of options is a multiple of it.
 */
export interface ChoiceField extends FieldBase {
	type: "choice";
	options: readonly (string | number)[];
	columns?: number;
	/**
	 * Words printed under some keys (`controls.<key>.captions.<value>`), e.g.
	 * the names of the twilights.
	 */
	captions?: boolean;
	/** Options without a translation are shown as the value followed by a degree sign. */
	degreeOptions?: boolean;
	/** Translation key for an option label, overriding `controls.<key>.options.<value>`. */
	optionKey?: (value: string | number) => string;
}

export interface CheckField extends FieldBase {
	type: "check";
}

/**
 * A date and time, with a button beside it that brings it back to the present
 * moment.
 */
export interface DateTimeField extends FieldBase {
	type: "datetime";
}

export type ActionId = "now" | "svg" | "png" | "reset";

export interface ActionsItem {
	type: "actions";
	actions: readonly { id: ActionId; busyKey?: string }[];
}

export interface NoteItem {
	type: "note";
	textKey: string;
}

export type Field =
	| SliderField
	| NumberField
	| ChoiceField
	| CheckField
	| DateTimeField;
/** The language of the interface (see LanguageChoice). */
export interface LanguageItem {
	type: "uiLang";
}

export type PanelItem = Field | ActionsItem | NoteItem | LanguageItem;

export interface PanelSection {
	id: string;
	/** Show a one-line subtitle (`sections.<id>.sub`) under the title. */
	sub?: boolean;
	items: readonly PanelItem[];
}

export type TabId = "observe" | "design" | "output";

export interface PanelTab {
	id: TabId;
	/** Compact layout for long lists of scales. */
	compact?: boolean;
	sections: readonly PanelSection[];
}

export const PANEL: readonly PanelTab[] = [
	{
		id: "observe",
		sections: [
			{
				id: "plate",
				sub: true,
				items: [
					{
						type: "choice",
						key: "preset",
						options: PRESETS.map((p) => p.id),
						columns: 3,
						optionKey: (v) => `presets.${v}`,
					},
					{
						type: "number",
						key: "lat",
						min: -89.5,
						max: 89.5,
						step: 0.01,
						unit: "deg",
						signs: true,
					},
				],
			},
			{
				id: "rete",
				sub: true,
				items: [
					{ type: "datetime", key: "dt" },
					{
						type: "number",
						key: "lon",
						min: -180,
						max: 180,
						step: 0.01,
						unit: "deg",
						signs: true,
					},
					{
						type: "slider",
						key: "lst",
						min: 0,
						max: 24,
						step: 0.01,
						unit: "hours",
						major: 6,
						minor: 1,
					},
				],
			},
			{
				id: "rule",
				sub: true,
				items: [
					{ type: "check", key: "rule" },
					{
						type: "slider",
						key: "ruleAngle",
						min: 0,
						max: 360,
						step: 0.1,
						unit: "deg",
						major: 90,
						minor: 15,
						lock: {
							by: "ruleSun",
							on: (s, sun) => s.ruleSun && sun !== null,
							value: (s) => s.ruleAngle,
						},
					},
				],
			},
			{
				id: "alidade",
				sub: true,
				items: [
					{
						type: "slider",
						key: "alidadeAngle",
						min: -90,
						max: 90,
						step: 0.1,
						unit: "deg",
						major: 30,
						minor: 10,
					},
				],
			},
			{
				id: "handling",
				items: [
					{ type: "choice", key: "drag", options: ["rete", "rule", "none"] },
				],
			},
		],
	},
	{
		id: "design",
		compact: true,
		sections: [
			{
				id: "whole",
				sub: true,
				items: [{ type: "choice", key: "font", options: ["serif", "sans"] }],
			},
			{
				id: "materFront",
				sub: true,
				items: [
					{
						type: "choice",
						key: "hourStyle",
						options: ["roman", "arabic", "0-23", "24", "none"],
					},
					{
						type: "choice",
						key: "hourDiv",
						options: [1, 2, 4, 6, 12],
					},
					{
						type: "choice",
						key: "degStyle",
						options: ["360", "quad", "none"],
					},
					{ type: "check", key: "throne" },
				],
			},
			{
				id: "plate",
				sub: true,
				items: [
					{
						type: "choice",
						key: "almStep",
						degreeOptions: true,
						options: [1, 2, 3, 5, 6, 10, 12, 15],
						columns: 4,
					},
					{
						type: "choice",
						key: "aziStep",
						degreeOptions: true,
						options: [0, 5, 10, 15, 30, 45],
					},
					{
						type: "choice",
						key: "twilight",
						options: ["none", "6", "12", "18", "all"],
						captions: true,
					},
					{ type: "check", key: "unequal", note: true },
					{
						type: "choice",
						key: "houses",
						options: ["none", "regio", "campanus"],
						note: true,
					},
					{ type: "check", key: "tropics", note: true },
					{
						type: "choice",
						key: "plateLabels",
						options: ["none", "la", "en", "ja"],
					},
					{
						type: "slider",
						key: "limitDec",
						min: -70,
						max: -5,
						step: 0.5,
						unit: "deg",
						major: 10,
						minor: 5,
						lock: {
							by: "limitAuto",
							on: (s) => s.limitAuto,
							value: (s) => -effectiveObliquity(s),
						},
					},
				],
			},
			{
				id: "rete",
				sub: true,
				items: [
					{
						type: "slider",
						key: "magLimit",
						min: 0,
						max: 4,
						step: 0.1,
						unit: "mag",
						major: 1,
						minor: 0.5,
					},
					{
						type: "choice",
						key: "starNames",
						options: ["none", "en", "ja"],
					},
					{
						type: "choice",
						key: "eclTick",
						options: [1, 2, 5],
					},
					{
						type: "choice",
						key: "zodiac",
						options: ["la", "en", "ja", "symbol"],
					},
				],
			},
			{
				id: "rule",
				sub: true,
				items: [
					{ type: "choice", key: "ruleShape", options: ["straight", "crank"] },
					{ type: "choice", key: "ruleEnds", options: ["both", "one"] },
					{ type: "check", key: "ruleDec" },
				],
			},
			{
				id: "materBack",
				sub: true,
				items: [
					{ type: "check", key: "altScale" },
					{
						type: "choice",
						key: "calendar",
						options: ["none", "la", "en", "ja"],
					},
					{
						type: "choice",
						key: "calendarCentre",
						options: ["concentric", "eccentric"],
						note: true,
					},
					{
						type: "choice",
						key: "zodiacRing",
						options: ["none", "la", "en", "ja", "symbol"],
					},
					{ type: "check", key: "hourArcs", note: true },
					{ type: "check", key: "shadow", note: true },
					{ type: "check", key: "sineQ", note: true },
				],
			},
			{
				id: "alidade",
				sub: true,
				items: [
					{
						type: "choice",
						key: "alidadeShape",
						options: ["straight", "crank"],
					},
				],
			},
			{
				id: "constants",
				sub: true,
				items: [
					{ type: "check", key: "precess" },
					{
						type: "number",
						key: "eps",
						min: 21,
						max: 25,
						step: 0.01,
						unit: "deg",
						lock: {
							by: "autoEps",
							on: (s) => s.autoEps,
							value: (s) => effectiveObliquity(s),
						},
					},
				],
			},
		],
	},
	{
		id: "output",
		sections: [
			{
				id: "display",
				items: [
					{ type: "uiLang" },
					{ type: "choice", key: "finish", options: ["color", "mono"] },
					{
						type: "slider",
						key: "lw",
						min: 0.4,
						max: 2.5,
						step: 0.05,
						major: 0.5,
						minor: 0.1,
						// The coloured metal is engraved at fixed widths.
						note: true,
					},
				],
			},
			{
				id: "export",
				items: [
					{
						type: "choice",
						key: "resolution",
						options: RESOLUTIONS,
					},
					{
						type: "actions",
						actions: [
							{ id: "svg" },
							{ id: "png", busyKey: "messages.pngWorking" },
							{ id: "reset" },
						],
					},
					{ type: "note", textKey: "messages.saveNote" },
				],
			},
		],
	},
];
