import {
	type ChangeEvent,
	type CSSProperties,
	type KeyboardEvent,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	complete,
	type FixedForm,
	formLength,
	partAt,
	stepPart,
	tidy,
} from "./fixedFormat";

interface Props {
	id: string;
	/** The value, whole and in the form, e.g. 2026-11-30. */
	value: string;
	form: FixedForm;
	/** Offers the browser's own calendar or clock for picking the value. */
	picker?: { type: "date" | "time"; label: string };
	onCommit: (value: string) => void;
}

/** The id of the browser's own field behind a fixed field's picker. */
export const pickerId = (id: string) => `${id}-picker`;

/** Opens a date or time field's picker, if the browser can; says whether it did. */
function showPickerOf(input: HTMLInputElement | null): boolean {
	if (!input || typeof input.showPicker !== "function") return false;
	try {
		input.showPicker();
		return true;
	} catch {
		return false;
	}
}

/** A calendar page, or a clock face, engraved at the end of the field. */
function PickerIcon({ type }: { type: "date" | "time" }) {
	return (
		<svg className="picker-icon" viewBox="0 0 16 16" aria-hidden="true">
			{type === "date" ? (
				<>
					<rect x="2" y="3.5" width="12" height="10.5" rx="1" />
					<path d="M2 6.8h12M5 2v3M11 2v3" />
				</>
			) : (
				<>
					<circle cx="8" cy="8" r="6" />
					<path d="M8 4.6V8l2.4 1.6" />
				</>
			)}
		</svg>
	);
}

/**
 * A text field of a fixed form, such as a date or a time, drawn as the
 * window of a counter. It keeps the typed text while focused; the separators
 * go in by themselves as the digits are typed, and short parts are padded
 * with zeros when the field is left or Enter is pressed (1:00 becomes 01:00).
 * Something incomplete or out of range is dropped for the value it replaced.
 * The arrow keys step the part the caret is in.
 *
 * With a picker, a calendar or clock at the end of the field opens the
 * picker of the browser's own date or time field, which lies unseen beneath
 * it. On touch screens that field covers the whole field instead, so that a
 * tap brings up the phone's own picker, as a date or time field would.
 */
export function FixedInput({ id, value, form, picker, onCommit }: Props) {
	const ref = useRef<HTMLInputElement>(null);
	const pickerRef = useRef<HTMLInputElement>(null);
	const [draft, setDraft] = useState<string | null>(null);
	// Where the caret goes once a tidied text is shown.
	const caret = useRef<number | null>(null);

	useLayoutEffect(() => {
		const el = ref.current;
		if (!el || caret.current === null) return;
		el.setSelectionRange(caret.current, caret.current);
		caret.current = null;
	});

	const commitText = (text: string) => {
		const whole = complete(text, form);
		if (whole) onCommit(whole);
		setDraft(whole ?? value);
	};

	// The value is committed on the native change event (blur, or Enter in
	// some browsers); React's onChange fires on every keystroke instead.
	const commitRef = useRef(commitText);
	commitRef.current = commitText;
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const onChange = () => commitRef.current(el.value);
		el.addEventListener("change", onChange);
		return () => el.removeEventListener("change", onChange);
	}, []);

	const onChange = (e: ChangeEvent<HTMLInputElement>) => {
		const typed = e.target.value;
		const { text, caret: placed } = tidy(typed, form);
		caret.current = placed[e.target.selectionStart ?? typed.length];
		setDraft(text);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") commitText(e.currentTarget.value);
		const dir = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
		if (!dir) return;
		e.preventDefault();
		const text = e.currentTarget.value;
		const at = e.currentTarget.selectionStart ?? text.length;
		const next = stepPart(
			complete(text, form) ?? value,
			partAt(text, at, form),
			dir,
			form,
		);
		caret.current = at;
		setDraft(next);
		onCommit(next);
	};

	const field = (
		<input
			ref={ref}
			type="text"
			className={picker ? "counter fixed with-picker" : "counter fixed"}
			style={{ "--cells": formLength(form) } as CSSProperties}
			inputMode="numeric"
			autoComplete="off"
			id={id}
			value={draft ?? value}
			onFocus={(e) => setDraft(e.target.value)}
			onClick={(e) => {
				// On touch screens the browser's own field covers this one, so a
				// click that reaches it came from its label: open the phone's
				// picker, as a tap on the field does.
				if (!picker || !matchMedia("(pointer: coarse)").matches) return;
				if (showPickerOf(pickerRef.current)) e.currentTarget.blur();
			}}
			onChange={onChange}
			onKeyDown={onKeyDown}
			onBlur={() => setDraft(null)}
		/>
	);
	if (!picker) return field;
	const openPicker = () => {
		if (!showPickerOf(pickerRef.current)) pickerRef.current?.focus();
	};
	return (
		<span className="picker-field">
			{field}
			<button
				type="button"
				className="picker-button"
				aria-label={picker.label}
				tabIndex={-1}
				onClick={openPicker}
			>
				<PickerIcon type={picker.type} />
			</button>
			<input
				ref={pickerRef}
				id={pickerId(id)}
				type={picker.type}
				className="picker-input"
				// The text field and the button stand for it; read out, it would
				// be a second control of the same name.
				aria-hidden="true"
				tabIndex={-1}
				value={value}
				min={picker.type === "date" ? "1000-01-01" : undefined}
				max={picker.type === "date" ? "9999-12-31" : undefined}
				step={picker.type === "time" ? 60 : undefined}
				onChange={(e) => {
					// A time can come with seconds; the form keeps the minute.
					const whole = complete(
						e.target.value.slice(0, formLength(form)),
						form,
					);
					if (whole) onCommit(whole);
				}}
			/>
		</span>
	);
}
