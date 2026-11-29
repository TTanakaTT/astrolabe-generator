import { useEffect, useRef, useState } from "react";
import { clamp } from "../../astro/math";

interface Props {
	id: string;
	value: number;
	min: number;
	max: number;
	step: number;
	disabled?: boolean;
	onCommit: (value: number) => void;
}

const format = (v: number) => String(+v.toFixed(2));

/** Numeric input that keeps the typed text while focused. */
export function NumberInput({
	id,
	value,
	min,
	max,
	step,
	disabled,
	onCommit,
}: Props) {
	const ref = useRef<HTMLInputElement>(null);
	const [draft, setDraft] = useState<string | null>(null);

	const commitText = (text: string) => {
		const v = parseFloat(text);
		if (Number.isFinite(v)) onCommit(clamp(v, min, max));
	};

	// The value is committed on the native change event (Enter, blur or the
	// spin buttons); React's onChange fires on every keystroke instead.
	const commitRef = useRef(commitText);
	commitRef.current = commitText;
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const onChange = () => commitRef.current(el.value);
		el.addEventListener("change", onChange);
		return () => el.removeEventListener("change", onChange);
	}, []);

	return (
		<input
			ref={ref}
			type="number"
			id={id}
			min={min}
			max={max}
			step={step}
			disabled={disabled}
			value={draft ?? format(value)}
			onFocus={(e) => setDraft(e.target.value)}
			onChange={(e) => setDraft(e.target.value)}
			onBlur={() => setDraft(null)}
		/>
	);
}
