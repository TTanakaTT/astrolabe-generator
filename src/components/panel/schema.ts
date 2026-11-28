import { PRESETS } from '../../state/presets';
import type { AstrolabeState, StateKey, SunPosition } from '../../state/types';

/**
 * Declarative description of the control panel.
 * Labels come from the locale files: `controls.<key>.label`, `controls.<key>.hint`
 * and `controls.<key>.options.<value>`; section titles from `sections.<id>`.
 */

export type UnitKey = 'deg' | 'hours' | 'mag' | 'times' | 'mm' | 'year';
type DisabledFn = (st: AstrolabeState, sun: SunPosition | null) => boolean;

interface FieldBase {
  key: StateKey;
  hint?: boolean;
  disabled?: DisabledFn;
}

export interface RangeField extends FieldBase {
  type: 'range';
  min: number;
  max: number;
  step: number;
  unit?: UnitKey;
}

export interface NumberField extends FieldBase {
  type: 'number';
  min: number;
  max: number;
  step: number;
  unit?: UnitKey;
}

export interface SelectField extends FieldBase {
  type: 'select';
  options: readonly (string | number)[];
  /** Values are numbers rather than strings. */
  numeric?: boolean;
  /** Options without a translation are shown as the value followed by a degree sign. */
  degreeOptions?: boolean;
  /** Translation key for an option label, overriding `controls.<key>.options.<value>`. */
  optionKey?: (value: string | number) => string;
}

export interface CheckField extends FieldBase {
  type: 'check';
}

export interface DateTimeField extends FieldBase {
  type: 'datetime';
}

export type ActionId = 'now' | 'svg' | 'png' | 'print' | 'link' | 'reset';

export interface ActionsItem {
  type: 'actions';
  actions: readonly { id: ActionId; primary?: boolean; busyKey?: string }[];
}

export interface NoteItem {
  type: 'note';
  textKey: string;
}

export type Field = RangeField | NumberField | SelectField | CheckField | DateTimeField;
export type PanelItem = Field | ActionsItem | NoteItem;

export interface PanelSection {
  id: string;
  open?: boolean;
  items: readonly PanelItem[];
}

export const PANEL: readonly PanelSection[] = [
  {
    id: 'location',
    open: true,
    items: [
      {
        type: 'select',
        key: 'preset',
        options: ['', ...PRESETS.map((p) => p.id)],
        optionKey: (v) => `presets.${v || 'none'}`,
      },
      { type: 'range', key: 'lat', min: -89.5, max: 89.5, step: 0.01, unit: 'deg', hint: true },
      { type: 'range', key: 'lon', min: -180, max: 180, step: 0.01, unit: 'deg', hint: true },
    ],
  },
  {
    id: 'time',
    open: true,
    items: [
      { type: 'datetime', key: 'dt', hint: true },
      { type: 'actions', actions: [{ id: 'now' }] },
      { type: 'check', key: 'linkTime' },
      { type: 'range', key: 'lst', min: 0, max: 24, step: 0.01, unit: 'hours', disabled: (s) => s.linkTime },
      { type: 'check', key: 'showSun' },
      { type: 'check', key: 'ruleSun' },
    ],
  },
  {
    id: 'plate',
    open: true,
    items: [
      { type: 'select', key: 'almStep', numeric: true, degreeOptions: true, options: [1, 2, 3, 5, 6, 10, 15] },
      { type: 'select', key: 'aziStep', numeric: true, degreeOptions: true, options: [0, 5, 10, 15, 30, 45] },
      { type: 'select', key: 'twilight', options: ['none', '6', '12', '18', 'all'] },
      { type: 'check', key: 'unequal' },
      { type: 'check', key: 'tropics' },
      { type: 'check', key: 'plateLabels' },
    ],
  },
  {
    id: 'rete',
    items: [
      { type: 'check', key: 'rete' },
      { type: 'select', key: 'reteStyle', options: ['cut', 'line'] },
      { type: 'range', key: 'magLimit', min: 0, max: 4, step: 0.1, unit: 'mag' },
      { type: 'check', key: 'starNames' },
      { type: 'check', key: 'starUpright', hint: true, disabled: (s) => !s.starNames },
      { type: 'select', key: 'zodiacStyle', options: ['name', 'symbol'] },
      { type: 'select', key: 'eclTick', numeric: true, options: [1, 2, 5] },
      { type: 'check', key: 'bars' },
    ],
  },
  {
    id: 'rule',
    items: [
      { type: 'check', key: 'rule' },
      {
        type: 'range',
        key: 'ruleAngle',
        min: 0,
        max: 360,
        step: 0.1,
        unit: 'deg',
        disabled: (s, sun) => s.ruleSun && sun !== null,
      },
    ],
  },
  {
    id: 'limb',
    items: [
      { type: 'select', key: 'hourStyle', options: ['roman', '0-23', '24', 'none'] },
      { type: 'select', key: 'hourDiv', numeric: true, options: [1, 2, 4, 6, 12] },
      { type: 'select', key: 'degStyle', options: ['360', 'quad', 'none'] },
      { type: 'check', key: 'throne' },
    ],
  },
  {
    id: 'back',
    items: [
      { type: 'check', key: 'altScale' },
      { type: 'check', key: 'zodiacRing' },
      { type: 'check', key: 'calendar' },
      { type: 'check', key: 'sineQ' },
      { type: 'check', key: 'hourArcs' },
      { type: 'check', key: 'shadow' },
      { type: 'check', key: 'alidade' },
      { type: 'range', key: 'alidadeAngle', min: -90, max: 90, step: 0.1, unit: 'deg' },
    ],
  },
  {
    id: 'constants',
    items: [
      { type: 'number', key: 'epoch', min: -3000, max: 5000, step: 1, unit: 'year' },
      { type: 'check', key: 'precess' },
      { type: 'check', key: 'autoEps' },
      { type: 'range', key: 'eps', min: 21, max: 25, step: 0.01, unit: 'deg', disabled: (s) => s.autoEps },
      { type: 'check', key: 'limitAuto' },
      { type: 'range', key: 'limitDec', min: -70, max: -5, step: 0.5, unit: 'deg', hint: true, disabled: (s) => s.limitAuto },
    ],
  },
  {
    id: 'output',
    open: true,
    items: [
      { type: 'select', key: 'chartLang', options: ['auto', 'en', 'ja', 'la'] },
      { type: 'select', key: 'font', options: ['serif', 'sans'] },
      { type: 'range', key: 'lw', min: 0.4, max: 2.5, step: 0.05, unit: 'times' },
      { type: 'select', key: 'drag', options: ['rete', 'rule', 'none'] },
      { type: 'number', key: 'diameter', min: 20, max: 2000, step: 1, unit: 'mm', hint: true },
      {
        type: 'actions',
        actions: [
          { id: 'svg', primary: true },
          { id: 'png', busyKey: 'messages.pngWorking' },
          { id: 'print' },
          { id: 'link' },
          { id: 'reset' },
        ],
      },
      { type: 'note', textKey: 'messages.printNote' },
    ],
  },
];
