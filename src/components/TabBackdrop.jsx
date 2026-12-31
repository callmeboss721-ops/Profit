import { useMemo, useRef } from 'react';

// Fixed scatter, so pieces do not jump on every render.
const rand = (i, k) => (((i + 1) * k * 0.6180339887) % 1);
const bits = (n) => Array.from({ length: n }, (_, i) => ({ '--i': i, '--x': rand(i, 1).toFixed(3), '--y': rand(i, 7).toFixed(3), '--r': rand(i, 13).toFixed(3) }));
const Bits = ({ kind, n }) => bits(n).map((style, i) => <i key={i} className={kind} style={style} />);

/* Overview: a night skyline with lit windows, a data horizon and beams from the streets. */
function City() {
  const towers = useMemo(() => Array.from({ length: 17 }, (_, i) => ({ x: i * 27 - 8, w: 19 + rand(i, 5) * 9, h: 34 + rand(i, 11) * 118 })), []);
  return (
    <>
      <svg className="sc-art sc-skyline" viewBox="0 0 450 170" preserveAspectRatio="xMidYMax slice">
        {towers.map((t) => (
          <g key={t.x}>
            <rect className="sc-mass" x={t.x} y={170 - t.h} width={t.w} height={t.h} rx="2" />
            <path className="sc-windows" d={`M${t.x + 5} ${176 - t.h}V170 M${t.x + t.w - 6} ${182 - t.h}V170`} />
            <path className="sc-edge" d={`M${t.x} ${170 - t.h}h${t.w}`} />
          </g>
        ))}
      </svg>
      <span className="sc-floor"><b /></span>
      <Bits kind="sc-beam" n={5} />
    </>
  );
}

/* Wallets: two engraved banknote rosettes turning against each other, and soft coins of light. */
const rose = (cx, petals, r) => (
  <g>
    {Array.from({ length: petals }, (_, i) => <ellipse key={i} cx={cx} cy={cx} rx={r} ry={r * 0.36} transform={`rotate(${(i * 180) / petals} ${cx} ${cx})`} />)}
    <circle cx={cx} cy={cx} r={r + 6} />
    <circle cx={cx} cy={cx} r={r * 0.36} />
  </g>
);
function Vault() {
  return (
    <>
      <svg className="sc-art sc-rose sc-rose--a" viewBox="0 0 200 200">{rose(100, 18, 90)}</svg>
      <svg className="sc-art sc-rose sc-rose--b" viewBox="0 0 200 200">{rose(100, 12, 90)}</svg>
      <Bits kind="sc-bokeh" n={9} />
    </>
  );
}

/* Goals: dawn over three mountain ridges, a dotted climbing path and stars going up. */
function Peaks() {
  return (
    <>
      <span className="sc-sun" />
      <svg className="sc-art sc-ridges" viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice">
        <path className="sc-ridge-1" d="M0 150L62 92l40 34 66-96 58 82 44-38 62 70 68-52v128H0z" />
        <path className="sc-ridge-2" d="M0 178l78-56 52 40 72-62 60 58 54-36 84 62v36H0z" />
        <path className="sc-ridge-3" d="M0 206l96-42 74 30 92-44 70 36 68-20v54H0z" />
        <path className="sc-path" d="M40 214Q120 196 108 176T168 138 152 100 168 32" />
        <path className="sc-pennant" d="M168 30V8l22 7-22 7" />
      </svg>
      <Bits kind="sc-star" n={14} />
    </>
  );
}

/* AI CFO: a slow aurora behind a neural network whose nodes fire one after another. */
function Net() {
  const nodes = useMemo(() => Array.from({ length: 22 }, (_, i) => [rand(i, 3) * 380 + 10, (i / 22) * 640 + rand(i, 17) * 70]), []);
  const links = useMemo(() => nodes.flatMap(([x, y], i) => nodes.slice(i + 1).filter(([a, b]) => Math.hypot(a - x, b - y) < 150).map(([a, b]) => `M${x.toFixed(0)} ${y.toFixed(0)}L${a.toFixed(0)} ${b.toFixed(0)}`)).join(''), [nodes]);
  return (
    <>
      <span className="sc-aurora sc-aurora--a" />
      <span className="sc-aurora sc-aurora--b" />
      <svg className="sc-art sc-net" viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice">
        <path d={links} />
        {nodes.map(([x, y]) => <circle key={y} cx={x} cy={y} r="2.6" />)}
      </svg>
      {nodes.filter((_, i) => i % 3 === 0).map(([x, y], i) => <i key={y} className="sc-fire" style={{ left: `${x / 4}%`, top: `${y / 7}%`, '--i': i }} />)}
    </>
  );
}

const SCENES = { overview: City, wallets: Vault, goals: Peaks, ai: Net };

/** One full-screen scene behind each main tab, built on the first visit. Motion is transform and opacity only. */
export default function TabBackdrop({ tab, paused }) {
  const seen = useRef(new Set());
  seen.current.add(tab);
  return (
    <div className={`sc ${paused ? 'is-paused' : ''}`} aria-hidden="true">
      {[...seen.current].map((t) => {
        const Art = SCENES[t];
        return Art ? (
          <div key={t} className={`sc-scene sc-${t} ${t === tab ? 'is-on' : ''}`}><Art /></div>
        ) : null;
      })}
    </div>
  );
}
