import { describe, expect, it } from "vitest";
import en from "../../i18n/locales/en.json";
import ja from "../../i18n/locales/ja.json";
import { DEFAULT_STATE } from "../../state/defaults";
import type { StateKey } from "../../state/types";
import { type Field, PANEL } from "./schema";

const LOCALES = { en, ja } as Record<string, unknown>;
const lookup = (obj: unknown, path: string) =>
	path
		.split(".")
		.reduce<unknown>(
			(o, k) => (o as Record<string, unknown> | undefined)?.[k],
			obj,
		);

const fields: Field[] = PANEL.flatMap((tab) =>
	tab.sections.flatMap((s) => s.items.filter((i): i is Field => "key" in i)),
);

describe("control panel schema", () => {
	// The face and separation are chosen on the drawing, and following the
	// present moment is set by the date field and its button.
	it("shows every setting exactly once", () => {
		const keys = fields.map((f) => f.key);
		expect(new Set(keys).size).toBe(keys.length);
		const expected = (Object.keys(DEFAULT_STATE) as StateKey[]).filter(
			(k) => k !== "view" && k !== "separated" && k !== "followNow",
		);
		expect([...keys].sort()).toEqual([...expected].sort());
	});

	it("gives a part the same subtitle setting on every tab", () => {
		const sub = new Map<string, boolean>();
		for (const tab of PANEL)
			for (const s of tab.sections) {
				const seen = sub.get(s.id);
				if (seen !== undefined) expect(Boolean(s.sub), s.id).toBe(seen);
				sub.set(s.id, Boolean(s.sub));
			}
	});

	it("lays every choice out as a full rectangle of keys", () => {
		for (const f of fields) {
			if (f.type !== "choice") continue;
			const cols = f.columns ?? f.options.length;
			expect(f.options.length % cols, f.key).toBe(0);
		}
	});

	describe.each(Object.keys(LOCALES))("%s locale", (lng) => {
		const t = (path: string) => lookup(LOCALES[lng], path);

		it("has text for every tab and section", () => {
			for (const tab of PANEL) {
				expect(t(`tabs.${tab.id}`), tab.id).toBeTypeOf("string");
				for (const s of tab.sections) {
					expect(t(`sections.${s.id}.title`), s.id).toBeTypeOf("string");
					if (s.sub)
						expect(t(`sections.${s.id}.sub`), s.id).toBeTypeOf("string");
				}
			}
		});

		it("has text for the buttons on the drawing", () => {
			for (const key of [
				"showBack",
				"showFront",
				"separate",
				"join",
				"fullscreen",
				"exitFullscreen",
			])
				expect(t(`stage.${key}`), key).toBeTypeOf("string");
		});

		it("has a label for every action button", () => {
			for (const tab of PANEL)
				for (const s of tab.sections)
					for (const item of s.items) {
						if (item.type !== "actions") continue;
						for (const { id, busyKey } of item.actions) {
							expect(t(`actions.${id}`), id).toBeTypeOf("string");
							if (busyKey) expect(t(busyKey), busyKey).toBeTypeOf("string");
						}
					}
			expect(t("actions.now"), "now").toBeTypeOf("string");
		});

		it("has a label for every option of a drum", () => {
			for (const f of fields) {
				if (f.type !== "drum") continue;
				for (const v of f.options)
					expect(t(f.optionKey(v)), `${f.key}=${v}`).toBeTypeOf("string");
				expect(t(f.otherKey), f.key).toBeTypeOf("string");
			}
		});

		it("has a label for every option of a choice", () => {
			for (const f of fields) {
				if (f.type !== "choice") continue;
				for (const v of f.options) {
					const label = f.optionKey
						? t(f.optionKey(v))
						: (t(`controls.${f.key}.options.${v}`) ??
							(f.degreeOptions ? v : undefined));
					expect(label, `${f.key}=${v}`).toBeDefined();
				}
			}
		});

		it("has a label, and any hint or note asked for, for every control", () => {
			for (const f of fields) {
				expect(t(`controls.${f.key}.label`), f.key).toBeTypeOf("string");
				if (f.hint)
					expect(t(`controls.${f.key}.hint`), f.key).toBeTypeOf("string");
				if (f.note)
					expect(t(`controls.${f.key}.note`), f.key).toBeTypeOf("string");
				if (f.type === "choice" && f.captions)
					expect(t(`controls.${f.key}.captions`), f.key).toBeTypeOf("object");
				if (f.type === "number" && f.prefix)
					expect(t(`controls.${f.key}.prefix`), f.key).toBeTypeOf("string");
			}
		});
	});
});
