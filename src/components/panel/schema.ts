import { PRESETS } from '../../state/presets';
import type { AstrolabeState, StateKey, SunPosition } from '../../state/types';

/**
 * Declarative description of the control panel.
 *
 * The panel has three tabs. "Move" holds what you turn and set on the
 * instrument, part by part in the order they are stacked (plate, rete, rule,
 * then the alidade on the back). "Scales" chooses the lines and scales drawn on
 * each part. "Output" covers text and export.
 *
 * Labels come from the locale files: `controls.<key>.label`, `controls.<key>.hint`,
 * `controls.<key>.note` and `controls.<key>.options.<value>`; tab texts from
 * `tabs.<tab>.label` and `tabs.<tab>.intro`; section texts from
 * `sections.<tab>.<id>.title` and `sections.<tab>.<id>.sub`.
 */

export type UnitKey = 'deg' | 'hours' | 'mag' | 'times' | 'mm' | 'year';
type DisabledFn = (st: AstrolabeState, sun: SunPosition | null) => boolean;

interface FieldBase {
  key: StateKey;
  hint?: boolean;
  /** A few words after the label saying what the line or scale shows. */
  note?: boolean;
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
  /** Show a one-line subtitle (`sections.<tab>.<id>.sub`) under the title. */
  sub?: boolean;
  items: readonly PanelItem[];
}

export type TabId = 'move' | 'scales' | 'output';

export interface PanelTab {
  id: TabId;
  /** Show a one-line introduction (`tabs.<id>.intro`) at the top. */
  intro?: boolean;
  /** Compact layout for long lists of scales. */
  compact?: boolean;
  sections: readonly PanelSection[];
}

export const PANEL: readonly PanelTab[] = [
  {
    id: 'move',
    intro: true,
    sections: [
      {
        id: 'plate',
        sub: true,
        items: [
          {
            type: 'select',
            key: 'preset',
            options: ['', ...PRESETS.map((p) => p.id)],
            optionKey: (v) => `presets.${v || 'none'}`,
          },
          { type: 'range', key: 'lat', min: -89.5, max: 89.5, step: 0.01, unit: 'deg', hint: true },
        ],
      },
      {
        id: 'rete',
        sub: true,
        items: [
          { type: 'check', key: 'rete' },
          { type: 'check', key: 'linkTime' },
          { type: 'datetime', key: 'dt', hint: true },
          { type: 'actions', actions: [{ id: 'now' }] },
          {
            type: 'range',
            key: 'lon',
            min: -180,
            max: 180,
            step: 0.01,
            unit: 'deg',
            hint: true,
            disabled: (s) => !s.linkTime,
          },
          {
            type: 'range',
            key: 'lst',
            min: 0,
            max: 24,
            step: 0.01,
            unit: 'hours',
            hint: true,
            disabled: (s) => s.linkTime,
          },
          { type: 'check', key: 'showSun', note: true },
        ],
      },
      {
        id: 'rule',
        sub: true,
        items: [
          { type: 'check', key: 'rule' },
          { type: 'check', key: 'ruleSun' },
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
        id: 'alidade',
        sub: true,
        items: [
          { type: 'check', key: 'alidade' },
          { type: 'range', key: 'alidadeAngle', min: -90, max: 90, step: 0.1, unit: 'deg' },
        ],
      },
    ],
  },
  {
    id: 'scales',
    intro: true,
    compact: true,
    sections: [
      {
        id: 'plate',
        sub: true,
        items: [
          {
            type: 'select',
            key: 'almStep',
            numeric: true,
            degreeOptions: true,
            options: [1, 2, 3, 5, 6, 10, 15],
            note: true,
          },
          {
            type: 'select',
            key: 'aziStep',
            numeric: true,
            degreeOptions: true,
            options: [0, 5, 10, 15, 30, 45],
            note: true,
          },
          { type: 'select', key: 'twilight', options: ['none', '6', '12', '18', 'all'], note: true },
          { type: 'check', key: 'unequal', note: true },
          { type: 'check', key: 'tropics', note: true },
          { type: 'check', key: 'plateLabels' },
          { type: 'check', key: 'limitAuto' },
          {
            type: 'range',
            key: 'limitDec',
            min: -70,
            max: -5,
            step: 0.5,
            unit: 'deg',
            note: true,
            disabled: (s) => s.limitAuto,
          },
        ],
      },
      {
        id: 'rete',
        sub: true,
        items: [
          { type: 'range', key: 'magLimit', min: 0, max: 4, step: 0.1, unit: 'mag' },
          { type: 'check', key: 'starNames' },
          { type: 'check', key: 'starUpright', note: true, disabled: (s) => !s.starNames },
          { type: 'select', key: 'eclTick', numeric: true, options: [1, 2, 5], note: true },
          { type: 'select', key: 'reteStyle', options: ['cut', 'line'] },
          { type: 'check', key: 'bars' },
        ],
      },
      {
        id: 'limb',
        sub: true,
        items: [
          { type: 'select', key: 'hourStyle', options: ['roman', '0-23', '24', 'none'], note: true },
          { type: 'select', key: 'hourDiv', numeric: true, options: [1, 2, 4, 6, 12] },
          { type: 'select', key: 'degStyle', options: ['360', 'quad', 'none'], note: true },
          { type: 'check', key: 'throne', note: true },
        ],
      },
      {
        id: 'back',
        sub: true,
        items: [
          { type: 'check', key: 'altScale', note: true },
          { type: 'check', key: 'calendar', note: true },
          { type: 'check', key: 'zodiacRing' },
          { type: 'check', key: 'hourArcs', note: true },
          { type: 'check', key: 'shadow', note: true },
          { type: 'check', key: 'sineQ', note: true },
        ],
      },
      {
        id: 'constants',
        items: [
          { type: 'number', key: 'epoch', min: -3000, max: 5000, step: 1, unit: 'year', note: true },
          { type: 'check', key: 'precess' },
          { type: 'check', key: 'autoEps' },
          { type: 'range', key: 'eps', min: 21, max: 25, step: 0.01, unit: 'deg', disabled: (s) => s.autoEps },
        ],
      },
    ],
  },
  {
    id: 'output',
    sections: [
      {
        id: 'text',
        items: [
          { type: 'select', key: 'chartLang', options: ['auto', 'en', 'ja', 'la'] },
          { type: 'select', key: 'zodiacStyle', options: ['name', 'symbol'] },
          { type: 'select', key: 'font', options: ['serif', 'sans'] },
          { type: 'range', key: 'lw', min: 0.4, max: 2.5, step: 0.05, unit: 'times' },
          { type: 'select', key: 'drag', options: ['rete', 'rule', 'none'] },
        ],
      },
      {
        id: 'export',
        items: [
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
    ],
  },
];
