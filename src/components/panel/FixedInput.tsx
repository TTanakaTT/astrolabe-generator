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
	disabled?: boolean;
	onCommit: (value: string) => void;
}

/**
 * A text field of a fixed form, such as a date or a time, drawn as the
 * window of a counter. It keeps the typed text while focused; the separators
 * go in by themselves as the digits are typed, and short parts are padded
 * with zeros when the field is left or Enter is pressed (1:00 becomes 01:00).
 * Something incomplete or out of range is dropped for the value it replaced.
 * The arrow keys step the part the caret is in.
 */
export function FixedInput({ id, value, form, disabled, onCommit }: Props) {
	const ref = useRef<HTMLInputElement>(null);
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

	return (
		<input
			ref={ref}
			type="text"
			className="counter fixed"
			style={{ "--cells": formLength(form) } as CSSProperties}
			inputMode="numeric"
			autoComplete="off"
			id={id}
			disabled={disabled}
			value={draft ?? value}
			onFocus={(e) => setDraft(e.target.value)}
			onChange={onChange}
			onKeyDown={onKeyDown}
			onBlur={() => setDraft(null)}
		/>
	);
}
