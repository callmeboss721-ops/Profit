import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { budgetLevel, categorySpent } from '../lib/calc';
import { computeCashflowPulse, spendingStreak } from '../lib/cashflowPulse';
import { daysInMonth, fmtTHB } from '../lib/format';
import { Menu26Icon } from '../components/ui';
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

  const goalCount = activeLifeGoals.filter((g) => g.area === 'finance' || !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim())).length;

  return (
    <div className="v17-stack" data-layer="screen/goals">
      <section aria-label="วินัยการเงิน" className="v17-card v17-card--gold">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Menu26Icon name="badge-streak-flame" size={56} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="v17-h" style={{ fontSize: '0.95rem' }}>
              {streak > 0 ? `วินัยการเงินต่อเนื่อง ${streak} วัน` : 'เริ่มสร้างวินัยการเงินวันนี้'}
            </h2>
            <p className="v17-note" style={{ marginTop: 3 }}>
              {streak > 0
                ? 'บันทึกรายการต่อเนื่องทุกวัน — ระบบคุม Safe-to-Spend ให้อัตโนมัติ'
                : 'บันทึกรายการแรกวันนี้ แล้วสถิติต่อเนื่องจะเริ่มนับให้ทันที'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <div style={{ flex: 1, padding: '10px 12px', borderRadius: 14, background: 'rgba(6,16,32,0.45)', border: '1px solid var(--line-2)' }}>
            <p className="v17-kicker">ใช้ได้/day วันนี้</p>
            <p className="v17-num-md num" style={{ margin: '3px 0 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--income)' }}>
              {fmtTHB(pulse.safePerDay)}
            </p>
          </div>
          <div style={{ flex: 1, padding: '10px 12px', borderRadius: 14, background: 'rgba(6,16,32,0.45)', border: '1px solid var(--line-2)' }}>
            <p className="v17-kicker">{budget.cap > 0 ? `งบเดือนนี้ · เหลือ ${budget.daysLeft} วัน` : 'งบเดือนนี้'}</p>
            <p
              className={budget.cap > 0 ? 'num' : ''}
              style={{ margin: '3px 0 0', fontSize: '1.05rem', fontWeight: 800, color: budget.over ? 'var(--expense)' : 'var(--gold-2)' }}
            >
              {budget.cap > 0 ? `${hide ? '••' : budget.pct}%` : 'ยังไม่ตั้ง'}
            </p>
            {budget.cap > 0 && (
              <div className="v17-prog" aria-hidden="true" style={{ marginTop: 6 }}>
                <i
                  style={{
                    width: `${Math.min(100, budget.pct)}%`,
                    background: budget.over ? 'var(--expense)' : 'var(--gold)',
                  }}
                />
              </div>
            )}
          </div>
        </div>
        {budget.cap > 0 && (
          <p className="v17-note" style={{ marginTop: 9 }}>
            ใช้ไป {hide ? '••••' : fmtTHB(budget.spent)} จากงบ {hide ? '••••' : fmtTHB(budget.cap)} · {budget.count} หมวด
          </p>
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
