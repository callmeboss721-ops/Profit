import { useEffect, useRef } from 'react';
import { useStore } from '../../lib/store';
import { computeCashflowPulse } from '../../lib/cashflowPulse';
import { emitEmpireFx } from './empireFxBus';

/*
 * Danger thresholds the app already uses (src/lib/cfoQA.js):
 * - runway under 3 months: "ควรมีเงินสำรองอย่างน้อย 3 เดือน" and counted as a watch point
 * - safe-to-spend today at or below 0: "วันนี้เต็มวงเงินแล้ว"
 */
export const RUNWAY_DANGER_MONTHS = 3;

function goalDone(g) {
  const target = Number(g?.targetValue) || 0;
  return target > 0 && (Number(g?.currentValue) || 0) >= target;
}

function snapshot(store) {
  const { activeTx = [], activeWallets = [], activeLifeGoals = [], settings = {}, fxMap = {} } = store;
  const monthlyBudget = Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0;
  const pulse = computeCashflowPulse({ activeTx, activeWallets, fxMap, monthlyBudget, now: new Date() });
  const tx = new Map();
  for (const t of activeTx) if (t && t.id != null) tx.set(t.id, t.type);
  const goals = new Map();
  for (const g of activeLifeGoals) if (g && g.id != null) goals.set(g.id, goalDone(g));
  const danger = (pulse.runwayMonths < RUNWAY_DANGER_MONTHS) || (monthlyBudget > 0 && pulse.safePerDay <= 0);
  return { tx, goals, danger };
}

/**
 * Watches store changes (read-only) and plays the matching Empire effect:
 * a new income -> deposit, a new expense -> withdraw, a goal crossing 100% -> goal,
 * runway / safe-per-day crossing into danger -> warning. Nothing is written anywhere.
 */
export default function EmpireFxWatcher() {
  const store = useStore();
  const prevRef = useRef(null);
  const { ready, activeTx, activeWallets, activeLifeGoals, settings, fxMap } = store;

  useEffect(() => {
    if (!ready) return;
    const next = snapshot({ activeTx, activeWallets, activeLifeGoals, settings, fxMap });
    const prev = prevRef.current;
    prevRef.current = next;
    if (!prev) return; // first loaded state is the baseline

    let income = false;
    let expense = false;
    for (const [id, type] of next.tx) {
      if (prev.tx.has(id)) continue;
      if (type === 'income') income = true;
      else if (type === 'expense') expense = true;
    }
    let goal = false;
    for (const [id, done] of next.goals) {
      if (done && prev.goals.get(id) !== true) goal = true;
    }
    const warning = next.danger && !prev.danger;

    // One effect at a time; celebrate the best news first, then warn.
    if (goal) emitEmpireFx('goal');
    else if (income) emitEmpireFx('deposit');
    else if (expense) emitEmpireFx('withdraw');
    if (warning && !goal) emitEmpireFx('warning');
  }, [ready, activeTx, activeWallets, activeLifeGoals, settings, fxMap]);

  return null;
}
