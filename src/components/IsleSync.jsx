import { useEffect, useState } from 'react';
import { fmtCurrency } from '../lib/format';
import { hasIsleEvent, isleRoute, nextIsleEvent } from '../lib/isleSync';

const SHOW = 2600;
const SKY = { x: 50, y: -6 };
const middle = (s) => ({ x: s.box[0] + s.box[2] / 2, y: s.box[1] + s.box[3] / 2 });

/**
 * Whether the picture can be seen now. When the person saved from the buttons just under it,
 * the page glides back up to it; further down it waits until they return.
 */
function inSight(el) {
  const r = el?.getBoundingClientRect();
  if (!r?.width || document.hidden) return false;
  const over = [...document.querySelectorAll('.sheet, .legacy-overlay')];
  if (over.some((o) => !o.contains(el))) return false;
  if (r.top > -20 && r.top + r.height * 0.6 < window.innerHeight) return true;
  if (r.top < 0 && r.top > -window.innerHeight * 0.9) {
    el.style.scrollMarginTop = '160px';
    el.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return false;
}

/** The action being played on this picture now, with its spots worked out. */
export function useIsleSync(box, spots, scene) {
  const [play, setPlay] = useState(null);
  useEffect(() => {
    if (!scene) return undefined;
    if (play) {
      const id = setTimeout(() => setPlay(null), SHOW);
      return () => clearTimeout(id);
    }
    const id = setInterval(() => {
      if (!hasIsleEvent(scene) || !inSight(box.current)) return;
      const ev = nextIsleEvent(scene);
      if (!ev) return;
      const find = (key) => spots.findIndex((s) => s.id === key);
      const [from, to] = isleRoute(scene, ev, (key) => find(key) >= 0).map((key) => (key ? find(key) : -1));
      setPlay({ ...ev, from, to, at: to >= 0 ? to : Math.max(0, from) });
    }, 300);
    return () => clearInterval(id);
  }, [play, spots, scene, box]);
  return play;
}

const words = (ev, hide) => {
  if (ev.kind === 'slips') return `+${ev.count} สลิป`;
  if (ev.kind === 'budget') return 'ตั้งงบแล้ว';
  if (ev.kind === 'target') return 'ตั้งเป้าแล้ว';
  const sum = hide || !(ev.amount > 0) ? '' : !ev.currency ? '' : fmtCurrency(ev.amount, ev.currency);
  if (ev.edit) return `แก้เป็น ${sum}`.trim();
  if (ev.undo) return `ลบแล้ว ${sum}`.trim();
  if (ev.kind === 'goal') return `ออมเพิ่ม ${sum}`.trim();
  if (ev.kind === 'transfer') return `โอนแล้ว ${sum}`.trim();
  if (ev.kind === 'income') return sum ? `+${sum}` : 'รับเงินแล้ว';
  return sum ? `−${sum}` : 'จ่ายแล้ว';
};

/** Light and coins that travel over the picture for one action. */
export default function IsleSync({ play, spots, art, hide }) {
  const a = play.from >= 0 ? middle(spots[play.from]) : SKY;
  // Money that leaves the picture flies up and out on the side away from its start.
  const b = play.to >= 0 ? middle(spots[play.to]) : { x: a.x > 50 ? 4 : 96, y: 2 };
  const spot = spots[play.at];
  const tone = play.undo ? 'undo' : play.kind;
  return (
    <div className={`syn syn--${tone} ${play.slip || play.kind === 'slips' ? 'has-scan' : ''}`} aria-hidden="true" style={{ '--x0': `${a.x}%`, '--y0': `${a.y}%`, '--x1': `${b.x}%`, '--y1': `${b.y}%`, '--xm': `${(a.x + b.x) / 2}%`, '--ym': `${Math.min(a.y, b.y) - (play.from >= 0 ? 12 : 0)}%` }}>
      <span className="syn-scan" />
      {Array.from({ length: 7 }, (_, i) => <span key={i} className="syn-go" style={{ '--i': i }}><i /></span>)}
      <img className="syn-lit" src={art.src} alt="" style={{ '--m': `radial-gradient(${spot.box[2] * 0.62}% ${spot.box[3] * 0.62}% at ${spot.box[0] + spot.box[2] / 2}% ${spot.box[1] + spot.box[3] / 2}%, #000 55%, transparent)` }} />
      <span className="syn-ring" style={{ left: `${spot.box[0] + spot.box[2] / 2}%`, top: `${spot.box[1] + spot.box[3] * 0.85}%` }} />
      <b className="syn-sum num" style={{ left: `${Math.max(20, Math.min(80, spot.box[0] + spot.box[2] / 2))}%`, top: `${Math.max(12, spot.box[1] + spot.box[3] * 0.4)}%` }}>{words(play, hide)}</b>
    </div>
  );
}
