import { lazy, Suspense, useSyncExternalStore } from 'react';
import { useLowPower } from './useLowPower';
import { detectWebGL } from './IsoScene';
import type { IsoSceneKey } from './IsoScene';

// three + fiber + drei live in this lazy chunk, so the main bundle stays small.
const IsoScene = lazy(() => import('./IsoScene'));

const noopSubscribe = () => () => {};

/**
 * Drop-in 3D layer for an existing hero image.
 * Renders nothing (so the image behind stays visible) when WebGL is missing,
 * reduced motion is requested, or the device is low power.
 */
export default function IsoHeroLayer({ scene, zoom = 48 }: { scene: IsoSceneKey; zoom?: number }) {
  const low = useLowPower();
  const webgl = useSyncExternalStore<boolean | null>(noopSubscribe, detectWebGL, () => null);
  if (webgl !== true || !low.ready || low.reducedMotion || low.lowPower) return null;
  return (
    <div className="absolute inset-0" data-iso-scene={scene} aria-hidden="true">
      <Suspense fallback={null}>
        <IsoScene
          scene={scene}
          zoom={zoom}
          transparentFallback
          fallbackOnLowPower
          fallbackOnReducedMotion
        />
      </Suspense>
    </div>
  );
}
