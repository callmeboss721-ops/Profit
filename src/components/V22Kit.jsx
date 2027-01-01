/* Building blocks of the v22 look: the ring gauge. */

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
