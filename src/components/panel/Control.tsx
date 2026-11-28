import { useTranslation } from 'react-i18next';
import { clamp } from '../../astro/math';
import type { AstrolabeState, StateKey, SunPosition } from '../../state/types';
import { NumberInput } from './NumberInput';
import type { Field } from './schema';

interface Props {
  field: Field;
  state: AstrolabeState;
  sun: SunPosition | null;
  onChange: (key: StateKey, value: AstrolabeState[StateKey]) => void;
}

/** A single labelled control generated from the panel schema. */
export function Control({ field, state, sun, onChange }: Props) {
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
  const hint = field.hint ? <span className="hint">{t(`controls.${key}.hint`)}</span> : null;
  const set = (v: AstrolabeState[StateKey]) => onChange(key, v);

  switch (field.type) {
    case 'range': {
      const num = value as number;
      return (
        <div className="row range">
          <label htmlFor={`${id}-n`}>{label}</label>
          <span className="num">
            <NumberInput
              id={`${id}-n`}
              value={num}
              min={field.min}
              max={field.max}
              step={field.step}
              disabled={disabled}
              live
              onCommit={set}
            />
            <span className="unit">{field.unit ? t(`units.${field.unit}`) : ''}</span>
          </span>
          <input
            type="range"
            id={id}
            min={field.min}
            max={field.max}
            step={field.step}
            value={num}
            disabled={disabled}
            aria-label={labelText}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v)) set(clamp(v, field.min, field.max));
            }}
          />
          {hint}
        </div>
      );
    }
    case 'number':
      return (
        <div className="row">
          <label htmlFor={id}>{label}</label>
          <span className="num">
            <NumberInput
              id={id}
              value={value as number}
              min={field.min}
              max={field.max}
              step={field.step}
              disabled={disabled}
              onCommit={set}
            />
            <span className="unit">{field.unit ? t(`units.${field.unit}`) : ''}</span>
          </span>
          {hint}
        </div>
      );
    case 'select': {
      const optionLabel = (v: string | number) =>
        field.optionKey
          ? t(field.optionKey(v))
          : t(`controls.${key}.options.${v}`, { defaultValue: field.degreeOptions ? `${v}°` : String(v) });
      return (
        <div className="row">
          <label htmlFor={id}>{label}</label>
          <select
            id={id}
            value={String(value)}
            disabled={disabled}
            onChange={(e) => set(field.numeric ? parseFloat(e.target.value) : e.target.value)}
          >
            {field.options.map((v) => (
              <option key={v} value={String(v)}>
                {optionLabel(v)}
              </option>
            ))}
          </select>
          {hint}
        </div>
      );
    }
    case 'check':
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
          {field.hint && <span className="hint check-hint">{t(`controls.${key}.hint`)}</span>}
        </>
      );
    case 'datetime':
      return (
        <div className="row">
          <label htmlFor={id}>{label}</label>
          <input
            type="datetime-local"
            id={id}
            step={60}
            value={value as string}
            disabled={disabled}
            onChange={(e) => set(e.target.value)}
          />
          {hint}
        </div>
      );
  }
}
