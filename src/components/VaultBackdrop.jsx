import { useEffect, useLayoutEffect, useRef } from 'react';
import { useStore } from '../lib/store';

// Where the vault door sits on each tab: the element it frames, its diameter, and an offset from that element's centre.
const SPOTS = {
  overview: { sel: '.v22-gauge', size: (r) => r.width * 2.24, dy: 0, turn: 0 },
  wallets: { sel: '.v22-deck', size: (r) => Math.min(430, r.width * 1.29), dy: 46, turn: 75 },
  goals: { sel: '.v22-holo-stage', size: (r) => Math.min(176, r.width * 1.18), dy: -15, turn: 160 },
  ai: { sel: '.v22-holo-stage', size: (r) => Math.min(184, r.width * 1.05), dy: -6, turn: 240 },
};
const BASE = 520;

/**
 * Gold vault door behind the main tabs. It scrolls with the page, glides to frame the
 * hero of each tab, and its gears spin when an entry is saved. Transform and opacity only.
 */
export default function VaultBackdrop({ tab, paused }) {
  const { activeTx } = useStore();
  const box = useRef(null);
  const rail = useRef(null);
  const gear = useRef(null);
  const bars = useRef(null);
  const count = useRef(activeTx.length);

  useLayoutEffect(() => {
    const place = () => {
      const spot = SPOTS[tab] || SPOTS.overview;
      const el = document.querySelector(`.v17-pane:not([hidden]) ${spot.sel}`);
      if (!el || !box.current || !rail.current) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const b = box.current.getBoundingClientRect();
      const x = r.left + r.width / 2 - b.left;
      const y = r.top + r.height / 2 - b.top + spot.dy;
      rail.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${spot.turn}deg) scale(${(spot.size(r) / BASE).toFixed(3)})`;
      box.current.style.setProperty('--cy', `${y.toFixed(1)}px`);
      box.current.classList.add('is-placed');
    };
    place();
    // Panes load on first visit and fonts can move them a little, so place again once they settle.
    const timers = [80, 400, 1200].map((ms) => setTimeout(place, ms));
    window.addEventListener('resize', place);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', place);
    };
  }, [tab]);

  useEffect(() => {
    const added = activeTx.length > count.current;
    count.current = activeTx.length;
    if (!added || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const spin = (el, deg) =>
      el?.animate?.([{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg}deg)` }], {
        duration: 1600,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      });
    spin(gear.current, 180);
    spin(bars.current, -120);
  }, [activeTx.length]);

  return (
    <div ref={box} className={`v29-vault ${paused ? 'is-paused' : ''}`} data-tab={tab} aria-hidden="true">
      <div ref={rail} className="v29-rail">
        <i className="v29-rays" />
        <i className="v29-halo" />
        <i className="v29-part v29-frame" />
        <span ref={gear} className="v29-turn"><i className="v29-part v29-gear" /></span>
        <span ref={bars} className="v29-turn"><i className="v29-part v29-bars" /></span>
      </div>
      <b className="v29-veil" />
    </div>
  );
}
