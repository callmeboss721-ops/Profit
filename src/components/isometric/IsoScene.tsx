import { Component, Suspense, lazy, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import IsoCanvas from './IsoCanvas';
import IsoLights from './IsoLights';
import IsoSceneFallback from './IsoSceneFallback';
import { useLowPower } from './useLowPower';
import type { SceneProps } from './scenes/shared';

export type IsoSceneKey = 'city' | 'vault' | 'goals' | 'ai';

const SCENES: Record<IsoSceneKey, React.LazyExoticComponent<React.ComponentType<SceneProps>>> = {
  city: lazy(() => import('./scenes/CityOverview')),
  vault: lazy(() => import('./scenes/Vault')),
  goals: lazy(() => import('./scenes/GoalMountain')),
  ai: lazy(() => import('./scenes/AISphere')),
};

export const SCENE_LABELS: Record<IsoSceneKey, string> = {
  city: 'City Overview',
  vault: 'Vault',
  goals: 'Goal Mountain',
  ai: 'AI Sphere',
};

export type IsoSceneProps = {
  scene: IsoSceneKey;
  onPress?: () => void;
  zoom?: number;
  /** Dev only: allow orbiting the camera. */
  orbit?: boolean;
  /** Poster used by the static fallback. */
  poster?: string;
  /** Show the static fallback on low-power devices. Default true. */
  fallbackOnLowPower?: boolean;
  /** Show the static fallback when reduced motion is requested. Default false (scene renders frozen). */
  fallbackOnReducedMotion?: boolean;
  /** Let the layer behind (e.g. an existing poster image) show through when falling back. */
  transparentFallback?: boolean;
  className?: string;
  style?: CSSProperties;
};

let webglCache: boolean | null = null;

export function detectWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  webglCache = probeWebGL();
  return webglCache;
}

function probeWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

const noopSubscribe = () => () => {};

class SceneErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Picks a scene by key, wraps it in the isometric canvas, and falls back when needed. */
export default function IsoScene({
  scene,
  onPress,
  zoom = 48,
  orbit = false,
  poster,
  fallbackOnLowPower = true,
  fallbackOnReducedMotion = false,
  transparentFallback = false,
  className,
  style,
}: IsoSceneProps) {
  const low = useLowPower();
  // null on the server / before hydration, then the real WebGL capability.
  const webgl = useSyncExternalStore<boolean | null>(noopSubscribe, detectWebGL, () => null);

  const label = SCENE_LABELS[scene];
  const fallback = transparentFallback ? null : <IsoSceneFallback poster={poster} alt={label} />;
  const box: CSSProperties = { width: '100%', height: '100%', ...style };

  const useFallback =
    webgl === false ||
    (low.ready && fallbackOnLowPower && low.lowPower) ||
    (low.ready && fallbackOnReducedMotion && low.reducedMotion);

  if (webgl === null || !low.ready) {
    return (
      <div className={className} style={box}>
        {fallback}
      </div>
    );
  }
  if (useFallback) {
    return (
      <div className={className} style={box}>
        {fallback}
      </div>
    );
  }

  const Scene = SCENES[scene];
  return (
    <div className={className} style={box}>
      <SceneErrorBoundary fallback={fallback}>
        <IsoCanvas zoom={zoom} orbit={orbit} maxDpr={low.maxDpr}>
          <IsoLights shadows={!low.reduceEffects} />
          <Suspense fallback={null}>
            <Scene onPress={onPress} reduceMotion={low.reduceAnimation} />
          </Suspense>
        </IsoCanvas>
      </SceneErrorBoundary>
    </div>
  );
}
