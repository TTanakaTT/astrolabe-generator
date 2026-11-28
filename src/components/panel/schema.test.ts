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
	it("shows every setting exactly once (the view is chosen above the drawing)", () => {
		const keys = fields.map((f) => f.key);
		expect(new Set(keys).size).toBe(keys.length);
		const expected = (Object.keys(DEFAULT_STATE) as StateKey[]).filter(
			(k) => k !== "view",
		);
		expect([...keys].sort()).toEqual([...expected].sort());
	});

	describe.each(Object.keys(LOCALES))("%s locale", (lng) => {
		const t = (path: string) => lookup(LOCALES[lng], path);

		it("has text for every tab and section", () => {
			for (const tab of PANEL) {
				expect(t(`tabs.${tab.id}.label`), tab.id).toBeTypeOf("string");
				if (tab.intro)
					expect(t(`tabs.${tab.id}.intro`), tab.id).toBeTypeOf("string");
				for (const s of tab.sections) {
					expect(t(`sections.${tab.id}.${s.id}.title`), s.id).toBeTypeOf(
						"string",
					);
					if (s.sub)
						expect(t(`sections.${tab.id}.${s.id}.sub`), s.id).toBeTypeOf(
							"string",
						);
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
			}
		});
	});
});
