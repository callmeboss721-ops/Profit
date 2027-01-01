import { useId, useMemo, useRef, useState } from 'react';
import { CategoryIcon, WalletLogo } from './ui';
import { fmtTHB, shortDate } from '../lib/format';
import { haptic } from '../lib/telegram';
import { txTHB } from '../lib/calc';
import { cashAhead, moneyRiver, riverLayout, treemap, walletMonthFlow } from '../lib/summaryCharts';

/* One signature chart per tab: a money river, a vault floor plan, goal peaks and the road ahead. */

const baht = (v) => `${v < 0 ? '−' : ''}${fmtTHB(Math.round(Math.abs(v))).replace(/\.\d+$/, '')}`;
const pctOf = (v, total) => {
  const p = (v / total) * 100;
  return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`;
};
const addDays = (n, from = new Date()) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n, 12);

/* ── Overview: this month's money flowing from income into where it went ── */
export function MoneyRiver({ income, byCat, hide, onAdd }) {
  const river = useMemo(() => moneyRiver({ income, byCat }), [income, byCat]);
  const [sel, setSel] = useState(null);
  if (!river) {
    return (
      <section className="v17-card gph" aria-label="สายน้ำเงินเดือนนี้">
        <h2 className="v17-h">สายน้ำเงินเดือนนี้</h2>
        <p className="v17-note">บันทึกรายรับหรือรายจ่ายของเดือนนี้ แล้วจะเห็นว่าเงินไหลไปไหนบ้าง</p>
        <button type="button" className="c-btn c-btn-soft c-btn-sm gph-go" onClick={onAdd}>บันทึกรายการ</button>
      </section>
    );
  }
  const { out, total, fromSavings } = river;
  const tall = Math.min(224, 24 + out.length * 50);
  // Hidden balances also hide the proportions.
  const slots = riverLayout(out.map((r) => (hide ? 1 : r.amount)), tall, 40);
  const stack = slots.reduce((s, r) => s + r.thick, 0);
  let at = (tall - stack) / 2;
  const savingsH = hide ? 0 : (fromSavings / total) * stack;
  const cur = out.find((r) => r.id === sel);
  return (
    <section className="v17-card gph" aria-label="สายน้ำเงินเดือนนี้">
      <div className="gph-head">
        <h2 className="v17-h">สายน้ำเงินเดือนนี้</h2>
        <span className="v17-note" role="status">
          {cur && !hide ? `${cur.name} ${pctOf(cur.amount, total)} ของเงินทั้งหมด` : 'แตะเพื่อดูสัดส่วน'}
        </span>
      </div>
      <dl className="gph-sums">
        <div><dt>รับ</dt><dd>{hide ? '••••' : baht(river.income)}</dd></div>
        <div><dt>จ่าย</dt><dd>{hide ? '••••' : baht(river.spent)}</dd></div>
        {fromSavings > 0 && <div><dt><i className="gph-key gph-key--rest" />ใช้เงินเก็บ</dt><dd>{hide ? '••••' : baht(fromSavings)}</dd></div>}
      </dl>
      <div className="gph-river" style={{ height: tall }}>
        <svg viewBox={`0 0 100 ${tall}`} preserveAspectRatio="none" aria-hidden="true">
          {out.map((r, i) => {
            const { mid, thick } = slots[i];
            const y0 = at;
            at += thick;
            const t = Math.max(1.5, thick);
            const a = mid - t / 2;
            const band = `M0,${y0} C50,${y0} 50,${a} 100,${a} V${a + t} C50,${a + t} 50,${y0 + t} 0,${y0 + t} Z`;
            return (
              <g key={r.id} className={`gph-flow gph-${r.tone} ${sel && sel !== r.id ? 'is-dim' : ''}`}>
                <path d={band} />
                <path className="gph-current" d={`M0,${y0 + t / 2} C50,${y0 + t / 2} 50,${mid} 100,${mid}`} style={{ '--i': i }} />
              </g>
            );
          })}
        </svg>
        <span className="gph-spring" aria-hidden="true" style={{ top: (tall - stack) / 2, height: stack }}>
          {(hide || river.income > 0) && <i style={{ flex: `${stack - savingsH} 0 0` }} />}
          {savingsH > 0 && <i className="is-savings" style={{ flex: `${savingsH} 0 0` }} />}
        </span>
        <div className="gph-banks">
          {out.map((r, i) => (
            <button
              key={r.id}
              type="button"
              className={`gph-bank gph-${r.tone}`}
              style={{ height: slots[i].slot }}
              aria-pressed={sel === r.id}
              onClick={() => { haptic('light'); setSel(sel === r.id ? null : r.id); }}
            >
              <i style={{ height: Math.max(3, slots[i].thick) }} aria-hidden="true" />
              {r.cat && <CategoryIcon cat={r.cat} size={28} />}
              <span><em>{r.name}</em><b>{hide ? '••••' : baht(r.amount)}</b></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Wallets: a vault floor plan, each room as large as the money in it ── */
const ROOMS = 6;
const PLAN_RATIO = 1.75;

export function VaultPlan({ rows, activeTx, fxMap, hide }) {
  const rooms = useMemo(() => {
    const filled = rows.filter((r) => r.thb > 0);
    const top = filled.slice(0, filled.length > ROOMS ? ROOMS - 1 : ROOMS);
    const rest = filled.slice(top.length);
    const list = top.map((r) => ({ id: r.wallet.id, name: r.wallet.name, code: r.wallet.providerCode, thb: r.thb }));
    if (rest.length) list.push({ id: 'rest', name: `อีก ${rest.length} กระเป๋า`, thb: rest.reduce((s, r) => s + r.thb, 0), many: true });
    return list.sort((a, b) => b.thb - a.thb);
  }, [rows]);
  const [sel, setSel] = useState(null);
  const total = rooms.reduce((s, r) => s + r.thb, 0);
  const tiles = useMemo(() => treemap(rooms.map((r) => (hide ? 1 : r.thb)), PLAN_RATIO), [rooms, hide]);
  const cur = rooms.find((r) => r.id === sel) || rooms[0];
  const flow = useMemo(
    () => (cur && !cur.many ? walletMonthFlow(cur.id, activeTx, (t) => txTHB(t, fxMap)) : null),
    [cur, activeTx, fxMap],
  );
  // One room is not a comparison.
  if (rooms.length < 2) return null;
  const empty = rows.filter((r) => r.thb === 0).length;
  const owed = rows.filter((r) => r.thb < 0).length;
  return (
    <section className="v17-card gph" aria-label="เงินอยู่ที่ไหน">
      <div className="gph-head">
        <h2 className="v17-h">เงินอยู่ที่ไหน</h2>
        <span className="v17-note">ห้องใหญ่ = เงินมาก</span>
      </div>
      <div className="gph-vault">
        {rooms.map((r, i) => {
          const t = tiles[i];
          const roomy = t.w > 25 && t.h > 24;
          return (
            <button
              key={r.id}
              type="button"
              className={`gph-room ${t.w <= 13 || t.h <= 16 ? 'is-tiny' : t.h <= 36 ? 'is-low' : ''}`}
              style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%`, '--i': i }}
              aria-pressed={cur.id === r.id}
              aria-label={hide ? r.name : `${r.name} ${baht(r.thb)} ${pctOf(r.thb, total)}`}
              onClick={() => { haptic('light'); setSel(r.id); }}
            >
              <span>
                {roomy && !r.many && t.h > 55 && <WalletLogo code={r.code} size={30} />}
                {roomy && <em>{r.name}</em>}
                {!hide && t.w > 13 && t.h > 16 && <b>{pctOf(r.thb, total)}</b>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="gph-read" role="status">
        <span><em>{cur.name}</em><b>{hide ? '••••' : baht(cur.thb)}</b></span>
        {flow && (
          <span className="gph-read-side">
            <em>เดือนนี้เข้า {hide ? '••••' : baht(flow.in)}</em>
            <em>เดือนนี้ออก {hide ? '••••' : baht(flow.out)}</em>
          </span>
        )}
      </div>
      {(empty > 0 || owed > 0) && (
        <p className="v17-note">
          ไม่อยู่ในผัง: {[empty && `ยอดเป็นศูนย์ ${empty} ใบ`, owed && `ติดลบ ${owed} ใบ`].filter(Boolean).join(' · ')}
        </p>
      )}
    </section>
  );
}

/* ── Goals: one peak per goal; the gold climbs to the share already saved ── */
const PEAKS = [
  'M0,100 L16,70 L24,76 L40,34 L47,42 L60,0 L70,26 L76,22 L88,66 L93,62 L100,100 Z',
  'M0,100 L10,80 L26,46 L33,52 L46,0 L58,30 L64,24 L80,72 L86,68 L100,100 Z',
];
const SUMMIT = [60, 46];

export function GoalPeaks({ goals, hide, yearFormat }) {
  const id = useId();
  const [sel, setSel] = useState(0);
  const list = useMemo(
    () =>
      goals
        .filter((g) => Number(g.targetValue) > 0)
        .map((g) => {
          const target = Number(g.targetValue);
          const saved = Math.max(0, Number(g.currentValue) || 0);
          return { id: g.id, title: g.title || 'เป้าหมาย', target, saved, pct: Math.min(100, (saved / target) * 100), deadline: g.deadline };
        })
        .sort((a, b) => (hide ? 0 : b.pct - a.pct)),
    [goals, hide],
  );
  if (!list.length) return null;
  const shown = list.slice(0, 4);
  const cur = shown[Math.min(sel, shown.length - 1)];
  const left = Math.max(0, cur.target - cur.saved);
  const end = cur.deadline ? new Date(`${String(cur.deadline).slice(0, 10)}T23:59:59`) : null;
  const dated = end && !Number.isNaN(end.getTime());
  const months = dated ? Math.max(1, Math.ceil((end - Date.now()) / (30 * 86400000))) : 0;
  // Hidden balances give no hint of how far along a goal is.
  const plan = hide
    ? 'เปิดดูยอดเพื่อดูความคืบหน้า'
    : left === 0
    ? 'ถึงยอดเขาแล้ว'
    : !dated
      ? 'ใส่วันครบกำหนด แล้วจะบอกได้ว่าต้องเก็บเดือนละเท่าไหร่'
      : end < new Date()
        ? 'เลยกำหนดแล้ว ลองเลื่อนวันหรือปรับยอดเป้า'
        : `เก็บเดือนละ ${baht(Math.ceil(left / months))} จะถึงใน ${shortDate(end, yearFormat)}`;
  return (
    <section className="v17-card gph" aria-label="ยอดเขาเป้าหมาย">
      <div className="gph-head">
        <h2 className="v17-h">ยอดเขาเป้าหมาย</h2>
        <span className="v17-note">ยอดเขา = ครบเป้า</span>
      </div>
      <div className="gph-range" data-n={shown.length}>
        {shown.map((g, i) => {
          const k = i % PEAKS.length;
          const level = hide ? 0 : g.pct;
          return (
            <button
              key={g.id}
              type="button"
              className="gph-peak"
              aria-pressed={g === cur}
              aria-label={hide ? g.title : `${g.title} ถึงแล้ว ${Math.round(g.pct)}%`}
              onClick={() => { haptic('light'); setSel(i); }}
            >
              <span className="gph-peak-art" aria-hidden="true">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <clipPath id={`${id}${i}`}><path d={PEAKS[k]} /></clipPath>
                  <path className="gph-rock" d={PEAKS[k]} />
                  <g clipPath={`url(#${id}${i})`}>
                    <rect className="gph-climb" x="0" y={100 - level} width="100" height={level} style={{ '--i': i }} />
                    <rect className="gph-half" x="0" y="50" width="100" height="0.7" />
                  </g>
                </svg>
                <i className={`gph-flag ${g.pct >= 100 && !hide ? 'is-won' : ''}`} style={{ left: `${SUMMIT[k]}%` }} />
                {!hide && <b className="gph-level" style={{ bottom: `${Math.min(84, level)}%` }}>{Math.floor(g.pct)}%</b>}
              </span>
              <em>{g.title}</em>
            </button>
          );
        })}
      </div>
      <div className="gph-read" role="status">
        <span><em>{cur.title}</em><b>{hide ? '••••' : `ขาดอีก ${baht(left)}`}</b></span>
        <span className="gph-read-side">
          <em>เก็บแล้ว {hide ? '••••' : baht(cur.saved)}</em>
          <em>เป้า {hide ? '••••' : baht(cur.target)}</em>
        </span>
      </div>
      <p className="v17-note">{plan}{list.length > 4 ? ` · มีอีก ${list.length - 4} เป้าด้านล่าง` : ''}</p>
    </section>
  );
}

/* ── AI CFO: the balance so far, then where it heads if nothing comes in ── */
const AHEAD = 60;

export function RoadAhead({ past, balance, perDay, runway, net, hide, basis, yearFormat, onFix }) {
  const box = useRef(null);
  const id = useId();
  const [at, setAt] = useState(null);
  const future = useMemo(() => (perDay > 0 && balance > 0 ? cashAhead(balance, perDay, AHEAD) : []), [balance, perDay]);
  const all = useMemo(() => [...past, ...future], [past, future]);
  const today = past.length - 1;
  const last = all.length - 1;
  const w = 320;
  const h = 132;
  const top = 12;
  const max = Math.max(1, ...all);
  const min = Math.min(0, ...all);
  const x = (i) => (last > 0 ? 6 + (i / last) * (w - 12) : w / 2);
  const y = (v) => top + ((max - v) / (max - min)) * (h - top - 6);
  const path = (from, to) => {
    let d = '';
    for (let i = from; i <= to; i += 1) d += `${i === from ? 'M' : 'L'}${x(i).toFixed(1)},${y(all[i]).toFixed(1)}`;
    return d;
  };
  const idx = Math.min(at ?? today, last);
  const pick = (i) => {
    const v = Math.max(0, Math.min(last, i));
    if (v !== idx) haptic('light');
    setAt(v);
  };
  const fromPointer = (e) => {
    const r = box.current.getBoundingClientRect();
    pick(Math.round(((((e.clientX - r.left) / r.width) * w - 6) / (w - 12)) * last));
  };
  const ahead = idx > today;
  const when = idx === today ? 'วันนี้' : shortDate(addDays(idx - today), yearFormat);
  const dry = future.findIndex((v) => v <= 0);
  const value = baht(all[idx]);
  return (
    <section className="v17-card gph" aria-label="เส้นทางเงินข้างหน้า">
      <div className="gph-head">
        <h2 className="v17-h">เส้นทางเงินข้างหน้า</h2>
      </div>
      <dl className="gph-sums">
        <div><dt>เงินอยู่ได้</dt><dd>{runway}</dd></div>
        <div><dt>เดือนนี้เหลือสุทธิ</dt><dd>{hide ? '••••' : baht(net)}</dd></div>
      </dl>
      {last > 0 ? (
        <>
          <p className="gph-at" role="status">
            <span>{ahead ? 'คาดว่า ' : ''}{when}</span>
            <b>{hide ? '••••' : value}</b>
          </p>
          <div
            ref={box}
            className="gph-road"
            role="slider"
            tabIndex={0}
            aria-label="เลื่อนดูยอดเงินแต่ละวัน"
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={idx}
            aria-valuetext={hide ? when : `${ahead ? 'คาดว่า ' : ''}${when} ${value}`}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); fromPointer(e); }}
            onPointerMove={(e) => (e.buttons > 0 || e.pointerType === 'mouse') && fromPointer(e)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
            onKeyDown={(e) => {
              const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 7, PageDown: -7 }[e.key];
              if (!step) return;
              e.preventDefault();
              pick(idx + step);
            }}
          >
            <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
              <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <line className="gph-zero" x1="0" x2={w} y1={y(0)} y2={y(0)} />
              {today > 0 && <path d={`${path(0, today)} L${x(today)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${id})`} />}
              {today > 0 && <path className="gph-past" d={path(0, today)} />}
              {future.length > 0 && <path className="gph-future" d={path(today, last)} />}
              <line className="gph-now" x1={x(today)} x2={x(today)} y1="0" y2={y(0)} />
              {idx !== today && <line className="gph-beam" x1={x(idx)} x2={x(idx)} y1="0" y2={y(0)} />}
              <circle className="gph-dot" cx={x(idx)} cy={y(all[idx])} r="5" />
            </svg>
            <div className="gph-days" aria-hidden="true">
              {today > 20 && <span style={{ left: 0 }}>{today} วันก่อน</span>}
              <span className="is-now" style={{ left: `${Math.max(7, Math.min(93, (x(today) / w) * 100))}%` }}>วันนี้</span>
              {future.length > 0 && <span style={{ right: 0 }}>{shortDate(addDays(AHEAD), yearFormat)}</span>}
            </div>
          </div>
        </>
      ) : null}
      {future.length > 0 ? (
        <>
          <p className="gph-legend" aria-hidden="true"><span><i />ที่ผ่านมา</span><span><i className="is-dash" />คาดการณ์ 60 วัน</span></p>
          <p className="v17-note">
            {dry >= 0 ? `ถ้าไม่มีรายรับเพิ่ม เงินอาจหมดราว ${shortDate(addDays(dry + 1), yearFormat)} · ` : ''}
            {basis} ใช้วันละ {hide ? '••••' : baht(perDay)} และยังไม่รวมรายรับใหม่
          </p>
        </>
      ) : (
        <>
          <p className="v17-note">ยังคาดการณ์ข้างหน้าไม่ได้ ลองตั้งงบหรือบันทึกรายจ่ายก่อน</p>
          {onFix && <button type="button" className="v17-btn-soft gph-go" onClick={onFix}>บันทึกรายการ</button>}
        </>
      )}
    </section>
  );
}
