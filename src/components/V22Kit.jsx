import { useId } from 'react';

/* Building blocks of the v22 look: hero gauge and balance curve. */

const clampPct = (v) => Math.max(0, Math.min(100, Number(v) || 0));

/** Concentric progress rings, outermost first: [{ pct, tone }]. */
export function RingGauge({ rings, size = 232, stroke = 11, gap = 6, label, children }) {
  return (
    <div className="v22-gauge" style={{ width: size, height: size }} role="img" aria-label={label}>
      {/* Its own <svg>, so it turns on the compositor instead of forcing layout every frame */}
      {size > 160 && (
        <svg className="v22-gauge-ticks" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={size / 2 + 5} fill="none" />
        </svg>
      )}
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
