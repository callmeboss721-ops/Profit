import { useMemo, useState } from 'react';
import { ChartNoAxesCombined, ReceiptText, ArrowDownLeft, ArrowUpRight, TrendingUp, TrendingDown, PieChart } from 'lucide-react';
import { useStore } from '../../lib/store';
import { txTHB } from '../../lib/calc';
import { TH_MONTHS_SHORT, monthLabel, round2 } from '../../lib/format';
import { fmtBase, normalizeBase } from '../../lib/money';
import OrbIcon from '../../components/orbit/OrbIcon';
import { BarChart, DonutChart } from '../../components/orbit/Charts';

const PERIODS = [
  { id: '7d', label: '7 วัน' },
  { id: '30d', label: '30 วัน' },
  { id: '3m', label: '3 เดือน' },
  { id: '6m', label: '6 เดือน' },
  { id: '1y', label: 'ปีนี้' },
];

const DAY = 86400000;

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function buildAnalytics(period, activeTx, fxMap, yearFmt) {
  const now = new Date();
  const today = startOfDay(now);
  const buckets = [];

  if (period === '7d' || period === '30d') {
    const n = period === '7d' ? 7 : 30;
    for (let i = n - 1; i >= 0; i--) {
      const start = new Date(today);
      start.setDate(today.getDate() - i);
      const end = new Date(start);
      end.setDate(start.getDate() + 1);
      buckets.push({
        key: start.toISOString().slice(0, 10),
        start,
        end,
        label: String(start.getDate()),
        fullLabel: `${start.getDate()} ${TH_MONTHS_SHORT[start.getMonth()]}`,
      });
    }
  } else if (period === '3m') {
    for (let i = 11; i >= 0; i--) {
      const end = new Date(today);
      end.setDate(today.getDate() - i * 7 + 1);
      const start = new Date(end);
      start.setDate(end.getDate() - 7);
      buckets.push({
        key: `w-${start.toISOString().slice(0, 10)}`,
        start,
        end,
        label: `${start.getDate()} ${TH_MONTHS_SHORT[start.getMonth()]}`,
        fullLabel: `${start.getDate()} ${TH_MONTHS_SHORT[start.getMonth()]} – ${new Date(end.getTime() - DAY).getDate()} ${TH_MONTHS_SHORT[new Date(end.getTime() - DAY).getMonth()]}`,
      });
    }
  } else {
    const months = period === '1y' ? 12 : 6;
    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      buckets.push({
        key: `${start.getFullYear()}-${start.getMonth()}`,
        start,
        end,
        label: TH_MONTHS_SHORT[start.getMonth()],
        fullLabel: monthLabel(start.getFullYear(), start.getMonth(), yearFmt),
      });
    }
  }

  for (const b of buckets) {
    b.income = 0;
    b.expense = 0;
  }

  const rangeStart = buckets[0].start.getTime();
  const rangeEnd = buckets[buckets.length - 1].end.getTime();
  const spanMs = Math.max(DAY, rangeEnd - rangeStart);
  const prevEnd = rangeStart;
  const prevStart = rangeStart - spanMs;

  let prevIncome = 0;
  let prevExpense = 0;
  const catTotals = new Map();
  const incCatTotals = new Map();

  for (const t of activeTx) {
    const ts = new Date(t.date).getTime();
    if (Number.isNaN(ts)) continue;
    const amount = txTHB(t, fxMap);
    const isIncome = t.type === 'income';
    const isExpense = t.type === 'expense' || (t.type === 'transfer' && Number(t.fee) > 0);
    const value = t.type === 'transfer' ? Number(t.fee) * (t.currency && t.currency !== 'THB' ? Number(t.fxRate) || Number(fxMap[t.currency]) || 34.5 : 1) : amount;
    if (!isIncome && !isExpense) continue;

    if (ts >= prevStart && ts < prevEnd) {
      if (isIncome) prevIncome += amount;
      else prevExpense += value;
      continue;
    }
    if (ts < rangeStart || ts >= rangeEnd) continue;

    const bucket = buckets.find((b) => ts >= b.start.getTime() && ts < b.end.getTime());
    if (!bucket) continue;
    if (isIncome) {
      bucket.income += amount;
      const curInc = incCatTotals.get(t.categoryId) || { value: 0, count: 0 };
      curInc.value += amount;
      curInc.count += 1;
      incCatTotals.set(t.categoryId, curInc);
    } else {
      bucket.expense += value;
      const cur = catTotals.get(t.categoryId) || { value: 0, count: 0 };
      cur.value += value;
      cur.count += 1;
      catTotals.set(t.categoryId, cur);
    }
  }

  return {
    buckets,
    rangeStart,
    rangeEnd,
    days: Math.max(1, Math.round(spanMs / DAY)),
    prevTotals: { income: round2(prevIncome), expense: round2(prevExpense) },
    catTotals,
    incCatTotals,
  };
}

export default function AnalyticsReportsPage() {
  const { activeTx, categories, fxMap, settings } = useStore();
  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const yearFmt = settings.yearFormat;
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [period, setPeriod] = useState('6m');
  const [kind, setKind] = useState('expense');

  const data = useMemo(
    () => buildAnalytics(period, activeTx, fxMap, yearFmt),
    [period, activeTx, fxMap, yearFmt],
  );

  const series = useMemo(
    () =>
      data.buckets.map((b) => ({
        key: b.key,
        label: b.label,
        fullLabel: b.fullLabel,
        value: kind === 'income' ? round2(b.income) : round2(b.expense),
      })),
    [data.buckets, kind],
  );

  const total = useMemo(() => series.reduce((s, b) => s + b.value, 0), [series]);
  const prevTotal = kind === 'income' ? data.prevTotals.income : data.prevTotals.expense;
  const changePct = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;
  const avgPerDay = data.days > 0 ? total / data.days : 0;
  const peak = useMemo(
    () => series.reduce((best, b) => (b.value > (best?.value || 0) ? b : best), null),
    [series],
  );

  const catRows = useMemo(() => {
    const rows = [];
    const source = kind === 'income' ? data.incCatTotals : data.catTotals;
    for (const [id, agg] of source.entries()) {
      const c = categories.find((x) => x.id === id);
      rows.push({
        id,
        name: c?.name || (id === '__fee' ? 'ค่าธรรมเนียมโอน' : 'ไม่ระบุหมวด'),
        color: c?.color || '#9FB3CF',
        value: round2(agg.value),
        count: agg.count,
      });
    }
    return rows.sort((a, b) => b.value - a.value);
  }, [data.catTotals, data.incCatTotals, categories, kind]);

  const topCat = catRows[0] || null;

  const slices = useMemo(() => {
    const top = catRows.slice(0, 5).map((r) => ({ label: r.name, value: r.value, color: r.color }));
    const rest = catRows.slice(5).reduce((s, r) => s + r.value, 0);
    if (rest > 0) top.push({ label: 'หมวดอื่น ๆ', value: round2(rest), color: '#57688a' });
    return top;
  }, [catRows]);

  const periodLabel = PERIODS.find((p) => p.id === period)?.label || '';

  return (
    <>
      <section className="ok-card">
        <div className="ok-seg" role="tablist" aria-label="ช่วงเวลา">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={period === p.id} className={period === p.id ? 'on' : ''} onClick={() => setPeriod(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="ok-seg" role="tablist" aria-label="ประเภทรายการ">
          <button type="button" role="tab" aria-selected={kind === 'expense'} className={kind === 'expense' ? 'on t-out' : ''} onClick={() => setKind('expense')}>
            <ArrowUpRight size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden="true" />
            รายจ่าย
          </button>
          <button type="button" role="tab" aria-selected={kind === 'income'} className={kind === 'income' ? 'on t-in' : ''} onClick={() => setKind('income')}>
            <ArrowDownLeft size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden="true" />
            รายรับ
          </button>
        </div>
      </section>

      <div className="ok-stats">
        <div className="ok-stat">
          <span className="ok-stat__label">{kind === 'expense' ? 'รายจ่ายรวม' : 'รายรับรวม'} · {periodLabel}</span>
          <span className={`ok-stat__value ${kind === 'income' ? 'is-in' : 'is-out'}`}>{fmt(total)}</span>
          {changePct != null && (
            <span className="ok-stat__hint" style={{ color: changePct >= 0 ? (kind === 'expense' ? 'var(--ok-coral)' : 'var(--ok-emerald)') : 'var(--ok-ink-3)' }}>
              {changePct >= 0 ? '+' : ''}{changePct}% เทียบช่วงก่อน
            </span>
          )}
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">เฉลี่ยต่อวัน</span>
          <span className="ok-stat__value">{fmt(avgPerDay)}</span>
          <span className="ok-stat__hint">จาก {data.days} วันในช่วงที่เลือก</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">ช่วงที่ใช้สูงสุด</span>
          <span className="ok-stat__value">{peak && peak.value > 0 ? fmt(peak.value) : '—'}</span>
          <span className="ok-stat__hint">{peak && peak.value > 0 ? peak.fullLabel : 'ยังไม่มีข้อมูล'}</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">หมวดสูงสุด</span>
          <span className="ok-stat__value" style={{ fontSize: 14.5 }}>{topCat ? topCat.name : '—'}</span>
          <span className="ok-stat__hint">{topCat ? `${fmt(topCat.value)} · ${total > 0 ? Math.round((topCat.value / total) * 100) : 0}%` : 'ยังไม่มีข้อมูล'}</span>
        </div>
      </div>

      <section className="ok-card">
        <div className="ok-card__head">
          <OrbIcon icon={TrendingUp} tone={kind === 'income' ? 'emerald' : 'coral'} size={34} />
          <h2>แนวโน้ม{kind === 'income' ? 'รายรับ' : 'รายจ่าย'} · {periodLabel}</h2>
        </div>
        <BarChart data={series} tone={kind === 'income' ? 'income' : 'expense'} formatValue={(v) => fmt(v)} />
        <div className="ok-legend">
          <span>
            <i style={{ background: kind === 'income' ? 'var(--ok-emerald)' : 'var(--ok-coral)' }} />
            {kind === 'income' ? 'รายรับ' : 'รายจ่าย'}ต่อช่วงเวลา
          </span>
        </div>
      </section>

      <div className="ok-grid--halves">
        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={PieChart} tone="violet" size={34} />
            <h2>สัดส่วนตามหมวดหมู่</h2>
          </div>
          {slices.length === 0 ? (
            <div className="ok-empty">
              <span className="ok-empty__title">ยังไม่มีข้อมูล{kind === 'income' ? 'รายรับ' : 'รายจ่าย'}ในช่วงนี้</span>
              <span className="ok-empty__text">ลองเลือกช่วงเวลาที่กว้างขึ้น หรือเริ่มบันทึก{kind === 'income' ? 'รายรับ' : 'รายจ่าย'}</span>
            </div>
          ) : (
            <div className="ok-donut-wrap">
              <DonutChart slices={slices} size={156} thickness={19} label="สัดส่วนรายจ่ายตามหมวดหมู่">
                <span className="ok-ring__value" style={{ fontSize: 15 }}>{hide ? '••••' : fmt(total)}</span>
                <span className="ok-ring__caption">รวมทั้งช่วง</span>
              </DonutChart>
              <div className="ok-legend">
                {slices.map((s) => (
                  <span key={s.label}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <i style={{ background: s.color }} />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <b>{total > 0 ? Math.round((s.value / total) * 100) : 0}%</b>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="ok-card">
          <div className="ok-card__head">
            <OrbIcon icon={ReceiptText} tone="cyan" size={34} />
            <h2>{kind === 'income' ? 'อันดับหมวดรายรับสูงสุด' : 'อันดับหมวดที่ใช้จ่ายมาก'}</h2>
          </div>
          {catRows.length === 0 ? (
            <div className="ok-empty">
              <span className="ok-empty__title">ยังไม่มีข้อมูล</span>
            </div>
          ) : (
            <div className="ok-rank">
              {catRows.slice(0, 8).map((c) => {
                const pct = total > 0 ? Math.round((c.value / total) * 100) : 0;
                return (
                  <div key={c.id} className="ok-rank__row">
                    <div className="ok-rank__top">
                      <OrbIcon icon={ChartNoAxesCombined} color={c.color} size={24} glow={false} />
                      <span className="ok-rank__name">{c.name}</span>
                      <span className="ok-rank__val">{fmt(c.value)}</span>
                    </div>
                    <div className="ok-progress">
                      <span className="ok-progress__fill" style={{ width: `${Math.max(4, pct)}%`, background: c.color, boxShadow: `0 0 12px -3px ${c.color}` }} />
                    </div>
                    <span className="ok-rank__sub">{c.count} รายการ · {pct}% ของทั้งหมด</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {topCat && total > 0 && (
        <div className="ok-banner">
          {kind === 'income' ? <TrendingUp size={16} aria-hidden="true" /> : <TrendingDown size={16} aria-hidden="true" />}
          {kind === 'income'
            ? `แหล่งรายรับหลักในช่วง ${periodLabel} คือ "${topCat.name}" คิดเป็น ${Math.round((topCat.value / total) * 100)}% ของรายรับทั้งหมด`
            : `หมวดที่ใช้จ่ายมากที่สุดในช่วง ${periodLabel} คือ "${topCat.name}" คิดเป็น ${Math.round((topCat.value / total) * 100)}% ของรายจ่ายทั้งหมด`}
        </div>
      )}
    </>
  );
}
