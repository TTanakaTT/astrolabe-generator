import { useMemo } from 'react';
import { buildScene, type Scene } from '../drawing/scene';
import { getChartText } from '../i18n/chart';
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the serialized settings, not object identity.
  return useMemo(() => buildScene(state, getChartText(chartLang), sun), [key, sunKey, chartLang]);
}
