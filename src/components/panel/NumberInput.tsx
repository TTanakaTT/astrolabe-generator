import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { clamp } from "../../astro/math";
import { HapticButton } from "../haptics";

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

/**
 * Keep only what a number of this kind can contain: digits, a decimal point
 * unless the steps are whole, and a leading minus when the value can be
 * negative. A decimal comma, as some number pads have, becomes a point.
 */
export function numberText(text: string, step: number, min: number): string {
	const negative = min < 0 && text.trimStart().startsWith("-");
	let s = text.replace(/,/g, ".").replace(/[^\d.]/g, "");
	if (step >= 1) s = s.replace(/\./g, "");
	else {
		const dot = s.indexOf(".");
		if (dot >= 0) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
	}
	return (negative ? "-" : "") + s;
}

/**
 * Numeric input that keeps the typed text while focused. Only digits (and a
 * decimal point where the value has one) can be typed, and phones show a
 * number pad. The arrow keys step the value up and down.
 */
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

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") commitText(e.currentTarget.value);
		const dir = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
		if (!dir) return;
		e.preventDefault();
		const v = clamp(Math.round((value + dir * step) / step) * step, min, max);
		setDraft(format(v));
		onCommit(v);
	};

	return (
		<input
			ref={ref}
			type="text"
			className="number"
			inputMode={step >= 1 ? "numeric" : "decimal"}
			autoComplete="off"
			role="spinbutton"
			aria-valuemin={min}
			aria-valuemax={max}
			aria-valuenow={value}
			id={id}
			disabled={disabled}
			value={draft ?? format(value)}
			onFocus={(e) => setDraft(e.target.value)}
			onChange={(e) => setDraft(numberText(e.target.value, step, min))}
			onKeyDown={onKeyDown}
			onBlur={() => setDraft(null)}
		/>
	);
}

interface SignedProps extends Omit<Props, "min"> {
	/** Labels of the keys for positive and negative values, e.g. N and S. */
	signs: { pos: string; neg: string; label: string };
}

/**
 * A signed value entered as its size, with a pair of keys for the sign (N or
 * S for latitude, E or W for longitude): phone number pads have no minus key.
 * At zero the sign chosen is remembered for the next size typed.
 */
export function SignedNumberInput({
	value,
	max,
	signs,
	disabled,
	onCommit,
	...rest
}: SignedProps) {
	const [zeroNegative, setZeroNegative] = useState(false);
	const negative = value === 0 ? zeroNegative : value < 0;

	const choose = (neg: boolean) => {
		setZeroNegative(neg);
		if (value !== 0 && neg !== negative) onCommit(-value);
	};

	return (
		<>
			<fieldset className="bank sign-keys" aria-label={signs.label}>
				{[false, true].map((neg) => (
					<HapticButton
						key={String(neg)}
						className="key"
						aria-pressed={neg === negative}
						disabled={disabled}
						onPress={() => choose(neg)}
					>
						{neg ? signs.neg : signs.pos}
					</HapticButton>
				))}
			</fieldset>
			<NumberInput
				{...rest}
				value={Math.abs(value)}
				min={0}
				max={max}
				disabled={disabled}
				onCommit={(v) => onCommit(negative ? -v : v)}
			/>
		</>
	);
}
