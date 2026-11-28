import { describe, expect, it } from 'vitest';
import { DEFAULT_STATE } from './defaults';
import { reducer } from './reducer';

// Pass through the reducer once so that derived values (sidereal time, rule angle) are filled in.
const base = reducer({ ...DEFAULT_STATE, dt: '2026-03-20T12:00' }, { type: 'set', key: 'view', value: 'front' });
const hoursApart = (a: number, b: number) => (((a - b) % 24) + 24) % 24;

describe('reducer', () => {
  it('fills in latitude and longitude from a preset city', () => {
    const st = reducer({ ...base, preset: '' }, { type: 'set', key: 'preset', value: 'london' });
    expect(st.lat).toBeCloseTo(51.5, 0);
    expect(st.lon).toBeCloseTo(-0.1, 0);
  });

  it('clears the preset when the latitude is edited', () => {
    expect(reducer(base, { type: 'set', key: 'lat', value: 40 }).preset).toBe('');
  });

  it('derives sidereal time from the date while linked', () => {
    const a = reducer(base, { type: 'set', key: 'lon', value: 0 });
    const b = reducer(base, { type: 'set', key: 'lon', value: 15 });
    expect(hoursApart(b.lst, a.lst)).toBeCloseTo(1, 6);
  });

  it('unlinks sidereal time when the rete is turned by hand', () => {
    const st = reducer(base, { type: 'rotateRete', delta: 30 });
    expect(st.linkTime).toBe(false);
    expect(hoursApart(st.lst, base.lst)).toBeCloseTo(2, 6);
  });

  it('stops following the Sun when the rule is turned by hand', () => {
    const st = reducer(base, { type: 'set', key: 'ruleAngle', value: 45 });
    expect(st.ruleSun).toBe(false);
    expect(st.ruleAngle).toBe(45);
  });
});
