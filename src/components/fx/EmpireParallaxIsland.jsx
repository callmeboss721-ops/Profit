import { useEffect, useMemo, useRef, useState } from 'react';
import { levelOf } from '../../lib/levels';
import './EmpireParallaxIsland.css';

const version = typeof __EMPIRE_V4_ASSET_VERSION__ === 'string' ? __EMPIRE_V4_ASSET_VERSION__ : '';
const BASE = '/assets/ui/empire-v4';

// CityHero's LevelBar has nine levels; levels 4 and above use the final island (same as v3).
export function empireV4Level(transactionCount) {
  return Math.min(4, levelOf('city', transactionCount).level);
}

export function empireV4Key(transactionCount, day) {
  return `lv${empireV4Level(transactionCount)}-${day ? 'day' : 'night'}`;
}

/*
 * Stack order and motion come from v4-motion/export/motion-spec-final.json.
 * depth: parallax depth. The spec asks island-base and buildings to share one depth
 * while pointer parallax is on, so everything standing on the island uses 0.5 and
 * stays registered (the zone labels use the same 0.5).
 */
export const V4_BUILDING_DEPTH = 0.5;
const STACK = [
  { name: 'bg-sky', depth: 0.02 },
  { name: 'far-clouds', depth: 0.15 },
  { name: 'island-base', depth: V4_BUILDING_DEPTH },
  { name: 'buildings', depth: V4_BUILDING_DEPTH },
  { name: 'water', depth: V4_BUILDING_DEPTH },
  { name: 'glow-fx', depth: V4_BUILDING_DEPTH, blend: 'screen' },
  { name: 'hover-pads', depth: V4_BUILDING_DEPTH, from: 3 },
  { name: 'shield-fx', depth: V4_BUILDING_DEPTH, blend: 'screen', from: 4 },
  { name: 'coin-sparkle', depth: 0.64, blend: 'screen' },
  { name: 'near-clouds', depth: 0.86 },
  { name: 'foreground-particles', depth: 1, blend: 'screen' },
];

export function v4LayersFor(level, day) {
  const key = `lv${level}-${day ? 'day' : 'night'}`;
  return STACK.filter((l) => !l.from || level >= l.from).map((l) => ({
    ...l,
    src: `${BASE}/layers/${key}/${l.name}.webp?v=${version}`,
  }));
}

export const v4Asset = (rel) => `${BASE}/${rel}?v=${version}`;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

function preload(layers) {
  return Promise.all(layers.map((l) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(l.src));
    img.src = l.src;
  })));
}

/**
 * Empire Base v4 layered parallax island. Layers stack for the current level and theme,
 * shift subtly with device tilt or pointer/touch drag, and run the spec's idle loops in CSS.
 * Reduced motion shows the static composite. Calls onInitialError if the artwork cannot load.
 */
export default function EmpireParallaxIsland({ level, day, alt, onInitialError }) {
  const reduced = usePrefersReducedMotion();
  const key = `lv${level}-${day ? 'day' : 'night'}`;
  const [stacks, setStacks] = useState([]);
  const rootRef = useRef(null);
  const errorRef = useRef(onInitialError);
  errorRef.current = onInitialError;

  // Load the current level/theme set, then crossfade from the previous one.
  useEffect(() => {
    let cancelled = false;
    const layers = v4LayersFor(level, day);
    preload(layers).then(() => {
      if (cancelled) return;
      setStacks((prev) => {
        if (prev.length && prev[prev.length - 1].key === key) return prev;
        const next = { key, level, day, layers, id: (prev[prev.length - 1]?.id ?? -1) + 1 };
        return prev.length ? [prev[prev.length - 1], next] : [next];
      });
    }).catch(() => {
      if (!cancelled) errorRef.current?.(key);
    });
    return () => { cancelled = true; };
  }, [key, level, day]);

  useEffect(() => {
    if (stacks.length < 2) return undefined;
    const t = window.setTimeout(() => setStacks((prev) => prev.slice(-1)), reduced ? 0 : 480);
    return () => window.clearTimeout(t);
  }, [stacks, reduced]);

  // Parallax input: pointer / touch drag and device tilt, both normalised to -1..1.
  useEffect(() => {
    const root = rootRef.current;
    const host = root?.closest('.empire-base-scene') || root;
    if (!root || !host || reduced) {
      host?.style.setProperty('--epi-x', '0');
      host?.style.setProperty('--epi-y', '0');
      return undefined;
    }
    let px = 0; let py = 0; let tx = 0; let ty = 0;
    let dragging = false; let startX = 0; let startY = 0; let baseX = 0; let baseY = 0;
    let raf = 0; let tiltAsked = false; let tiltOn = false;

    const apply = () => {
      raf = 0;
      px += (tx - px) * 0.18;
      py += (ty - py) * 0.18;
      // One pixel unit (max shift = 28/1024 of the scene width) shared by layers and labels.
      host.style.setProperty('--epi-u', `${(host.clientWidth * 0.02734).toFixed(3)}px`);
      host.style.setProperty('--epi-x', px.toFixed(3));
      host.style.setProperty('--epi-y', py.toFixed(3));
      host.dataset.parallax = `${px.toFixed(2)},${py.toFixed(2)}`;
      if (Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) raf = requestAnimationFrame(apply);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(apply); };

    const onTilt = (e) => {
      if (dragging || e.gamma == null || e.beta == null) return;
      tiltOn = true;
      tx = clamp(e.gamma / 25, -1, 1);
      ty = clamp((e.beta - 45) / 25, -1, 1);
      kick();
    };
    const enableTilt = () => {
      if (tiltAsked || typeof window.DeviceOrientationEvent === 'undefined') return;
      tiltAsked = true;
      const DOE = window.DeviceOrientationEvent;
      if (typeof DOE.requestPermission === 'function') {
        // iOS asks for permission and only accepts the request from a user gesture.
        DOE.requestPermission().then((state) => {
          if (state === 'granted') window.addEventListener('deviceorientation', onTilt);
        }).catch(() => { /* denied or unavailable: pointer parallax still works */ });
      } else {
        window.addEventListener('deviceorientation', onTilt);
      }
    };

    const onDown = (e) => {
      enableTilt();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      baseX = tx; baseY = ty;
    };
    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (dragging) {
        tx = clamp(baseX + ((e.clientX - startX) / rect.width) * 2.2, -1, 1);
        ty = clamp(baseY + ((e.clientY - startY) / rect.height) * 2.2, -1, 1);
        kick();
      } else if (e.pointerType === 'mouse') {
        tx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        ty = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        kick();
      }
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (!tiltOn) { tx = 0; ty = 0; kick(); }
    };
    const onLeave = () => { if (!dragging && !tiltOn) { tx = 0; ty = 0; kick(); } };

    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    host.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      host.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('deviceorientation', onTilt);
      host.style.setProperty('--epi-x', '0');
      host.style.setProperty('--epi-y', '0');
    };
  }, [reduced]);

  const ready = stacks.length > 0;
  return (
    <div ref={rootRef} className={`empire-parallax${reduced ? ' is-reduced' : ''}`} data-empire-v4={key} data-ready={ready ? 'true' : 'false'}>
      {stacks.map((stack, index) => {
        const current = index === stacks.length - 1;
        return (
          <div
            key={stack.id}
            className={`empire-parallax__stack${current && stack.id > 0 ? ' is-entering' : ''}`}
            aria-hidden={current ? undefined : true}
            data-v4-stack={stack.key}
          >
            {stack.layers.map((layer) => (
              <div
                key={layer.name}
                className={`empire-parallax__layer empire-parallax__layer--${layer.name}`}
                style={{ '--depth': layer.depth, mixBlendMode: layer.blend || 'normal' }}
              >
                <img
                  src={layer.src}
                  alt={current && layer.name === 'buildings' ? alt : ''}
                  width="780"
                  height="780"
                  draggable={false}
                  decoding="async"
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
