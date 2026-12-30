import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { fmtTHB } from '../lib/format';
import { computeCashflowPulse, spendingStreak } from '../lib/cashflowPulse';
import { MASCOT_HTML } from './mascotParts';

/** Baht coins and notes drifting down behind the main tabs. Moved by transform and opacity only. */
export function LiveBackdrop({ tab, paused }) {
  return (
    <div className={`v26-live ${paused ? 'is-paused' : ''}`} data-tab={tab} aria-hidden="true">
      <div className="v26-stage">
        <i className="v28-glow" />
        <i className="v28-fall v28-far f1" />
        <i className="v28-fall v28-far f3" />
        <i className="v28-fall v28-notefar f4" />
        <i className="v28-fall v28-note f5" />
        <i className="v28-fall v28-coin f6" />
        <i className="v28-fall v28-spin f7"><b /></i>
        <i className="v28-fall v28-spin f8"><b /></i>
      </div>
    </div>
  );
}

/** Nong Aom, the elephant in the header. Tap for a one-line money note; hops when an entry is saved. */
export default function Mascot({ tab, paused }) {
  const { activeTx, activeWallets, settings, fxMap } = useStore();
  const [say, setSay] = useState('');
  const bodyRef = useRef(null);
  const turn = useRef(0);
  const timer = useRef(0);
  const hide = Boolean(settings?.hideBalance);

  const hop = () => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    bodyRef.current?.animate?.(
      [
        { transform: 'none' },
        { transform: 'translateY(2px) scale(1.1, 0.88)', offset: 0.16 },
        { transform: 'translateY(-13px) scale(0.95, 1.07) rotate(-7deg)', offset: 0.44 },
        { transform: 'translateY(0) scale(1.07, 0.92)', offset: 0.74 },
        { transform: 'none' },
      ],
      { duration: 560, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
    );
  };
  const speak = (text) => {
    setSay(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSay(''), 3600);
  };

  useEffect(() => {
    const onSaved = () => hop();
    window.addEventListener('ce:tx-saved', onSaved);
    return () => {
      window.removeEventListener('ce:tx-saved', onSaved);
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => setSay(''), [tab]);

  const lines = () => {
    if (!activeTx.length) return ['สวัสดีครับ ผมน้องออม แตะปุ่ม + เพื่อจดรายการแรกได้เลย'];
    const p = computeCashflowPulse({
      activeTx,
      activeWallets,
      fxMap,
      monthlyBudget: Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0,
    });
    const out = [];
    if (hide) out.push('ปิดตาอยู่ครับ ไม่แอบดูยอด');
    else out.push(`วันนี้ใช้ได้ ${fmtTHB(Math.round(p.safePerDay)).replace(/\.\d+$/, '')}`);
    if (p.monthlyBudget > 0) out.push(`เดือนนี้ใช้ไป ${Math.round((p.monthExpense / p.monthlyBudget) * 100)}% ของงบแล้ว`);
    const days = spendingStreak(activeTx);
    out.push(days > 1 ? `จดต่อเนื่อง ${days} วันแล้ว เก่งมากครับ` : 'จดทุกวัน วันละนิด เดี๋ยวก็เห็นภาพครับ');
    return out;
  };

  return (
    <div className="v26-pet">
      <button
        type="button"
        className={`v26-pet-btn ${paused ? 'is-paused' : ''}`}
        aria-label="น้องออม แตะเพื่อฟังสรุปสั้น ๆ"
        onClick={() => {
          const all = lines();
          speak(all[turn.current % all.length]);
          turn.current += 1;
          hop();
        }}
      >
        <span ref={bodyRef} className={`ms ${hide ? 'is-shy' : ''}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: MASCOT_HTML }} />
      </button>
      <span className="v26-say-live" role="status">{say && <span key={say} className="v26-say">{say}</span>}</span>
    </div>
  );
}
