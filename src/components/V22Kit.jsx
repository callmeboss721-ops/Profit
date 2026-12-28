import { useEffect, useId, useRef, useState } from 'react';
import { WalletLogo } from './ui';
import { fmtCurrency } from '../lib/format';

/* Building blocks of the v22 look: hero gauge, balance curve, stacked wallet cards. */

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Rolls a figure from its previous value to the new one (320ms, motion spec 04). */
export function CountUp({ value, format }) {
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const from = last.current;
    last.current = value;
    if (from === value || reducedMotion()) {
      setShown(value);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 320);
      setShown(k < 1 ? from + (value - from) * (1 - (1 - k) ** 3) : value);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}

const clampPct = (v) => Math.max(0, Math.min(100, Number(v) || 0));

/** Concentric progress rings, outermost first: [{ pct, tone }]. */
export function RingGauge({ rings, size = 232, stroke = 11, gap = 6, label, children }) {
  return (
    <div className="v22-gauge" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        {rings.map((r, i) => {
          const radius = size / 2 - stroke / 2 - 4 - i * (stroke + gap);
          const len = 2 * Math.PI * radius;
          const pct = clampPct(r.pct);
          return (
            <g key={r.tone} transform={`rotate(-90 ${size / 2} ${size / 2})`} fill="none" strokeWidth={stroke}>
              <circle className="v22-gauge-track" cx={size / 2} cy={size / 2} r={radius} />
              {pct > 0 && (
                <circle
                  className={`v22-gauge-arc v22-tone--${r.tone}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  strokeLinecap="round"
                  strokeDasharray={`${(len * pct) / 100} ${len}`}
                  style={{ '--len': len }}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="v22-gauge-core">{children}</div>
    </div>
  );
}

/** Smooth area curve for a short numeric series. */
export function Curve({ points, height = 76, tone = 'cyan', label }) {
  const id = useId();
  if (points.length < 2) return null;
  const w = 320;
  const pad = 8;
  const min = Math.min(...points);
  const span = Math.max(...points) - min;
  const xy = points.map((v, i) => [
    (i / (points.length - 1)) * (w - pad * 2) + pad,
    span > 0 ? height - pad - ((v - min) / span) * (height - pad * 2) : height / 2,
  ]);
  const line = xy.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = xy[i - 1];
    const mid = (px + x) / 2;
    return `${d} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, '');
  const [ex, ey] = xy[xy.length - 1];
  return (
    <svg className={`v22-curve v22-tone--${tone}`} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${ex},${height} L${xy[0][0]},${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={ex} cy={ey} r="4.5" fill="currentColor" />
    </svg>
  );
}

const CARD_SKINS = ['obsidian', 'gold', 'emerald', 'ruby'];

/** The largest wallets as a fanned stack of metal cards; the first one is the front card. */
export function WalletStack({ rows, hide, onOpen }) {
  const cards = rows.slice(0, CARD_SKINS.length);
  return (
    <div className="v22-stack" style={{ '--n': cards.length }}>
      {cards.map(({ wallet: w, native }, i) => (
        <button
          key={w.id}
          type="button"
          className={`v22-metal v22-metal--${CARD_SKINS[i]}`}
          style={{ '--i': cards.length - 1 - i }}
          onClick={() => onOpen(w)}
        >
          <span className="v22-metal-row">
            <WalletLogo code={w.providerCode} size={28} />
            <span className="v22-metal-name">{w.name}</span>
            <b className="v22-metal-amt">
              {hide ? '••••' : `${native < 0 ? '−' : ''}${fmtCurrency(native, w.currency || 'THB')}`}
            </b>
          </span>
          {i === 0 && (
            <span className="v22-metal-foot" aria-hidden="true">
              <i className="v22-chip" />
              <span>{w.last4 ? `•••• ${w.last4}` : (w.currency || 'THB').toUpperCase()}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
