import { PRESETS } from "../../state/presets";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";

/**
 * Declarative description of the control panel.
 *
 * The panel has three tabs. "Observe" holds what you turn and set on the
 * instrument, and "Scales" the lines and scales drawn on it; both are divided
 * by part, the front in the order the parts are stacked (mater, plate, rete,
 * rule), then the back (mater, alidade). The astronomical constants come last
 * on "Scales".
 * "Output" covers how the drawing is shown and saving it.
 *
 * Labels come from the locale files: `controls.<key>.label`,
 * `controls.<key>.hint`, `controls.<key>.note`, `controls.<key>.prefix`,
 * `controls.<key>.options.<value>` and `controls.<key>.captions.<value>`; tab
 * names from `tabs.<tab>`; section texts from `sections.<id>.title` and
 * `sections.<id>.sub`. A section is named after its part, so a part shown on
 * two tabs reads the same on both.
 */

export type UnitKey = "deg" | "hours" | "mag" | "mm";
type DisabledFn = (st: AstrolabeState, sun: SunPosition | null) => boolean;

interface FieldBase {
	key: StateKey;
	hint?: boolean;
	/** A few words after the label saying what the line or scale shows. */
	note?: boolean;
	disabled?: DisabledFn;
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
	/** Text before the field (`controls.<key>.prefix`), e.g. "N" for latitude. */
	prefix?: boolean;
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

/**
 * One of a list of values, shown as a drum turning in a window: the value
 * on show in the middle, its neighbours curving away above and below. It is
 * a native select underneath, so phones open their own picker.
 */
export interface DrumField extends FieldBase {
	type: "drum";
	options: readonly string[];
	/** Translation key for an option label. */
	optionKey: (value: string) => string;
	/** Translation key for the drum when the value is none of the options. */
	otherKey: string;
}

export interface CheckField extends FieldBase {
	type: "check";
}

/**
 * A date and time, with a button beside it that brings it back to the present
 * moment. The button is disabled while the date follows the present.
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
	| DrumField
	| CheckField
	| DateTimeField;
export type PanelItem = Field | ActionsItem | NoteItem;

export interface PanelSection {
	id: string;
	/** Show a one-line subtitle (`sections.<id>.sub`) under the title. */
	sub?: boolean;
	items: readonly PanelItem[];
}

export type TabId = "observe" | "scales" | "output";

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
						type: "drum",
						key: "preset",
						options: PRESETS.map((p) => p.id),
						optionKey: (v) => `presets.${v}`,
						otherKey: "presets.other",
					},
					{
						type: "number",
						key: "lat",
						min: -89.5,
						max: 89.5,
						step: 0.01,
						unit: "deg",
						prefix: true,
					},
				],
			},
			{
				id: "rete",
				sub: true,
				items: [
					{ type: "check", key: "linkTime" },
					{ type: "datetime", key: "dt" },
					{
						type: "number",
						key: "lon",
						min: -180,
						max: 180,
						step: 0.01,
						unit: "deg",
						disabled: (s) => !s.linkTime,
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
						disabled: (s) => s.linkTime,
					},
					{ type: "check", key: "showSun" },
				],
			},
			{
				id: "rule",
				sub: true,
				items: [
					{ type: "check", key: "rule" },
					{ type: "check", key: "ruleSun" },
					{
						type: "slider",
						key: "ruleAngle",
						min: 0,
						max: 360,
						step: 0.1,
						unit: "deg",
						major: 90,
						minor: 15,
						disabled: (s, sun) => s.ruleSun && sun !== null,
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
		],
	},
	{
		id: "scales",
		compact: true,
		sections: [
			{
				id: "materFront",
				sub: true,
				items: [
					{
						type: "choice",
						key: "hourStyle",
						options: ["roman", "0-23", "24", "none"],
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
						options: [1, 2, 3, 5, 10, 15],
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
					{ type: "check", key: "tropics", note: true },
					{ type: "check", key: "plateLabels" },
					{ type: "check", key: "limitAuto" },
					{
						type: "slider",
						key: "limitDec",
						min: -70,
						max: -5,
						step: 0.5,
						unit: "deg",
						major: 10,
						minor: 5,
						disabled: (s) => s.limitAuto,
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
					{ type: "check", key: "starNames" },
					{
						type: "check",
						key: "starUpright",
						disabled: (s) => !s.starNames,
					},
					{
						type: "choice",
						key: "eclTick",
						options: [1, 2, 5],
					},
					{ type: "check", key: "bars" },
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
					{ type: "check", key: "calendar" },
					{ type: "check", key: "zodiacRing" },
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
					{ type: "check", key: "autoEps" },
					{
						type: "number",
						key: "eps",
						min: 21,
						max: 25,
						step: 0.01,
						unit: "deg",
						disabled: (s) => s.autoEps,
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
					{
						type: "choice",
						key: "chartLang",
						// "Follow the interface" is stored as "auto" when the chosen
						// language matches the interface (see chartLangChoice).
						options: ["en", "ja", "la"],
					},
					{ type: "choice", key: "zodiacStyle", options: ["name", "symbol"] },
					{ type: "choice", key: "font", options: ["serif", "sans"] },
					{
						type: "slider",
						key: "lw",
						min: 0.4,
						max: 2.5,
						step: 0.05,
						major: 0.5,
						minor: 0.1,
					},
					{
						type: "choice",
						key: "reteStyle",
						options: ["cut", "line"],
					},
					{ type: "choice", key: "drag", options: ["rete", "rule", "none"] },
				],
			},
			{
				id: "export",
				items: [
					{
						type: "number",
						key: "diameter",
						min: 20,
						max: 2000,
						step: 1,
						unit: "mm",
						hint: true,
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
