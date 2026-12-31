import { MonthHeat, SlipWidget, UpcomingBills } from '../components/SlipWidgets';
import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { fmtTHB, fmtCurrency, shortDate } from '../lib/format';
import { balanceTrend, computeCashflowPulse, dailyActivity, expenseByCategory, spendingStreak } from '../lib/cashflowPulse';
import { CategoryIcon, Menu26Icon } from '../components/ui';
import { CeIcon3D } from '../components/ui/icon-3d';
import DailyQuote from '../components/DailyQuote';
import EmpireHero from '../components/EmpireHero';
import { BalanceScrubber, CategoryRing, ForecastArc, Odometer, SpendBars, StreakWidget } from '../components/V22Widgets';
import V17QuickCapture from '../components/V17QuickCapture';

const FILTERS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'income', label: '+ รายรับ' },
  { id: 'expense', label: '− รายจ่าย' },
];

const BAR = { cyan: '#35d0f5', emerald: '#3fdc97', gold: '#f2c14e' };

export default function V17Overview({ go, openTx, openQuickAdd, openBatchSlips }) {
  const { activeTx, activeWallets, categories, recurring, settings, fxMap } = useStore();
  const [filter, setFilter] = useState('all');
  const hide = Boolean(settings?.hideBalance);

  const pulse = useMemo(
    () =>
      computeCashflowPulse({
        activeTx,
        activeWallets,
        fxMap,
        monthlyBudget: Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0,
      }),
    [activeTx, activeWallets, fxMap, settings?.monthlySpendTarget, settings?.monthlyBudget],
  );

  const recent = useMemo(() => (filter === 'all' ? activeTx : activeTx.filter((t) => t.type === filter)), [activeTx, filter]);
  const rows = recent.slice(0, 8);

  const trend = useMemo(
    () => balanceTrend({ activeTx, activeWallets, fxMap, balance: pulse.liquid }),
    [activeTx, activeWallets, fxMap, pulse.liquid],
  );
  const activity = useMemo(() => dailyActivity({ activeTx }), [activeTx]);
  const streak = useMemo(() => spendingStreak(activeTx), [activeTx]);
  const byCat = useMemo(() => expenseByCategory(activeTx, categories, fxMap), [activeTx, categories, fxMap]);

  const budgetLeft = pulse.monthlyBudget > 0 ? Math.max(0, 100 - (pulse.monthExpense / pulse.monthlyBudget) * 100) : null;
  const saved = pulse.monthIncome > 0 ? Math.max(0, (pulse.netThisMonth / pulse.monthIncome) * 100) : null;
  const runway = pulse.runwayMonths >= 24 ? '24+' : pulse.runwayMonths.toFixed(1);
  const legend = [
    { tone: 'cyan', label: 'เงินอยู่ได้', value: `${runway} เดือน`, pct: (pulse.runwayMonths / 12) * 100 },
    { tone: 'emerald', label: 'งบเหลือ', value: budgetLeft === null ? 'ยังไม่ตั้ง' : `${Math.round(budgetLeft)}%`, pct: budgetLeft },
    { tone: 'gold', label: 'เก็บได้', value: saved === null ? 'รอรายรับ' : `${Math.round(saved)}%`, pct: saved },
  ];

  const quick = [
    { icon: 'act-income-in', label: 'รายรับ', tone: 'emerald', run: () => openQuickAdd('income') },
    { icon: 'act-expense-out', label: 'รายจ่าย', tone: 'ruby', run: () => openQuickAdd('expense') },
    { icon: 'act-scan-slip', label: 'สแกนสลิป', tone: 'cyan', run: () => openBatchSlips() },
    { icon: 'act-transfer', label: 'โอนเงิน', tone: 'cobalt', run: () => go('wallets') },
  ];

  return (
    <div className="v17-stack" data-layer="screen/overview">
      <section data-layer="card/safe-to-spend" aria-label="เงินที่ใช้ได้วันนี้" className="v22-hero">
        <EmpireHero count={activeTx.length} label={legend.map((l) => `${l.label} ${l.value}`).join(', ')}>
          <span className="v22-gauge-label">ใช้ได้วันนี้</span>
          <span className={`v22-gauge-amt v17-blur ${hide ? 'is-hidden' : ''}`} aria-hidden={hide || undefined}>
            <Odometer text={fmtTHB(pulse.safePerDay).replace(/\.\d+$/, '')} />
          </span>
          <span className="v22-gauge-sub">
            จาก <span className={`v17-blur ${hide ? 'is-hidden' : ''}`} aria-hidden={hide || undefined}>{fmtTHB(Math.round(pulse.liquid)).replace(/\.\d+$/, '')}</span>
          </span>
        </EmpireHero>
        <ul className="v22-legend emp-bars">
          {legend.map((l) => (
            <li key={l.tone}>
              <span>{l.label}</span>
              <b>{l.value}</b>
              <span className="emp-bar" style={{ '--c': BAR[l.tone] }} aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, l.pct || 0))}%` }} /></span>
            </li>
          ))}
        </ul>
        {pulse.assumedBurn && pulse.burn > 0 && (
          <p className="v17-pulse-assume">
            คิดจากรายจ่ายประมาณ {hide ? '••••' : fmtTHB(Math.round(pulse.burn))} ต่อเดือน
          </p>
        )}
      </section>

      {activeTx.length === 0 && (
        <section aria-label="เริ่มต้นใช้งาน" className="v17-card v17-starter" data-layer="card/first-steps">
          <h3 className="v17-h">เริ่มจากบันทึกรายการแรก</h3>
          <p className="v17-note">แตะปุ่มด้านล่าง แล้วระบบจะคำนวณ "ใช้ได้วันนี้" ให้เอง</p>
          <div className="v17-starter-actions">
            <button type="button" className="c-btn c-btn-primary c-btn-sm" onClick={() => openQuickAdd('income')}>+ บันทึกรายรับ</button>
            <button type="button" className="c-btn c-btn-soft c-btn-sm" onClick={() => openQuickAdd('expense')}>− บันทึกรายจ่าย</button>
            <button type="button" className="c-btn c-btn-line c-btn-sm" onClick={() => openBatchSlips()}>สแกนสลิป</button>
          </div>
        </section>
      )}

      <section aria-label="ทางลัดด่วน" className="v22-actions">
        {quick.map((q) => (
          <button key={q.label} type="button" className="v22-action v17-quick-btn" onClick={q.run}>
            <span className={`v22-action-tile v22-action-tile--${q.tone}`}>
              <CeIcon3D name={q.icon} alt="" />
            </span>
            <span>{q.label}</span>
          </button>
        ))}
      </section>

      <DailyQuote />

      <section aria-label="ยอดเงินรวม 14 วัน" className="v17-card v22-flow">
        <BalanceScrubber points={trend} hide={hide} yearFormat={settings?.yearFormat} />
        <div className="v22-split">
          <span>
            รับเดือนนี้ <b className={`v17-amt v17-amt--inc v17-blur ${hide ? 'is-hidden' : ''}`}>{fmtTHB(pulse.monthIncome)}</b>
          </span>
          <span>
            จ่ายเดือนนี้ <b className={`v17-amt v17-amt--exp v17-blur ${hide ? 'is-hidden' : ''}`}>{fmtTHB(pulse.monthExpense)}</b>
          </span>
        </div>
      </section>

      <div className="v22-bento">
        <SpendBars days={activity.spend} hide={hide} />
        <CategoryRing byCat={byCat} hide={hide} />
        <ForecastArc spent={pulse.monthExpense} budget={pulse.monthlyBudget} hide={hide} onOpen={() => go('budgets')} />
        <StreakWidget streak={streak} logged={activity.logged} onOpen={() => go('goals')} />
      </div>

      <SlipWidget activeTx={activeTx} hide={hide} onOpen={() => openBatchSlips('album')} />
      <MonthHeat activeTx={activeTx} hide={hide} yearFormat={settings?.yearFormat} />
      <UpcomingBills recurring={recurring} hide={hide} onOpen={() => go('recurring')} />

      <V17QuickCapture openBatchSlips={openBatchSlips} onOpenAi={() => go('ai')} />

      <section data-layer="section/recent-ledger" aria-label="รายการล่าสุด">
        <div className="v17-card-head">
          <h2 className="v17-h">รายการล่าสุด</h2>
          <button type="button" className="v17-link" onClick={() => go('transactions')}>
            ดูทั้งหมด
          </button>
        </div>
        <div className="v17-scroll-x" style={{ marginBottom: 9 }} role="group" aria-label="ตัวกรองประเภทรายการ">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`v17-chip ${filter === f.id ? 'v17-chip--on' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <div className="v17-card v17-empty">
            <Menu26Icon name="empty-transactions" size={112} />
            <h3 className="v17-h">ยังไม่มีรายการในมุมมองนี้</h3>
            <p className="v17-note">พิมพ์บรรทัดเดียวด้านบน หรือแตะปุ่ม + เพื่อเริ่มบันทึก</p>
          </div>
        ) : (
          <div className="v17-rows">
            {rows.map((t) => {
              const cat = categories.find((c) => c.id === t.categoryId);
              const wal = activeWallets.find((w) => w.id === t.walletId);
              const toWal = t.toWalletId ? activeWallets.find((w) => w.id === t.toWalletId) : null;
              const isTransfer = t.type === 'transfer';
              const sign = t.type === 'income' ? '+' : '−';
              return (
                <button key={t.id} type="button" className="v17-tx" onClick={() => openTx(t)}>
                  <CategoryIcon cat={cat} transfer={isTransfer} size={42} />
                  <span className="v17-tx-body">
                    <span className="v17-tx-title">
                      {t.note || cat?.name || (isTransfer ? 'โอนย้ายเงิน' : 'รายการ')}
                    </span>
                    <span className="v17-tx-sub">
                      <span className="truncate">
                        {isTransfer ? `${wal?.name || 'กระเป๋า'} → ${toWal?.name || 'ปลายทาง'}` : wal?.name || cat?.name || 'ไม่ระบุกระเป๋า'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{shortDate(new Date(t.date), settings?.yearFormat)}</span>
                    </span>
                  </span>
                  <span className={`v17-amt ${isTransfer ? '' : t.type === 'income' ? 'v17-amt--inc' : 'v17-amt--exp'}`}>
                    {hide ? '••••' : `${isTransfer ? '' : sign}${fmtCurrency(t.amount, t.currency)}`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
