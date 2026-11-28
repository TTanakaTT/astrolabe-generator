import { useMemo } from 'react';
import { getChartText } from '../i18n/chart';
import { buildScene, type Scene } from '../drawing/scene';
import type { AstrolabeState, ResolvedChartLang, SunPosition } from '../state/types';

/**
 * Build the scene for the current settings. Sidereal time and the rule angle
 * only change rotations, so they are left out of the cache key; this keeps
 * dragging cheap.
 */
export function useScene(state: AstrolabeState, chartLang: ResolvedChartLang, sun: SunPosition | null): Scene {
  const { lst: _lst, ruleAngle: _ruleAngle, ...rest } = state;
  const key = JSON.stringify(rest);
  const sunKey = sun ? `${sun.ra},${sun.dec}` : '';
  return useMemo(
    () => buildScene(state, getChartText(chartLang), sun),
    // Keyed on the serialized settings rather than object identity.
    [key, sunKey, chartLang],
  );
}
