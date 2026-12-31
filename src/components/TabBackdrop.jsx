import { useLayoutEffect, useRef } from 'react';

// Where each tab's scene sits: the element it frames, its size against a 520px stage, and an offset from that element's centre.
const SPOTS = {
  overview: { sel: '.s3d', size: (r) => r.width * 1.5, dy: 0 },
  wallets: { sel: '.s3d', size: (r) => r.width * 1.4, dy: 0 },
  goals: { sel: '.s3d', size: () => 520, dy: 0 },
  ai: { sel: '.s3d', size: () => 420, dy: -6 },
};
const BASE = 520;

// Quiet light behind each tab's 3D stage: a soft glow and thin hexagons.
const Glow = () => (
  <>
    <i className="tb-glow" />
    <svg className="tb-hex" viewBox="-100 -100 200 200">
      {[58, 76, 94].map((r) => (
        <polygon key={r} points={[0, 1, 2, 3, 4, 5].map((i) => `${(r * Math.cos((i * Math.PI) / 3)).toFixed(1)},${(r * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join(' ')} />
      ))}
    </svg>
  </>
);
const Scene = { overview: Glow, wallets: Glow, goals: Glow, ai: Glow };

/** One scene behind each main tab. A scene is built on the first visit, then only fades. Transform and opacity only. */
export default function TabBackdrop({ tab, paused }) {
  const box = useRef(null);
  const rails = useRef({});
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

  return (
    <div ref={box} className={`v29-vault ${paused ? 'is-paused' : ''}`} data-tab={tab} aria-hidden="true">
      {[...seen.current].map((t) => {
        const Art = Scene[t];
        return Art ? (
          <div key={t} ref={(el) => { rails.current[t] = el; }} className={`v29-rail ${t === tab ? 'is-on' : ''}`}><Art /></div>
        ) : null;
      })}
      <b className="v29-veil" />
    </div>
  );
}
