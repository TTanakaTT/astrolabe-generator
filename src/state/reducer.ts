import { norm360 } from '../astro/math';
import { freshState, nowLocal } from './defaults';
import { hemisphereSign, withDerived } from './derive';
import { PRESETS } from './presets';
import type { AstrolabeState, StateKey } from './types';

export type Action =
  | { type: 'set'; key: StateKey; value: AstrolabeState[StateKey] }
  | { type: 'rotateRete'; delta: number }
  | { type: 'rotateRule'; delta: number }
  | { type: 'now' }
  | { type: 'reset' };

/** Apply a single field change together with its side effects. */
function setField(st: AstrolabeState, key: StateKey, value: AstrolabeState[StateKey]): AstrolabeState {
  const next = { ...st, [key]: value } as AstrolabeState;
  if (key === 'preset' && value) {
    const p = PRESETS.find((q) => q.id === value);
    if (p) {
      next.lat = p.lat;
      next.lon = p.lon;
    }
  }
  if (key === 'lat' || key === 'lon') next.preset = '';
  if (key === 'lst') next.linkTime = false;
  if (key === 'ruleAngle') next.ruleSun = false;
  return next;
}

function apply(st: AstrolabeState, action: Action): AstrolabeState {
  switch (action.type) {
    case 'set':
      return setField(st, action.key, action.value);
    case 'rotateRete':
      return { ...st, lst: norm360(st.lst * 15 + hemisphereSign(st) * action.delta) / 15, linkTime: false };
    case 'rotateRule':
      return { ...st, ruleAngle: norm360(st.ruleAngle + action.delta), ruleSun: false };
    case 'now':
      return { ...st, dt: nowLocal(), linkTime: true };
    case 'reset':
      return freshState();
  }
}

export const reducer = (st: AstrolabeState, action: Action) => withDerived(apply(st, action));
