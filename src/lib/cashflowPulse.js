import { periodTotals, scopeBalance, signed } from './calc';

const FALLBACK_CADENCE_DAYS = 14.5;

function localDayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Shared CFO pulse used by the v17 flagship screens:
 * liquid assets, monthly burn (budget-aware), runway months and today's Safe-to-Spend.
 * Spending today lowers Safe-to-Spend, and it never exceeds the money actually available.
 */
export function computeCashflowPulse({ activeTx = [], activeWallets = [], fxMap = {}, monthlyBudget = 0, now = new Date() } = {}) {
  const liquid = Math.max(0, Number(scopeBalance(activeWallets, activeTx, null, fxMap) || 0));
  const totals = periodTotals(activeTx, 'month', now, fxMap) || { income: 0, expense: 0 };
  const monthExpense = Math.max(0, Number(totals.expense) || 0);
  const monthIncome = Math.max(0, Number(totals.income) || 0);

  const todayKey = now.toDateString();
  const spentToday = activeTx.reduce((acc, tx) => {
    if (!tx || tx.type !== 'expense' || !tx.date) return acc;
    if (new Date(tx.date).toDateString() !== todayKey) return acc;
    const amt = Number(tx.amountTHB ?? tx.amount ?? 0);
    return acc + (Number.isFinite(amt) ? amt : 0);
  }, 0);

  const budget = Number(monthlyBudget) || 0;
  const burn =
    budget > 0
      ? Math.max(budget, monthExpense)
      : Math.max(monthExpense, Math.min(90000, Math.max(15000, liquid / FALLBACK_CADENCE_DAYS)));
  const runwayMonths = burn > 0 ? liquid / burn : 12;
  const dailyAllowance = burn / 30;
  const daysLeftInMonth = Math.max(1, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1);
  const plannedPerDay =
    budget > 0
      ? Math.max(0, Math.round((budget - monthExpense) / daysLeftInMonth))
      : Math.max(0, Math.round(dailyAllowance - spentToday));
  const safePerDay = Math.min(plannedPerDay, Math.floor(liquid));
  const runwayDeg = Math.round(Math.max(18, Math.min(360, (Math.min(runwayMonths, 18) / 18) * 360)));

  return {
    liquid,
    monthExpense,
    monthIncome,
    netThisMonth: monthIncome - monthExpense,
    spentToday,
    burn,
    dailyAllowance,
    runwayMonths,
    safePerDay,
    runwayDeg,
    monthlyBudget: budget,
    assumedBurn: budget <= 0,
  };
}

/**
 * Consecutive days (ending today, or yesterday while today is still unlogged)
 * that have at least one recorded transaction — the "วินัยการเงินต่อเนื่อง" streak.
 */
export function spendingStreak(activeTx = [], now = new Date()) {
  const days = new Set();
  for (const tx of activeTx) {
    if (!tx?.date || tx.deletedAt) continue;
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime())) continue;
    days.add(localDayKey(d));
  }
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Expense totals per category for a period, largest first. */
export function expenseByCategory(activeTx = [], categories = [], fxMap = {}, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const map = new Map();
  let total = 0;
  for (const tx of activeTx) {
    if (!tx || tx.type !== 'expense' || !tx.date || tx.deletedAt) continue;
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== m) continue;
    const amt = Number(tx.amountTHB ?? tx.amount ?? 0);
    if (!Number.isFinite(amt) || amt <= 0) continue;
    const key = tx.categoryId || '__none__';
    map.set(key, (map.get(key) || 0) + amt);
    total += amt;
  }
  const rows = [...map.entries()]
    .map(([categoryId, amount]) => ({
      categoryId,
      amount,
      cat: categories.find((c) => c.id === categoryId) || null,
      share: total > 0 ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
  return { total, rows };
}

/**
 * End-of-day balance for the last `days` days, oldest first, walked back from the
 * current balance. Transfers between wallets only count by their fee.
 */
export function balanceTrend({ activeTx = [], activeWallets = [], fxMap = {}, balance = 0, days = 14, now = new Date() } = {}) {
  const live = new Set(activeWallets.map((w) => w.id));
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const deltas = new Array(days).fill(0);
  for (const tx of activeTx) {
    if (!tx?.date || tx.deletedAt || !live.has(tx.walletId)) continue;
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime())) continue;
    const ago = Math.round((startOfToday - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (ago < days) deltas[Math.max(0, ago)] += signed(tx, fxMap);
  }
  const out = [];
  let running = Number(balance) || 0;
  for (let ago = 0; ago < days; ago += 1) {
    out.unshift(running);
    running -= deltas[ago];
  }
  return out;
}

/** Per-day expense total and "has any entry" flag for the last `days` days, oldest first. */
export function dailyActivity({ activeTx = [], days = 7, now = new Date() } = {}) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const spend = new Array(days).fill(0);
  const logged = new Array(days).fill(false);
  for (const tx of activeTx) {
    if (!tx?.date || tx.deletedAt) continue;
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime())) continue;
    const ago = Math.round((startOfToday - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (ago < 0 || ago >= days) continue;
    logged[days - 1 - ago] = true;
    const amt = Number(tx.amountTHB ?? tx.amount ?? 0);
    if (tx.type === 'expense' && Number.isFinite(amt)) spend[days - 1 - ago] += amt;
  }
  return { spend, logged };
}
