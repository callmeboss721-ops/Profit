import { useId } from 'react';

function smoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Smooth gradient area/line sparkline. */
export function Sparkline({ values = [], tone = '#e9ca7d', height = 72 }) {
  const gid = useId().replace(/:/g, '');
  const w = 320;
  const h = 100;
  const pad = 8;
  const nums = values.length ? values.map((v) => Number(v) || 0) : [0, 0];
  const max = Math.max(...nums, 1);
  const min = Math.min(...nums, 0);
  const span = max - min || 1;
  const pts = nums.map((v, i) => ({
    x: pad + (i * (w - pad * 2)) / Math.max(1, nums.length - 1),
    y: h - pad - ((v - min) / span) * (h - pad * 2),
  }));
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1].x} ${h} L ${pts[0].x} ${h} Z`;
  const last = pts[pts.length - 1];
  return (
    <svg
      className="ok-spark"
      viewBox={`0 0 ${w} ${h}`}
      style={{ height }}
      preserveAspectRatio="none"
      role="img"
      aria-label="กราฟแนวโน้ม"
    >
      <defs>
        <linearGradient id={`sg-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone} stopOpacity="0.38" />
          <stop offset="100%" stopColor={tone} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sg-${gid})`} />
      <path d={line} fill="none" stroke={tone} strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last.x} cy={last.y} r="4.5" fill={tone} className="ok-spark__dot" />
    </svg>
  );
}

/** Grouped income vs expense columns. */
export function TrendBars({ data = [] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(Number(d.income) || 0, Number(d.expense) || 0)));
  return (
    <div className="ok-bars" role="img" aria-label="กราฟรายรับรายจ่ายรายเดือน">
      {data.map((d) => (
        <div key={d.key || d.label} className="ok-bars__col">
          <div className="ok-bars__stack">
            <span
              className="ok-bars__bar ok-bars__bar--in"
              style={{ height: `${Math.max(3, ((Number(d.income) || 0) / max) * 100)}%` }}
              title={`${d.fullLabel || d.label} · รายรับ ${d.incomeLabel || ''}`}
            />
            <span
              className="ok-bars__bar ok-bars__bar--out"
              style={{ height: `${Math.max(3, ((Number(d.expense) || 0) / max) * 100)}%` }}
              title={`${d.fullLabel || d.label} · รายจ่าย ${d.expenseLabel || ''}`}
            />
          </div>
          <span className="ok-bars__label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Single-series columns (analytics buckets). */
export function BarChart({ data = [], tone = 'expense', formatValue = () => '' }) {
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  const dense = data.length > 12;
  return (
    <div className={`ok-bars ok-bars--single ok-bars--${tone} ${dense ? 'is-dense' : ''}`} role="img" aria-label="กราฟแนวโน้มตามช่วงเวลา">
      {data.map((d, i) => {
        const showLabel = !dense || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0;
        return (
          <div key={d.key || d.label} className="ok-bars__col">
            <div className="ok-bars__stack">
              <span
                className="ok-bars__bar"
                style={{ height: `${Math.max(2, ((Number(d.value) || 0) / max) * 100)}%` }}
                title={`${d.fullLabel || d.label}: ${formatValue(d.value)}`}
              />
            </div>
            <span className="ok-bars__label">{showLabel ? d.label : '\u00A0'}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Segmented luminous ring meter with centered content. */
export function RingGauge({ segments = [], size = 120, stroke = 10, children, label }) {
  const r = (size - stroke) / 2 - 1;
  const c = 2 * Math.PI * r;
  const total = Math.max(
    1,
    segments.reduce((s, x) => s + Math.max(0, Number(x.value) || 0), 0),
  );
  let offset = 0;
  return (
    <div className="ok-ring" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ok-track)" strokeWidth={stroke} />
        {segments.map((s, i) => {
          const frac = Math.max(0, Number(s.value) || 0) / total;
          if (frac <= 0) return null;
          const gapLen = frac >= 0.999 ? 0 : 0.012 * c;
          const len = Math.max(0, c * frac - gapLen);
          const dash = `${len} ${c - len}`;
          const dark = -offset * c;
          offset += frac;
          return (
            <circle
              key={i}
              className="ok-ring__seg"
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={dash}
              strokeDashoffset={dark}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              style={{ '--seg-glow': s.color }}
            />
          );
        })}
      </svg>
      {children != null && <div className="ok-ring__center">{children}</div>}
    </div>
  );
}

/** Proportional donut with centered content. */
export function DonutChart({ slices = [], size = 150, thickness = 18, children, label }) {
  const r = (size - thickness) / 2 - 1;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + Math.max(0, Number(x.value) || 0), 0);
  let offset = 0;
  return (
    <div className="ok-ring" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ok-track)" strokeWidth={thickness} />
        {total > 0 &&
          slices.map((s, i) => {
            const frac = Math.max(0, Number(s.value) || 0) / total;
            if (frac <= 0) return null;
            const len = Math.max(1.5, c * frac - 2);
            const dark = -offset * c;
            offset += frac;
            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={thickness}
                strokeDasharray={`${len} ${c}`}
                strokeDashoffset={dark}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
      </svg>
      {children != null && <div className="ok-ring__center">{children}</div>}
    </div>
  );
}
