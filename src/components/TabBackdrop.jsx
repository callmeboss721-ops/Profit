import { useEffect, useLayoutEffect, useRef } from 'react';
import { useStore } from '../lib/store';

// Where each tab's scene sits: the element it frames, its size against a 520px stage, and an offset from that element's centre.
const SPOTS = {
  overview: { sel: '.v22-gauge', size: (r) => r.width * 2.24, dy: 0 },
  wallets: { sel: '.v22-deck', size: (r) => Math.min(560, r.width * 1.6), dy: 92 },
  goals: { sel: '.v22-holo-stage', size: () => 520, dy: 0 },
  ai: { sel: '.v22-holo-stage', size: () => 300, dy: -6 },
};
const BASE = 520;

const Scene = {
  // The way in: the vault door around the money ring.
  overview: ({ gear, bars }) => (
    <>
      <i className="v29-rays" />
      <i className="v29-halo" />
      <i className="v29-part v29-frame" />
      <span ref={gear} className="v29-turn"><i className="v29-part v29-gear" /></span>
      <span ref={bars} className="v29-turn"><i className="v29-part v29-bars" /></span>
    </>
  ),
  // Banknotes fanned out behind the cards.
  wallets: () => <i className="tb-fan" />,
  // A mountain range with the trophy at its peak.
  goals: () => (<><i className="tb-sun" /><i className="tb-range" /></>),
  // Orbits around the assistant.
  ai: () => (<><i className="tb-aura" />{[0, 1, 2].map((n) => <span key={n} className={`tb-orbit is-${n}`}><i /></span>)}</>),
};

/** One scene behind each main tab. A scene is built on the first visit, then only fades. Transform and opacity only. */
export default function TabBackdrop({ tab, paused }) {
  const { activeTx } = useStore();
  const box = useRef(null);
  const rails = useRef({});
  const gear = useRef(null);
  const bars = useRef(null);
  const count = useRef(activeTx.length);
  const seen = useRef(new Set());
  seen.current.add(tab);

  useLayoutEffect(() => {
    const place = () => {
      const spot = SPOTS[tab];
      const el = spot && document.querySelector(`.v17-pane:not([hidden]) ${spot.sel}`);
      const rail = rails.current[tab];
      if (!el || !box.current || !rail) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const b = box.current.getBoundingClientRect();
      const x = r.left + r.width / 2 - b.left;
      const y = r.top + r.height / 2 - b.top + spot.dy;
      rail.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(spot.size(r) / BASE).toFixed(3)})`;
      if (tab === 'overview') box.current.style.setProperty('--cy', `${y.toFixed(1)}px`);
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
      {[...seen.current].map((t) => {
        const Art = Scene[t];
        return Art ? (
          <div key={t} ref={(el) => { rails.current[t] = el; }} className={`v29-rail ${t === tab ? 'is-on' : ''}`}><Art gear={gear} bars={bars} /></div>
        ) : null;
      })}
      <b className="v29-veil" />
    </div>
  );
}
