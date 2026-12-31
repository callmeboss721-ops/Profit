import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { scopeBalance } from '../lib/calc';
import { TRACKS, levelOf } from '../lib/levels';

const MONEY_UNITS = ['บาท', 'THB', '฿'];

function useProgress(track) {
  const s = useStore();
  if (track === 'city') return s.activeTx.length;
  if (track === 'vault') return Math.max(0, scopeBalance(s.activeWallets, s.activeTx, null, s.fxMap));
  if (track === 'core') return new Set(s.activeTx.map((t) => String(t.date).slice(0, 10))).size;
  const list = s.activeLifeGoals.filter((g) => !g.unit || MONEY_UNITS.includes(String(g.unit).trim()));
  const goal = list.reduce((a, g) => a + (Number(g.targetValue) || 0), 0);
  return goal > 0 ? (list.reduce((a, g) => a + (Number(g.currentValue) || 0), 0) / goal) * 100 : 0;
}

/** The tab's level, how far to the next one, and a short cheer when it goes up. */
export default function LevelBar({ track }) {
  const { settings } = useStore();
  const value = useProgress(track);
  const t = TRACKS[track];
  const { level, name, left, pct } = levelOf(track, value);
  const [up, setUp] = useState(false);

  useEffect(() => {
    const key = `os_level_${track}`;
    let seen = 0;
    try {
      seen = Number(localStorage.getItem(key)) || 0;
      localStorage.setItem(key, String(level));
    } catch {
      return undefined;
    }
    if (!seen || level <= seen) return undefined;
    setUp(true);
    const id = setTimeout(() => setUp(false), 3500);
    return () => clearTimeout(id);
  }, [track, level]);

  const rest = t.money && settings?.hideBalance ? '••••' : left.toLocaleString('en-US');
  return (
    <div className={`lv lv--${track} ${up ? 'is-up' : ''}`}>
      <span className="lv-badge" aria-hidden="true">{t.icon}</span>
      <div className="lv-body">
        <span className="lv-title">{t.title} · {name}</span>
        <span className="lv-bar" role="progressbar" aria-label={`ความคืบหน้าระดับ ${level}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
          <i style={{ transform: `scaleX(${pct})` }} />
        </span>
        <span className="lv-next">{up ? 'เลเวลอัป!' : left ? `อีก ${rest}${t.unit === '%' ? '' : ' '}${t.unit} ถึง Lv.${level + 1}` : 'ระดับสูงสุดแล้ว'}</span>
      </div>
      <b className="lv-num">Lv.{level}</b>
    </div>
  );
}
