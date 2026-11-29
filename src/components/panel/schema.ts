import { PRESETS } from "../../state/presets";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";

/**
 * Declarative description of the control panel.
 *
 * The panel has three tabs. "Observe" holds what you turn and set on the
 * instrument, part by part in the order they are stacked (plate, rete, rule,
 * then the alidade on the back). "Scales" chooses the lines and scales drawn
 * on each part. "Output" covers how the drawing is shown, and saving and
 * printing it.
 *
 * Labels come from the locale files: `controls.<key>.label`,
 * `controls.<key>.hint`, `controls.<key>.note`, `controls.<key>.prefix`,
 * `controls.<key>.options.<value>` and `controls.<key>.captions.<value>`; tab
 * texts from `tabs.<tab>.label` and `tabs.<tab>.intro`; section texts from
 * `sections.<tab>.<id>.title` and `sections.<tab>.<id>.sub`.
 */

export type UnitKey = "deg" | "hours" | "mag" | "times" | "mm" | "year";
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

export interface CheckField extends FieldBase {
	type: "check";
}

export interface DateTimeField extends FieldBase {
	type: "datetime";
}

export type ActionId = "now" | "svg" | "png" | "print" | "link" | "reset";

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
export type PanelItem = Field | ActionsItem | NoteItem;

export interface PanelSection {
	id: string;
	/** Show a one-line subtitle (`sections.<tab>.<id>.sub`) under the title. */
	sub?: boolean;
	items: readonly PanelItem[];
}

export type TabId = "observe" | "scales" | "output";

export interface PanelTab {
	id: TabId;
	/** Show a one-line introduction (`tabs.<id>.intro`) at the top. */
	intro?: boolean;
	/** Compact layout for long lists of scales. */
	compact?: boolean;
	sections: readonly PanelSection[];
}

export const PANEL: readonly PanelTab[] = [
	{
		id: "observe",
		intro: true,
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
						prefix: true,
					},
				],
			},
			{
				id: "rete",
				sub: true,
				items: [
					{ type: "check", key: "rete" },
					{ type: "check", key: "linkTime" },
					{ type: "datetime", key: "dt" },
					{ type: "actions", actions: [{ id: "now" }] },
					{
						type: "number",
						key: "lon",
						min: -180,
						max: 180,
						step: 0.01,
						unit: "deg",
						hint: true,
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
						hint: true,
						disabled: (s) => s.linkTime,
					},
					{ type: "check", key: "showSun", note: true },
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
					{ type: "check", key: "alidade" },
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
		intro: true,
		compact: true,
		sections: [
			{
				id: "plate",
				sub: true,
				items: [
					{
						type: "choice",
						key: "almStep",
						degreeOptions: true,
						options: [1, 2, 3, 5, 10, 15],
						note: true,
					},
					{
						type: "choice",
						key: "aziStep",
						degreeOptions: true,
						options: [0, 5, 10, 15, 30, 45],
						note: true,
					},
					{
						type: "choice",
						key: "twilight",
						options: ["none", "6", "12", "18", "all"],
						note: true,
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
						note: true,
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
						note: true,
						disabled: (s) => !s.starNames,
					},
					{
						type: "choice",
						key: "eclTick",
						options: [1, 2, 5],
						note: true,
					},
					{ type: "check", key: "bars" },
				],
			},
			{
				id: "limb",
				sub: true,
				items: [
					{
						type: "choice",
						key: "hourStyle",
						options: ["roman", "0-23", "24", "none"],
						note: true,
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
						note: true,
						hint: true,
					},
					{ type: "check", key: "throne", note: true },
				],
			},
			{
				id: "back",
				sub: true,
				items: [
					{ type: "check", key: "altScale", note: true },
					{ type: "check", key: "calendar", note: true },
					{ type: "check", key: "zodiacRing" },
					{ type: "check", key: "hourArcs", note: true },
					{ type: "check", key: "shadow", note: true },
					{ type: "check", key: "sineQ", note: true },
				],
			},
			{
				id: "constants",
				items: [
					{
						type: "number",
						key: "epoch",
						min: -3000,
						max: 5000,
						step: 1,
						unit: "year",
						note: true,
					},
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
						unit: "times",
						major: 0.5,
						minor: 0.1,
					},
					{
						type: "choice",
						key: "reteStyle",
						options: ["cut", "line"],
						hint: true,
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
							{ id: "print" },
							{ id: "link" },
							{ id: "reset" },
						],
					},
					{ type: "note", textKey: "messages.printNote" },
				],
			},
		],
	},
];
