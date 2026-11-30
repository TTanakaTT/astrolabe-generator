import {
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { clamp } from "../../astro/math";
import { HapticButton } from "../haptics";
import { decimalsOf, drumText, fitsDrums, placesFor } from "./barrel";

interface Props {
	id: string;
	value: number;
	min: number;
	max: number;
	step: number;
	disabled?: boolean;
	/** Drums before the point; by default as many as `min` and `max` need. */
	places?: number;
	/** Names the field where no label element does. */
	label?: string;
	onCommit: (value: number) => void;
}

const format = (v: number) => String(+v.toFixed(2));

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

/** A drum's figures from top to bottom, 9 and 0 repeated to show over its ends. */
const STRIP = ["9-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0+"];

/** One drum, turned to show `digit` in the window, the next ones just in view. */
function Drum({ digit }: { digit: number }) {
	return (
		<span className="drum">
			<span className="drum-strip" style={{ "--d": digit } as CSSProperties}>
				{STRIP.map((f) => (
					<span key={f}>{f[0]}</span>
				))}
			</span>
		</span>
	);
}

/** The window of a barrel counter, its drums turned to show `text`. */
function Drums(props: { text: string; places: number; decimals: number }) {
	const chars = drumText(props.text, props.places, props.decimals);
	const drums: ReactNode[] = [];
	let place = props.places;
	for (const c of chars) {
		if (c === ".") {
			drums.push(<span key="point" className="drum-point" />);
			continue;
		}
		place -= 1;
		drums.push(<Drum key={place} digit={Number(c)} />);
	}
	return (
		<span className="barrel" aria-hidden="true">
			{drums}
		</span>
	);
}

/**
 * Numeric input shown as a barrel counter: a drum for each digit, with
 * leading zeros, turning to each new value. An unseen text field lies over
 * the drums and keeps the typed text while focused, all of it chosen on
 * entry so that what is typed takes its place. Only digits (and a decimal
 * point where the value has one) can be typed, no more than there are drums
 * for, and phones show a number pad. The arrow keys step the value up and
 * down.
 */
export function NumberInput({
	id,
	value,
	min,
	max,
	step,
	disabled,
	places,
	label,
	onCommit,
}: Props) {
	const ref = useRef<HTMLInputElement>(null);
	const [draft, setDraft] = useState<string | null>(null);
	// Set while a click is focusing the field, so it keeps the whole text
	// chosen rather than placing a caret.
	const choosing = useRef(false);
	const drums = places ?? placesFor(min, max);
	const decimals = decimalsOf(step);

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
		// Step from what has been typed, if it is a number, not only from the
		// value last committed.
		const typed = parseFloat(e.currentTarget.value);
		const from = Number.isFinite(typed) ? typed : value;
		const v = clamp(Math.round((from + dir * step) / step) * step, min, max);
		setDraft(format(v));
		onCommit(v);
	};

	const text = draft ?? format(value);
	return (
		<span className="barrel-field">
			<Drums text={text} places={drums} decimals={decimals} />
			<input
				ref={ref}
				type="text"
				className="barrel-input"
				inputMode={step >= 1 ? "numeric" : "decimal"}
				autoComplete="off"
				role="spinbutton"
				aria-label={label}
				aria-valuemin={min}
				aria-valuemax={max}
				aria-valuenow={value}
				id={id}
				disabled={disabled}
				value={text}
				onFocus={(e) => {
					setDraft(e.target.value);
					e.target.select();
					choosing.current = true;
				}}
				onMouseUp={(e) => {
					if (choosing.current) e.preventDefault();
					choosing.current = false;
				}}
				onChange={(e) => {
					const typed = numberText(e.target.value, step, min);
					if (fitsDrums(typed, drums, decimals)) setDraft(typed);
				}}
				onKeyDown={onKeyDown}
				onBlur={() => setDraft(null)}
			/>
		</span>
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
	disabled,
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
				min={-max}
				max={max}
				disabled={disabled}
				onCommit={(v) => onCommit(withSign(v, negative))}
			/>
		</>
	);
}
