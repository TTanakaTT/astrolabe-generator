import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { clamp } from "../../astro/math";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { Drum } from "./Drum";
import { NumberInput } from "./NumberInput";
import { scaleTicks } from "./scale";
import type { Field } from "./schema";

interface Props {
	field: Field;
	state: AstrolabeState;
	sun: SunPosition | null;
	onChange: (key: StateKey, value: AstrolabeState[StateKey]) => void;
	/** Bring the date back to the present moment and follow it. */
	onNow: () => void;
}

/** A single labelled control generated from the panel schema. */
export function Control({ field, state, sun, onChange, onNow }: Props) {
	const { t } = useTranslation();
	const { key } = field;
	const id = `c-${key}`;
	const value = state[key];
	const disabled = field.disabled?.(state, sun) ?? false;
	const labelText = t(`controls.${key}.label`);
	const label = field.note ? (
		<>
			{labelText}
			<small className="note-inline">{t(`controls.${key}.note`)}</small>
		</>
	) : (
		labelText
	);
	const hint = field.hint ? (
		<span className="hint">{t(`controls.${key}.hint`)}</span>
	) : null;
	const set = (v: AstrolabeState[StateKey]) => onChange(key, v);

	switch (field.type) {
		case "slider": {
			const num = value as number;
			const unit =
				field.unit && field.unit !== "mag" ? t(`units.${field.unit}`) : "";
			const ticks = scaleTicks(field.min, field.max, field.major, field.minor);
			return (
				<div className="row slider" data-disabled={disabled}>
					<label htmlFor={id}>{label}</label>
					<input
						type="range"
						id={id}
						min={field.min}
						max={field.max}
						step={field.step}
						value={num}
						disabled={disabled}
						aria-valuetext={`${+num.toFixed(2)}${field.unit ? t(`units.${field.unit}`) : ""}`}
						onChange={(e) => {
							const v = parseFloat(e.target.value);
							if (Number.isFinite(v)) set(clamp(v, field.min, field.max));
						}}
					/>
					<div className="scale" aria-hidden="true">
						{ticks.map((tick) => (
							<span
								key={tick.value}
								className={tick.major ? "tick major" : "tick"}
								style={{ left: `${tick.at * 100}%` }}
							>
								{tick.major && (
									<span className="tick-label">{`${tick.value}${unit}`}</span>
								)}
							</span>
						))}
					</div>
					{hint}
				</div>
			);
		}
		case "number":
			return (
				<div className="row number">
					<label htmlFor={id}>{label}</label>
					<span className="num">
						{field.prefix && (
							<span className="unit">{t(`controls.${key}.prefix`)}</span>
						)}
						<NumberInput
							id={id}
							value={value as number}
							min={field.min}
							max={field.max}
							step={field.step}
							disabled={disabled}
							onCommit={set}
						/>
						<span className="unit">
							{field.unit ? t(`units.${field.unit}`) : ""}
						</span>
					</span>
					{hint}
				</div>
			);
		case "choice": {
			const optionLabel = (v: string | number) =>
				field.optionKey
					? t(field.optionKey(v))
					: t(`controls.${key}.options.${v}`, {
							defaultValue: field.degreeOptions ? `${v}°` : String(v),
						});
			const cols = { "--cols": field.columns ?? field.options.length };
			const caption = (v: string | number) =>
				field.captions
					? t(`controls.${key}.captions.${v}`, { defaultValue: "" })
					: "";
			return (
				<div className="row choice">
					<span className="lab" id={`${id}-label`}>
						{label}
					</span>
					<div
						className="bank chips"
						style={cols as CSSProperties}
						role="radiogroup"
						aria-labelledby={`${id}-label`}
					>
						{field.options.map((v) => (
							<label
								key={v}
								className="key chip"
								data-checked={v === value}
								data-disabled={disabled}
							>
								<input
									type="radio"
									name={id}
									value={String(v)}
									checked={v === value}
									disabled={disabled}
									aria-describedby={
										caption(v) ? `${id}-caption-${v}` : undefined
									}
									onChange={() => set(v)}
								/>
								{optionLabel(v)}
							</label>
						))}
					</div>
					{field.captions && (
						<div className="captions" style={cols as CSSProperties}>
							{field.options.map((v) => (
								<span key={v} id={`${id}-caption-${v}`}>
									{caption(v)}
								</span>
							))}
						</div>
					)}
					{hint}
				</div>
			);
		}
		case "drum": {
			const current = value as string;
			// A value that is none of the options (a latitude typed in) shows as "other".
			const options = field.options.map((v) => ({
				value: v,
				label: t(field.optionKey(v)),
			}));
			if (!field.options.includes(current))
				options.unshift({ value: current, label: t(field.otherKey) });
			return (
				<div className="row drum-row">
					<label htmlFor={id}>{label}</label>
					<Drum
						id={id}
						value={current}
						options={options}
						disabled={disabled}
						onChange={set}
					/>
					{hint}
				</div>
			);
		}
		case "check":
			return (
				<>
					<label className="row check">
						<input
							type="checkbox"
							id={id}
							checked={Boolean(value)}
							disabled={disabled}
							onChange={(e) => set(e.target.checked)}
						/>
						<span>{label}</span>
					</label>
					{field.hint && (
						<span className="hint check-hint">{t(`controls.${key}.hint`)}</span>
					)}
				</>
			);
		case "datetime":
			return (
				<div className="row datetime">
					<label htmlFor={id}>{label}</label>
					<input
						type="datetime-local"
						id={id}
						step={60}
						value={value as string}
						disabled={disabled}
						onChange={(e) => set(e.target.value)}
					/>
					<button
						type="button"
						className="push btn"
						disabled={disabled || state.followNow}
						onClick={onNow}
					>
						{t("actions.now")}
					</button>
					{hint}
				</div>
			);
	}
}
