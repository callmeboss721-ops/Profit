import { useMemo } from 'react';
import { useStore } from '../../lib/store';
import { periodTotals } from '../../lib/calc';
import { computeCashflowPulse, expenseByCategory } from '../../lib/cashflowPulse';

/**
 * Read-only "digital twin" numbers for the Empire island zones.
 * Every value reuses the same calculations the overview (V17Overview) already shows:
 * computeCashflowPulse for income/spending/balance/safe-to-spend/runway and
 * expenseByCategory for the top spending category. Nothing here writes data.
 */
export const ZONE_HISTORY_KEY = 'os_empire_zone_history_filter';

/** Hand a one-shot filter to the Transactions screen before navigating there. */
export function requestHistoryFilter(filter) {
  try {
    if (filter) sessionStorage.setItem(ZONE_HISTORY_KEY, JSON.stringify(filter));
    else sessionStorage.removeItem(ZONE_HISTORY_KEY);
  } catch {
    /* storage unavailable: plain history */
  }
}

/** Read and clear the pending filter (called once when Transactions mounts). */
export function takeHistoryFilter() {
  try {
    const raw = sessionStorage.getItem(ZONE_HISTORY_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(ZONE_HISTORY_KEY);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function pctDelta(current, previous) {
  if (!(previous > 0)) return null;
  return ((current - previous) / previous) * 100;
}

export default function useZoneStats() {
  const { activeTx, activeWallets, categories, settings, fxMap } = useStore();
  const monthlyBudget = Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0;

  return useMemo(() => {
    const now = new Date();
    const pulse = computeCashflowPulse({ activeTx, activeWallets, fxMap, monthlyBudget, now });
    const byCat = expenseByCategory(activeTx, categories, fxMap, now);
    const top = byCat.rows[0] || null;

    const prevAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const prev = periodTotals(activeTx, 'month', prevAnchor, fxMap) || { income: 0, expense: 0 };

    return {
      hide: Boolean(settings?.hideBalance),
      bank: {
        value: pulse.monthIncome,
        delta: pctDelta(pulse.monthIncome, Number(prev.income) || 0),
        history: { type: 'income', period: 'month' },
      },
      market: {
        value: pulse.monthExpense,
        delta: pctDelta(pulse.monthExpense, Number(prev.expense) || 0),
        topCategory: top ? { id: top.categoryId, name: top.cat?.name || 'ไม่ระบุหมวด', amount: top.amount } : null,
        history: { type: 'expense', period: 'month' },
      },
      vault: {
        value: pulse.liquid,
        savedThisMonth: pulse.netThisMonth,
        history: null,
      },
      ai: {
        value: pulse.safePerDay,
        history: { period: 'day' },
      },
      perimeter: {
        value: pulse.runwayMonths,
        history: null,
      },
    };
  }, [activeTx, activeWallets, categories, fxMap, monthlyBudget, settings?.hideBalance]);
}
