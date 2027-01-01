import { useSyncExternalStore } from 'react';

export type LowPowerFlags = {
  /** False until client-side detection has run (SSR-safe default). */
  ready: boolean;
  reducedMotion: boolean;
  lowPower: boolean;
  smallScreen: boolean;
  /** True when idle animation should be frozen. */
  reduceAnimation: boolean;
  /** True when shadows / extra effects should be skipped. */
  reduceEffects: boolean;
  /** Suggested upper dpr bound. */
  maxDpr: number;
};

type NavigatorWithMemory = Navigator & { deviceMemory?: number };

const SERVER: LowPowerFlags = {
  ready: false,
  reducedMotion: false,
  lowPower: false,
  smallScreen: false,
  reduceAnimation: false,
  reduceEffects: false,
  maxDpr: 1.75,
};

let cached: LowPowerFlags = SERVER;
let cachedKey = '';

function getSnapshot(): LowPowerFlags {
  const nav = navigator as NavigatorWithMemory;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = window.matchMedia('(max-width: 640px)').matches;
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  const lowPower = cores <= 4 || memory <= 4;
  const key = `${reducedMotion}|${smallScreen}|${lowPower}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cached = {
      ready: true,
      reducedMotion,
      lowPower,
      smallScreen,
      reduceAnimation: reducedMotion,
      reduceEffects: lowPower || reducedMotion || smallScreen,
      maxDpr: lowPower || smallScreen ? 1.25 : 1.75,
    };
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  const queries = [
    window.matchMedia('(prefers-reduced-motion: reduce)'),
    window.matchMedia('(max-width: 640px)'),
  ];
  queries.forEach((q) => q.addEventListener('change', onChange));
  return () => queries.forEach((q) => q.removeEventListener('change', onChange));
}

/** Detects reduced motion, weak hardware and small screens. Reacts to changes. */
export function useLowPower(): LowPowerFlags {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER);
}
