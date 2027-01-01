import { useEffect, useRef, useState } from 'react';
import useZoneStats, { requestHistoryFilter } from './useZoneStats';
import './ZoneLabels.css';

/*
 * Anchors are % of the aligned 1:1 v3 island canvas (same for every level).
 * ax/ay: the building the leader points at. lx/ly: where the card is pinned.
 * place: which corner of the card sits on (lx, ly).
 */
/*
 * Anchors are % of the aligned 1:1 v4 island canvas. The v4 buildings share one
 * layout across Lv1-4 (checked on the exported layers), so one set is used.
 * ax/ay: the building the leader points at. lx/ly: where the card is pinned.
 */
const ZONES = [
  { id: 'ai', title: 'ใช้ได้วันนี้', ax: 52, ay: 8, lx: 3, ly: 3, place: 'tl', tone: 'cyan' },
  { id: 'bank', title: 'รายรับเดือนนี้', ax: 50, ay: 33, lx: 97, ly: 17, place: 'tr', tone: 'gold' },
  { id: 'market', title: 'รายจ่ายเดือนนี้', ax: 17, ay: 46, lx: 2, ly: 30, place: 'tl', tone: 'cyan' },
  { id: 'vault', title: 'ยอดเงินคงเหลือ', ax: 78, ay: 50, lx: 98, ly: 62, place: 'br', tone: 'gold' },
  { id: 'perimeter', title: 'เงินอยู่ได้', ax: 62, ay: 70, lx: 98, ly: 90, place: 'br', tone: 'cyan' },
];

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Compact Thai baht: ฿850, ฿12.4k, ฿1.2M. */
export function fmtCompactTHB(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  const trim = (s) => s.replace(/\.0$/, '');
  if (abs >= 1e6) return `${sign}฿${trim((abs / 1e6).toFixed(abs >= 1e7 ? 0 : 1))}M`;
  if (abs >= 1e3) return `${sign}฿${trim((abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1))}k`;
  return `${sign}฿${Math.round(abs).toLocaleString('en-US')}`;
}

function fmtRunway(months) {
  const v = Math.max(0, Number(months) || 0);
  return v >= 24 ? '24+ เดือน' : `${v.toFixed(1)} เดือน`;
}

/** Counts from the previous value to the next one; jumps straight there with reduced motion. */
function useCountUp(target, duration = 700) {
  const [shown, setShown] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target || prefersReducedMotion()) {
      fromRef.current = target;
      setShown(target);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = from + (target - from) * eased;
      fromRef.current = value;
      setShown(value);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return shown;
}

function Delta({ delta, invert = false }) {
  if (delta === null || delta === undefined || !Number.isFinite(delta) || Math.abs(delta) < 0.5) return null;
  const up = delta > 0;
  const good = invert ? !up : up;
  const size = Math.abs(delta);
  return (
    <span className={`zone-label__delta ${good ? 'is-good' : 'is-bad'}`}>
      {up ? '▲' : '▼'}{size >= 999 ? '999+' : size.toFixed(0)}%
    </span>
  );
}

function ZoneLabel({ zone, stat, hide, onOpen }) {
  const shown = useCountUp(Number(stat.value) || 0);
  const value = hide ? '฿••••' : zone.id === 'perimeter' ? fmtRunway(shown) : fmtCompactTHB(shown);
  const sub = zone.id === 'market' && stat.topCategory ? stat.topCategory.name : null;
  const aria = `${zone.title} ${hide ? 'ซ่อนยอด' : value}${sub ? ` หมวดที่ใช้มากสุด ${sub}` : ''} แตะเพื่อดูประวัติรายการ`;
  return (
    <button
      type="button"
      className={`zone-label zone-label--${zone.place} zone-label--${zone.tone}`}
      style={{ '--lx': `${zone.lx}%`, '--ly': `${zone.ly}%` }}
      onClick={() => onOpen(stat.history)}
      aria-label={aria}
      data-zone={zone.id}
    >
      <span className="zone-label__title">{zone.title}</span>
      <span className="zone-label__row">
        <b className="zone-label__value">{value}</b>
        {!hide && <Delta delta={stat.delta} invert={zone.id === 'market'} />}
      </span>
      {sub && <span className="zone-label__sub">{sub}</span>}
    </button>
  );
}

/** Floating read-only numbers over the 2D Empire island, one per zone. */
export default function ZoneLabels({ go }) {
  const stats = useZoneStats();
  const open = (history) => {
    requestHistoryFilter(history);
    go?.('transactions');
  };
  return (
    <div className="zone-labels" data-zone-labels="">
      <svg className="zone-labels__leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ZONES.map((z) => (
          <line key={z.id} x1={z.lx} y1={z.ly} x2={z.ax} y2={z.ay} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {ZONES.map((z) => (
        <span
          key={z.id}
          className={`zone-labels__dot zone-labels__dot--${z.tone}`}
          style={{ left: `${z.ax}%`, top: `${z.ay}%` }}
          aria-hidden="true"
        />
      ))}
      {ZONES.map((z) => (
        <ZoneLabel key={z.id} zone={z} stat={stats[z.id]} hide={stats.hide} onOpen={open} />
      ))}
    </div>
  );
}
