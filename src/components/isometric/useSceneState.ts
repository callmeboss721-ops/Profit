import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';

export type SceneState = 'idle' | 'hover' | 'pressed';

/** Target intensity for each state, used as the damping goal. */
export const STATE_LEVEL: Record<SceneState, number> = { idle: 0, hover: 0.6, pressed: 1 };

export type SceneInteraction = {
  state: SceneState;
  /** 0..1 damped intensity; call `step(delta)` once per frame and read the result. */
  step: (delta: number) => number;
  /** Spread onto the interactive <group>. */
  bind: {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
    onPointerOut: (e: ThreeEvent<PointerEvent>) => void;
    onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
    onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
    onPointerCancel: (e: ThreeEvent<PointerEvent>) => void;
  };
};

/**
 * Typed interaction state machine: idle -> hover -> pressed.
 * `step` returns a smoothly damped 0..1 value (THREE.MathUtils.damp).
 */
export function useSceneState(onPress?: () => void, lambda = 8): SceneInteraction {
  const [state, setState] = useState<SceneState>('idle');
  const stateRef = useRef<SceneState>('idle');
  const hovered = useRef(false);
  const level = useRef(0);
  const onPressRef = useRef(onPress);
  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  const set = useCallback((next: SceneState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const step = useCallback(
    (delta: number) => {
      level.current = THREE.MathUtils.damp(level.current, STATE_LEVEL[stateRef.current], lambda, delta);
      return level.current;
    },
    [lambda],
  );

  const bind = useMemo<SceneInteraction['bind']>(
    () => ({
      onPointerOver: (e) => {
        e.stopPropagation();
        hovered.current = true;
        if (stateRef.current !== 'pressed') set('hover');
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
      },
      onPointerOut: () => {
        hovered.current = false;
        if (stateRef.current !== 'pressed') set('idle');
        if (typeof document !== 'undefined') document.body.style.cursor = '';
      },
      onPointerDown: (e) => {
        e.stopPropagation();
        set('pressed');
      },
      onPointerUp: (e) => {
        e.stopPropagation();
        if (stateRef.current === 'pressed') onPressRef.current?.();
        set(hovered.current ? 'hover' : 'idle');
      },
      onPointerCancel: () => set(hovered.current ? 'hover' : 'idle'),
    }),
    [set],
  );

  return { state, step, bind };
}

