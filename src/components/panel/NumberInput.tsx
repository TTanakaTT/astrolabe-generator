import {
	type CSSProperties,
	type KeyboardEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { clamp } from "../../astro/math";
import { HapticButton } from "../haptics";

interface Props {
	id: string;
	value: number;
	min: number;
	max: number;
	step: number;
	/**
	 * Set while a switch holds the value: the field can be read and focused
	 * but not changed, and this is called whenever someone tries to.
	 */
	onLocked?: () => void;
	onCommit: (value: number) => void;
}

/** Places before and after the point of a field's counter. */
interface Places {
	whole: number;
	decimals: number;
}

/**
 * The places a field's counter has: before the point, as many as `min` and
 * `max` need; after it, as many as the steps do.
 */
export function placesOf(min: number, max: number, step: number): Places {
	const largest = Math.floor(Math.max(Math.abs(min), Math.abs(max)));
	return {
		whole: String(largest).length,
		decimals: step >= 1 ? 0 : Math.round(-Math.log10(step)),
	};
}

/** How many figures the counter shows, the point included. */
export const counterCells = ({ whole, decimals }: Places) =>
	whole + (decimals ? decimals + 1 : 0);

/**
 * A value as the counter shows it: every place filled, with leading zeros
 * and zeros after the point (23 becomes 23.00, 5.5 becomes 05.50).
 */
export function formatCounter(v: number, { whole, decimals }: Places): string {
	const [int, frac] = Math.abs(v).toFixed(decimals).split(".");
	const padded = int.padStart(whole, "0");
	return (
		(v < 0 ? "-" : "") + (frac === undefined ? padded : `${padded}.${frac}`)
	);
}

/**
 * Keep only what a number of this kind can contain: digits, one decimal
 * point, and a leading minus when the value can be negative. Where the steps
 * are whole, nothing after the point is kept, so that a 5 typed after "180."
 * cannot run on into 1805. A decimal comma, as some number pads have,
 * becomes a point.
 */
export function numberText(text: string, step: number, min: number): string {
	const negative = min < 0 && text.trimStart().startsWith("-");
	let s = text.replace(/,/g, ".").replace(/[^\d.]/g, "");
	const dot = s.indexOf(".");
	if (dot >= 0)
		s =
			step >= 1
				? s.slice(0, dot + 1)
				: s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "");
	return (negative ? "-" : "") + s;
}

/**
 * The value committed from a signed field: a size takes the sign of the key
 * chosen, while a number typed or pasted with a minus keeps its own sign.
 */
export const withSign = (typed: number, negative: boolean) =>
	typed < 0 || !negative ? typed : -typed;

/**
 * Numeric input that keeps the typed text while focused, drawn as the window
 * of a counter. Only digits (and a
 * decimal point where the value has one) can be typed, and phones show a
 * number pad. The arrow keys step the value up and down.
 */
export function NumberInput({
	id,
	value,
	min,
	max,
	step,
	onLocked,
	onCommit,
}: Props) {
	const ref = useRef<HTMLInputElement>(null);
	const [draft, setDraft] = useState<string | null>(null);
	const places = placesOf(min, max, step);
	const format = (v: number) => formatCounter(v, places);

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
		if (onLocked) {
			// A key that would change the value, rather than move about.
			const edits =
				e.key.length === 1 ||
				["Backspace", "Delete", "ArrowUp", "ArrowDown"].includes(e.key);
			if (edits && !e.metaKey && !e.ctrlKey) onLocked();
			return;
		}
		if (e.key === "Enter") commitText(e.currentTarget.value);
		const dir = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
		if (!dir) return;
		e.preventDefault();
		// Step from what has been typed, if it is a number, not only from the
		// value last committed.
		const typed = parseFloat(e.currentTarget.value);
		const from = Number.isFinite(typed) ? typed : value;
		const v = clamp(Math.round((from + dir * step) / step) * step, min, max);
		setDraft(format(v));
		onCommit(v);
	};

	return (
		<input
			ref={ref}
			type="text"
			className="number counter"
			style={{ "--cells": counterCells(places) } as CSSProperties}
			inputMode={step >= 1 ? "numeric" : "decimal"}
			autoComplete="off"
			role="spinbutton"
			aria-valuemin={min}
			aria-valuemax={max}
			aria-valuenow={value}
			id={id}
			readOnly={onLocked !== undefined}
			value={draft ?? format(value)}
			onFocus={(e) => setDraft(e.target.value)}
			onChange={(e) => setDraft(numberText(e.target.value, step, min))}
			onKeyDown={onKeyDown}
			onPaste={(e) => {
				if (!onLocked) return;
				e.preventDefault();
				onLocked();
			}}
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
 * A number typed or pasted with a minus still counts as negative. At zero
 * the sign last shown or chosen is kept for the next size typed.
 */
export function SignedNumberInput({
	value,
	max,
	signs,
	onCommit,
	...rest
}: SignedProps) {
	const [negative, setNegative] = useState(value < 0);
	// Follow the sign of the value, except at zero, which has none of its own.
	if (value !== 0 && value < 0 !== negative) setNegative(value < 0);

	const choose = (neg: boolean) => {
		setNegative(neg);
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
						onPress={() => choose(neg)}
					>
						{neg ? signs.neg : signs.pos}
					</HapticButton>
				))}
			</fieldset>
			<NumberInput
				{...rest}
				value={Math.abs(value)}
				min={-max}
				max={max}
				onCommit={(v) => onCommit(withSign(v, negative))}
			/>
		</>
	);
}
