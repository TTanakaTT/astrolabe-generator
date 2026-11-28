import { useEffect, useReducer } from 'react';
import { withDerived } from './derive';
import { stateFromHash, writeHash } from './hash';
import { reducer } from './reducer';

const HASH_DELAY_MS = 350;

/** Astrolabe settings, initialised from and mirrored to the URL fragment. */
export function useAstrolabeState() {
  const [state, dispatch] = useReducer(reducer, undefined, () => withDerived(stateFromHash(location.hash)));

  useEffect(() => {
    const timer = setTimeout(() => writeHash(state), HASH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state]);

  return [state, dispatch] as const;
}
