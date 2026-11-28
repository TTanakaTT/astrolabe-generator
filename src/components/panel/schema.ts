import { PRESETS } from '../../state/presets';
import type { AstrolabeState, StateKey, SunPosition, View } from '../../state/types';

/**
 * Declarative description of the control panel.
 *
 * The panel is split into groups. The observing group follows how the instrument
 * is actually used, one section per step, each with a short narrative that says
 * why its settings matter. The parts group collects the remaining scales by the
 * part of the instrument they sit on, with as little explanation as possible.
 *
 * Labels come from the locale files: `controls.<key>.label`, `controls.<key>.hint`
 * and `controls.<key>.options.<value>`; group headings from `groups.<id>.title`
 * and `groups.<id>.lead`; section texts from `sections.<id>.title`,
 * `sections.<id>.parts` and `sections.<id>.story`.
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
  /** Step number in the observing sequence. */
  step?: number;
  /** The section has a narrative (`sections.<id>.story`) and a list of the parts it uses (`sections.<id>.parts`). */
  story?: boolean;
  /** Face of the instrument the step is carried out on; a button switches the drawing to it. */
  view?: View;
  items: readonly PanelItem[];
}

export interface PanelGroup {
  id: string;
  /** `story`: observing steps with narratives. `parts`: compact scales grouped by part. `plain`: no heading. */
  kind: 'story' | 'parts' | 'plain';
  sections: readonly PanelSection[];
}

export const PANEL: readonly PanelGroup[] = [
  {
    id: 'observe',
    kind: 'story',
    sections: [
      {
        id: 'scene',
        open: true,
        story: true,
        items: [
          {
            type: 'select',
            key: 'preset',
            options: ['', ...PRESETS.map((p) => p.id)],
            optionKey: (v) => `presets.${v || 'none'}`,
          },
          { type: 'range', key: 'lat', min: -89.5, max: 89.5, step: 0.01, unit: 'deg', hint: true },
          { type: 'range', key: 'lon', min: -180, max: 180, step: 0.01, unit: 'deg', hint: true },
          { type: 'datetime', key: 'dt', hint: true },
          { type: 'actions', actions: [{ id: 'now' }] },
        ],
      },
      {
        id: 'altitude',
        step: 1,
        open: true,
        story: true,
        view: 'back',
        items: [
          { type: 'check', key: 'throne' },
          { type: 'check', key: 'alidade' },
          { type: 'range', key: 'alidadeAngle', min: -90, max: 90, step: 0.1, unit: 'deg' },
          { type: 'check', key: 'altScale' },
        ],
      },
      {
        id: 'sun',
        step: 2,
        story: true,
        view: 'back',
        items: [
          { type: 'check', key: 'calendar' },
          { type: 'check', key: 'zodiacRing' },
          { type: 'select', key: 'eclTick', numeric: true, options: [1, 2, 5] },
          { type: 'check', key: 'showSun' },
        ],
      },
      {
        id: 'time',
        step: 3,
        story: true,
        view: 'front',
        items: [
          { type: 'select', key: 'almStep', numeric: true, degreeOptions: true, options: [1, 2, 3, 5, 6, 10, 15] },
          { type: 'check', key: 'linkTime' },
          { type: 'range', key: 'lst', min: 0, max: 24, step: 0.01, unit: 'hours', hint: true, disabled: (s) => s.linkTime },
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
          { type: 'select', key: 'hourStyle', options: ['roman', '0-23', '24', 'none'] },
          { type: 'select', key: 'hourDiv', numeric: true, options: [1, 2, 4, 6, 12] },
        ],
      },
      {
        id: 'stars',
        step: 4,
        story: true,
        view: 'front',
        items: [
          { type: 'range', key: 'magLimit', min: 0, max: 4, step: 0.1, unit: 'mag' },
          { type: 'check', key: 'starNames' },
          { type: 'check', key: 'limitAuto' },
          { type: 'range', key: 'limitDec', min: -70, max: -5, step: 0.5, unit: 'deg', hint: true, disabled: (s) => s.limitAuto },
        ],
      },
      {
        id: 'horizon',
        step: 5,
        story: true,
        view: 'front',
        items: [
          { type: 'select', key: 'aziStep', numeric: true, degreeOptions: true, options: [0, 5, 10, 15, 30, 45] },
          { type: 'select', key: 'twilight', options: ['none', '6', '12', '18', 'all'] },
        ],
      },
      {
        id: 'unequal',
        step: 6,
        story: true,
        view: 'front',
        items: [
          { type: 'check', key: 'unequal' },
          { type: 'check', key: 'hourArcs' },
        ],
      },
      {
        id: 'survey',
        step: 7,
        story: true,
        view: 'back',
        items: [
          { type: 'check', key: 'shadow' },
          { type: 'check', key: 'sineQ' },
        ],
      },
    ],
  },
  {
    id: 'parts',
    kind: 'parts',
    sections: [
      {
        id: 'plate',
        items: [
          { type: 'check', key: 'tropics', hint: true },
          { type: 'check', key: 'plateLabels' },
          { type: 'select', key: 'degStyle', options: ['360', 'quad', 'none'], hint: true },
        ],
      },
      {
        id: 'rete',
        items: [
          { type: 'check', key: 'rete' },
          { type: 'select', key: 'reteStyle', options: ['cut', 'line'] },
          { type: 'check', key: 'starUpright', hint: true, disabled: (s) => !s.starNames },
          { type: 'check', key: 'bars' },
        ],
      },
      {
        id: 'constants',
        items: [
          { type: 'number', key: 'epoch', min: -3000, max: 5000, step: 1, unit: 'year', hint: true },
          { type: 'check', key: 'precess' },
          { type: 'check', key: 'autoEps' },
          { type: 'range', key: 'eps', min: 21, max: 25, step: 0.01, unit: 'deg', disabled: (s) => s.autoEps },
        ],
      },
    ],
  },
  {
    id: 'output',
    kind: 'plain',
    sections: [
      {
        id: 'output',
        open: true,
        items: [
          { type: 'select', key: 'chartLang', options: ['auto', 'en', 'ja', 'la'] },
          { type: 'select', key: 'zodiacStyle', options: ['name', 'symbol'] },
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
    ],
  },
];
