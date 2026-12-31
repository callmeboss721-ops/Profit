import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { budgetLevel, categorySpent } from '../lib/calc';
import { computeCashflowPulse, spendingStreak } from '../lib/cashflowPulse';
import { daysInMonth, fmtTHB } from '../lib/format';
import { RingGauge } from '../components/V22Kit';
import { HoloStage } from '../components/V22Widgets';
import GoalsAndDebts from './GoalsAndDebts';
import Budgets from './Budgets';

export default function V17Goals() {
  const { activeTx, activeWallets, activeBudgets, activeLifeGoals, categories, transactions, fxMap, settings } = useStore();
  const hide = Boolean(settings?.hideBalance);
  const now = new Date();

  const streak = useMemo(() => spendingStreak(activeTx, now), [activeTx]);

  const pulse = useMemo(
    () =>
      computeCashflowPulse({
        activeTx,
        activeWallets,
        fxMap,
        monthlyBudget: Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0,
        now,
      }),
    [activeTx, activeWallets, fxMap, settings?.monthlySpendTarget, settings?.monthlyBudget],
  );

  const budget = useMemo(() => {
    const y = now.getFullYear();
    const m = now.getMonth();
    const totalDays = daysInMonth(y, m);
    const daysLeft = Math.max(1, totalDays - now.getDate() + 1);
    const budgetSum = activeBudgets.reduce((s, b) => s + Number(b.amount || 0), 0);
    const monthlyTarget = Number(settings?.monthlySpendTarget) > 0 ? Number(settings.monthlySpendTarget) : 0;
    const cap = monthlyTarget > 0 ? monthlyTarget : budgetSum;
    const spent =
      monthlyTarget > 0
        ? Number(pulse.monthExpense) || 0
        : activeBudgets.reduce((s, b) => s + categorySpent(transactions, b.categoryId, y, m, fxMap), 0);
    const lv = cap > 0 ? budgetLevel(spent, cap) : { pct: 0, level: 'ok' };
    return {
      cap,
      spent,
      pct: cap > 0 ? Math.min(999, Math.round((spent / cap) * 100)) : 0,
      over: lv.level === 'over',
      daysLeft,
      safePerDay: cap > 0 ? Math.max(0, Math.round((cap - spent) / daysLeft)) : 0,
      count: activeBudgets.length,
    };
  }, [activeBudgets, activeTx, transactions, categories, fxMap, settings?.monthlySpendTarget, now, pulse.monthExpense]);

  const moneyGoals = activeLifeGoals.filter((g) => g.area === 'finance' || !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()));
  const goalCount = moneyGoals.length;
  const goalTarget = moneyGoals.reduce((s, g) => s + (Number(g.targetValue) || 0), 0);
  const goalSaved = moneyGoals.reduce((s, g) => s + (Number(g.currentValue) || 0), 0);
  const goalPct = goalTarget > 0 ? Math.min(100, Math.round((goalSaved / goalTarget) * 100)) : null;

  return (
    <div className="v17-stack" data-layer="screen/goals">
      <section aria-label="วินัยการเงิน" className="v22-hero">
        <div className="v22-podium">
          <div className="v22-side">
            <RingGauge
              size={86}
              stroke={7}
              rings={[{ tone: budget.over ? 'ruby' : 'emerald', pct: budget.pct }]}
              label={budget.cap > 0 ? `ใช้งบไป ${hide ? 'ซ่อนอยู่' : `${budget.pct}%`}` : 'ยังไม่ตั้งงบ'}
            >
              <b>{budget.cap > 0 ? `${hide ? '••' : budget.pct}%` : '–'}</b>
            </RingGauge>
            <span>{budget.cap > 0 ? 'ใช้งบไป' : 'ยังไม่ตั้งงบ'}</span>
          </div>
          <span className="isle-mini"><img className="isle-mini-land" src="/assets/ui/v35/island.webp" alt="" draggable={false} /><HoloStage icon="nav-goals-trophy" size={124} /></span>
          <div className="v22-side">
            <RingGauge
              size={86}
              stroke={7}
              rings={[{ tone: 'gold', pct: goalPct }]}
              label={goalPct === null ? 'ยังไม่มีเป้าออม' : `ออมถึงเป้าแล้ว ${hide ? 'ซ่อนอยู่' : `${goalPct}%`}`}
            >
              <b>{goalPct === null ? '–' : `${hide ? '••' : goalPct}%`}</b>
            </RingGauge>
            <span>{goalPct === null ? 'ยังไม่มีเป้า' : 'ถึงเป้าออม'}</span>
          </div>
        </div>
        <div className="emp-plaque isle-flat">
          <span className="emp-plaque-label">{streak > 0 ? 'บันทึกต่อเนื่อง' : 'เริ่มนับวันแรกวันนี้'}</span>
          <span className="emp-figure" style={{ '--n': 7 }}><b className="num">{streak} วัน</b></span>
          <span className="emp-plaque-sub">
            {streak > 0 ? 'จดวันละรายการ สถิติก็เดินต่อ' : 'บันทึกรายการแรกเพื่อเริ่มนับ'}
          </span>
        </div>
      </section>

      <section aria-label="งบเดือนนี้" className="v17-card v17-card--gold">
        <div className="v22-split v22-split--flush">
          <span>
            ใช้ได้ต่อวัน <b className="v17-amt v17-amt--inc">{hide ? '••••' : fmtTHB(pulse.safePerDay)}</b>
          </span>
          <span>
            {budget.cap > 0 ? `งบเดือนนี้ เหลือ ${budget.daysLeft} วัน` : 'งบเดือนนี้'}{' '}
            <b className={`v17-amt ${budget.over ? 'v17-amt--exp' : ''}`}>
              {budget.cap > 0 ? (hide ? '••••' : fmtTHB(budget.cap)) : 'ยังไม่ตั้ง'}
            </b>
          </span>
        </div>
        {budget.cap > 0 && (
          <>
            <div className={`v22-slider ${budget.over ? 'v22-slider--over' : ''}`} aria-hidden="true">
              <i style={{ width: `${hide ? 0 : Math.min(100, budget.pct)}%` }} />
            </div>
            <p className="v17-note">
              ใช้ไป {hide ? '••••' : fmtTHB(budget.spent)}
              {budget.count > 0 ? ` · ตั้งงบไว้ ${budget.count} หมวด` : ''}
            </p>
          </>
        )}
      </section>

      <section aria-label="เป้าหมายเงินออมและหนี้สิน">
        <div className="v17-card-head">
          <h2 className="v17-h">เป้าหมายเงินออม &amp; หนี้สิน</h2>
          <span className="v17-note">{goalCount} กองทุน</span>
        </div>
        <GoalsAndDebts />
      </section>

      <section aria-label="งบรายจ่ายรายหมวด">
        <div className="v17-card-head">
          <h2 className="v17-h">เพดานงบรายหมวด &amp; ตัดบัตรรายเดือน</h2>
        </div>
        <Budgets embedded />
      </section>
    </div>
  );
}
