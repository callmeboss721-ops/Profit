import { useMemo, useState } from 'react';
import { fmtTHB, round2, shortDate, dayKey, daysInMonth, TH_MONTHS } from '../lib/format';
import { haptic } from '../lib/telegram';

const thb = (tx) => Number(tx.amountTHB ?? tx.amount ?? 0) || 0;
const whole = (v) => fmtTHB(Math.round(v)).replace(/\.\d+$/, '');
const inMonth = (iso, now) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

/** Album reading stage: the photos just read slide past under the scan light. */
export function SlipScanStage({ done, total, found, shots, onStop }) {
  return (
    <div className="v27-stage">
      <div className="v27-stage-deck" aria-hidden="true">
        {(shots.length ? shots : [null]).map((src, i, all) => (
          <span key={src || 'blank'} style={{ '--k': all.length - 1 - i }}>{src && <img src={src} alt="" />}</span>
        ))}
        <b />
      </div>
      <div className="v27-stage-text" role="status">
        <b className="v22-stat">{done}/{total}</b>
        <span className="v17-note">พบสลิปแล้ว {found} ใบ</span>
        <button type="button" className="c-btn" onClick={onStop}>พอแค่นี้</button>
      </div>
    </div>
  );
}

/** What the chosen slips add up to: total, dates covered and who was paid most. */
export function SlipSummary({ items, totals, fxMap, yearFormat }) {
  const { days, people } = useMemo(() => {
    const who = new Map();
    const dates = [];
    for (const r of items) {
      const amt = parseFloat(String(r.amount).replace(/,/g, '')) || 0;
      const value = round2(amt * (r.currency === 'THB' ? 1 : Number(fxMap[r.currency] || 34.5)));
      dates.push(new Date(r.date));
      if (r.type !== 'expense') continue;
      const name = r.counterpartyName || r.note || 'ไม่ทราบผู้รับ';
      const cur = who.get(name) || { name, sum: 0, n: 0 };
      cur.sum += value;
      cur.n += 1;
      who.set(name, cur);
    }
    dates.sort((a, b) => a - b);
    return { days: dates, people: [...who.values()].sort((a, b) => b.sum - a.sum).slice(0, 3) };
  }, [items, fxMap]);
  const first = days.length ? shortDate(days[0], yearFormat) : '';
  const last = days.length ? shortDate(days[days.length - 1], yearFormat) : '';
  const parts = [
    ['รายจ่าย', totals.expense, totals.expenseCount, 'ruby'],
    ['รายรับ', totals.income, totals.incomeCount, 'emerald'],
    ['โอนเอง', totals.transfer, totals.transferCount, 'cyan'],
  ].filter(([, , n]) => n > 0);
  const sum = parts.reduce((s, [, v]) => s + v, 0) || 1;
  const top = people[0]?.sum || 1;
  return (
    <section className="card v27-sum" id="slip-summary" aria-label="รวมยอดสลิป">
      <div className="v27-sum-head">
        <b>รวม {items.length} รายการ</b>
        <span className="label-xs">{first === last ? first : `${first} ถึง ${last}`}</span>
      </div>
      <div className="v27-bar" aria-hidden="true">
        {parts.map(([l, v, , tone]) => <i key={l} style={{ flexGrow: v / sum, color: `var(--tone-${tone})` }} />)}
      </div>
      <ul className="v27-parts">
        {parts.map(([l, v, n, tone]) => (
          <li key={l}><i style={{ color: `var(--tone-${tone})` }} /><span>{l} {n}</span><b>{fmtTHB(v)}</b></li>
        ))}
      </ul>
      {people.length > 1 && (
        <ul className="v27-people">
          {people.map((p) => (
            <li key={p.name}>
              <span className="truncate">{p.name}</span><b>{whole(p.sum)}</b>
              <i style={{ transform: `scaleX(${p.sum / top})` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Slips gathered this month; opens the photo album. */
export function SlipWidget({ activeTx, hide, onOpen }) {
  const { n, sum } = useMemo(() => {
    const now = new Date();
    const list = activeTx.filter((t) => (t.slipId || t.slipHash) && inMonth(t.date, now));
    return { n: list.length, sum: list.filter((t) => t.type === 'expense').reduce((s, t) => s + thb(t), 0) };
  }, [activeTx]);
  return (
    <button type="button" id="widget-slips" className="v17-card v27-slip" onClick={onOpen}>
      <span className="v27-papers" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} style={{ '--k': i }}><i /><i /><i /></span>)}
      </span>
      <span className="v27-slip-body">
        <b>รวมสลิปจากอัลบั้ม</b>
        <span className="v17-note">
          {n ? `เดือนนี้ ${n} ใบ จ่ายไป ${hide ? '••••' : whole(sum)}` : 'เลือกหลายรูปทีเดียว แอปคัดสลิปและรวมยอดให้'}
        </span>
      </span>
    </button>
  );
}

/** Month calendar; a deeper cell means more spent that day. Tap a day for its total. */
export function MonthHeat({ activeTx, hide, yearFormat }) {
  const now = new Date();
  const today = now.getDate();
  const [pick, setPick] = useState(today);
  const month = now.getMonth();
  const year = now.getFullYear();
  const spend = useMemo(() => {
    const out = new Map();
    const at = new Date(year, month, 1);
    for (const t of activeTx) {
      if (t.type !== 'expense' || !t.date || !inMonth(t.date, at)) continue;
      const d = new Date(t.date).getDate();
      const cur = out.get(d) || { sum: 0, n: 0 };
      out.set(d, { sum: cur.sum + thb(t), n: cur.n + 1 });
    }
    return out;
  }, [activeTx, year, month]);
  const max = Math.max(1, ...[...spend.values()].map((v) => v.sum));
  const lead = new Date(year, month, 1).getDay();
  const count = daysInMonth(year, month);
  const sel = spend.get(pick);
  return (
    <section id="widget-heat" className="v17-card v27-heat" aria-label="ปฏิทินรายจ่าย">
      <div className="v27-sum-head">
        <b>รายจ่าย{TH_MONTHS[month]}</b>
        <span className="v17-note">
          {shortDate(new Date(year, month, pick), yearFormat)} {sel ? (hide ? '••••' : `${whole(sel.sum)} จาก ${sel.n} รายการ`) : 'ไม่มีรายจ่าย'}
        </span>
      </div>
      <div className="v27-cal">
        {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((d) => <em key={d}>{d}</em>)}
        {Array.from({ length: count }, (_, i) => {
          const d = i + 1;
          const v = hide ? 0 : (spend.get(d)?.sum || 0) / max;
          return (
            <button
              key={d}
              type="button"
              className={d === today ? 'is-today' : d > today ? 'is-next' : ''}
              aria-pressed={d === pick}
              aria-label={`วันที่ ${d}`}
              style={{ gridColumnStart: i === 0 ? lead + 1 : undefined, '--v': v ? 0.22 + v * 0.78 : 0 }}
              onClick={() => { haptic('light'); setPick(d); }}
            >
              <span>{d}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Recurring entries due in the next 30 days. */
export function UpcomingBills({ recurring, hide, onOpen }) {
  const now = new Date();
  const today = dayKey(now);
  const list = useMemo(() => {
    const [y, m, d] = today.split('-').map(Number);
    const base = Date.UTC(y, m - 1, d);
    return (recurring || [])
      .filter((r) => r.active && !r.deletedAt && r.type === 'expense' && /^\d{4}-\d{2}-\d{2}/.test(r.nextRunDate || ''))
      .map((r) => {
        const [a, b, c] = r.nextRunDate.slice(0, 10).split('-').map(Number);
        return { ...r, left: Math.round((Date.UTC(a, b - 1, c) - base) / 86400000) };
      })
      .filter((r) => r.left >= 0 && r.left <= 30)
      .sort((a, b) => a.left - b.left);
  }, [recurring, today]);
  if (!list.length) return null;
  const sum = list.reduce((s, r) => s + thb(r), 0);
  return (
    <button type="button" id="widget-bills" className="v17-card v27-bills" onClick={onOpen}>
      <span className="v27-sum-head">
        <b>บิลที่จะถึงใน 30 วัน</b>
        <b className="v22-stat">{hide ? '••••' : whole(sum)}</b>
      </span>
      {list.slice(0, 3).map((r) => (
        <span key={r.id} className="v27-bill">
          <span className={`v27-left ${r.left <= 3 ? 'is-soon' : ''}`}>{r.left === 0 ? 'วันนี้' : `${r.left} วัน`}</span>
          <span className="truncate">{r.note || r.name || 'รายการประจำ'}</span>
          <b>{hide ? '••••' : whole(thb(r))}</b>
        </span>
      ))}
    </button>
  );
}
