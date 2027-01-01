import { useEffect, useRef } from 'react';
import './TiltCard.css';

const MAX_DEG = 9;

/**
 * 3D tilt for cards: CSS perspective + pointer/touch tracking, springy return.
 * Off when the user prefers reduced motion. Wraps children without changing layout.
 */
export default function TiltCard({ children, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const set = (rx, ry, gx, gy, active) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--gx', `${gx.toFixed(1)}%`);
        el.style.setProperty('--gy', `${gy.toFixed(1)}%`);
        el.classList.toggle('is-tilting', active);
      });
    };
    const reset = () => set(0, 0, 50, 50, false);
    const move = (e) => {
      if (mq.matches) return;

      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      set((0.5 - py) * 2 * MAX_DEG, (px - 0.5) * 2 * MAX_DEG, px * 100, py * 100, true);
    };
    const down = (e) => {
      if (e.pointerType !== 'mouse') {
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      move(e);
    };
    const onMove = (e) => {
      if (e.pointerType !== 'mouse' && !el.hasPointerCapture?.(e.pointerId)) return;
      move(e);
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', reset);
    el.addEventListener('pointercancel', reset);
    el.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', reset);
      el.removeEventListener('pointercancel', reset);
      el.removeEventListener('pointerleave', reset);
    };
  }, []);

  return (
    <div ref={ref} className={`fx-tilt ${className}`.trim()}>
      {children}
    </div>
  );
}
