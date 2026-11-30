import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { clamp } from "../../astro/math";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { markSwitch } from "../haptics";
import {
	type DateTimePart,
	joinLocal,
	PART_RANGE,
	splitLocal,
} from "./datetimeParts";
import { NumberInput, SignedNumberInput } from "./NumberInput";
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
						{field.signs ? (
							<SignedNumberInput
								id={id}
								value={value as number}
								max={field.max}
								step={field.step}
								signs={{
									pos: t(`controls.${key}.signs.pos`),
									neg: t(`controls.${key}.signs.neg`),
									label: t(`controls.${key}.signs.label`),
								}}
								disabled={disabled}
								onCommit={set}
							/>
						) : (
							<NumberInput
								id={id}
								value={value as number}
								min={field.min}
								max={field.max}
								step={field.step}
								disabled={disabled}
								onCommit={set}
							/>
						)}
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
		case "check":
			return (
				<>
					<label className="row check">
						<input
							type="checkbox"
							ref={markSwitch}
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
		case "datetime": {
			// The date and the time each on a row of barrel counters, one for
			// each part.
			const parts = splitLocal(value as string);
			const part = (k: DateTimePart) => (
				<NumberInput
					id={`${id}-${k}`}
					value={parts[k]}
					min={PART_RANGE[k][0]}
					max={PART_RANGE[k][1]}
					step={1}
					places={k === "year" ? 4 : 2}
					label={t(`controls.${key}.parts.${k}`)}
					disabled={disabled}
					onCommit={(v) => set(joinLocal({ ...parts, [k]: v }))}
				/>
			);
			return (
				<>
					<div className="row datetime">
						<span className="lab" id={`${id}-date`}>
							{label}
						</span>
						<fieldset className="barrels" aria-labelledby={`${id}-date`}>
							{part("year")}
							<span className="barrel-sep">-</span>
							{part("month")}
							<span className="barrel-sep">-</span>
							{part("day")}
						</fieldset>
					</div>
					<div className="row datetime">
						<span className="lab" id={`${id}-time`}>
							{t(`controls.${key}.time`)}
						</span>
						<fieldset className="barrels" aria-labelledby={`${id}-time`}>
							{part("hour")}
							<span className="barrel-sep">:</span>
							{part("minute")}
						</fieldset>
						<button
							type="button"
							className="push btn"
							disabled={disabled || state.followNow}
							onClick={onNow}
						>
							{t("actions.now")}
						</button>
					</div>
					{hint}
				</>
			);
		}
	}
}
