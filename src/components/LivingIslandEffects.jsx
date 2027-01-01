import { Component, Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const LivingIslandWebGL = lazy(() => import('./LivingIslandWebGL'));
const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribe(onChange) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class EffectBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Keeps WebGL optional: the original image or video always remains underneath. */
export default function LivingIslandEffects({ imageSrc }) {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => true);
  const ref = useRef(null);
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (reduced || load) return;
    const el = ref.current;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (supportsWebGL()) setLoad(true);
    };
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        start();
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, load]);

  if (reduced) return null;
  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none overflow-hidden" style={{ pointerEvents: 'none' }}>
      {load && (
        <EffectBoundary>
          <Suspense fallback={null}>
            <LivingIslandWebGL imageSrc={imageSrc} />
          </Suspense>
        </EffectBoundary>
      )}
    </div>
  );
}
