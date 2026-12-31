import { useMemo } from 'react';
import { useStore } from './store';
import { computeCashflowPulse, expenseByCategory } from './cashflowPulse';
import { scopeBalance, walletBalanceTHB } from './calc';
import { fmtTHB } from './format';

const moneyGoal = (g) => !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim());

/** What a picture shows, from the person's own records. Tappable items carry { label, text }. */
export function useSceneInput(variant) {
  const s = useStore();
  const data = useMemo(() => {
    if (variant === 'city') {
      const pulse = computeCashflowPulse({
        activeTx: s.activeTx,
        activeWallets: s.activeWallets,
        fxMap: s.fxMap,
        monthlyBudget: Number(s.settings?.monthlySpendTarget) || Number(s.settings?.monthlyBudget) || 0,
      });
      const { rows = [] } = expenseByCategory(s.activeTx, s.categories, s.fxMap);
      const spent = rows.reduce((a, r) => a + r.amount, 0) || 1;
      return {
        core: { label: 'ใช้ได้วันนี้', text: fmtTHB(pulse.safePerDay) },
        towers: rows.slice(0, 6).map((r, i) => ({
          id: r.categoryId,
          label: `${r.cat?.name || 'ไม่ระบุหมวด'} เดือนนี้`,
          text: fmtTHB(r.amount),
          value: r.amount,
          share: r.amount / spent,
        })),
      };
    }
    if (variant === 'vault') {
      return {
        core: { label: 'เงินรวมทุกกระเป๋า', text: fmtTHB(scopeBalance(s.activeWallets, s.activeTx, null, s.fxMap)) },
        wallets: s.activeWallets
          .map((w) => {
            const value = walletBalanceTHB(w, s.activeTx, s.fxMap);
            return { id: w.id, label: w.name, text: fmtTHB(value), value };
          })
          .sort((a, b) => b.value - a.value),
      };
    }
    if (variant === 'crystal') {
      const list = s.activeLifeGoals.filter(moneyGoal);
      const saved = list.reduce((a, g) => a + (Number(g.currentValue) || 0), 0);
      const goal = list.reduce((a, g) => a + (Number(g.targetValue) || 0), 0);
      const pct = goal > 0 ? Math.min(1, saved / goal) : 0;
      return {
        pct,
        target: { label: 'เป้าออมรวม', text: goal > 0 ? fmtTHB(goal) : '–' },
        core: { label: goal > 0 ? `ออมถึงเป้าแล้ว ${Math.round(pct * 100)}%` : 'ยังไม่ได้ตั้งเป้าออม', text: goal > 0 ? fmtTHB(saved) : '–' },
      };
    }
    const count = (n, unit) => `${n.toLocaleString('en-US')} ${unit}`;
    return {
      core: { label: 'ข้อมูลที่ AI ใช้คิด', text: count(s.activeTx.length, 'รายการ') },
      wallets: { label: 'กระเป๋าที่ใช้งาน', text: count(s.activeWallets.length, 'ใบ') },
      goals: { label: 'เป้าหมายการออม', text: count(s.activeLifeGoals.length, 'เป้าหมาย') },
    };
  }, [variant, s.activeTx, s.activeWallets, s.activeLifeGoals, s.categories, s.fxMap, s.settings]);
  return { data, hide: Boolean(s.settings?.hideBalance) };
}
