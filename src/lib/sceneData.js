import { useMemo } from 'react';
import { useStore } from './store';
import { computeCashflowPulse, expenseByCategory } from './cashflowPulse';
import { scopeBalance, walletBalanceTHB } from './calc';
import { fmtTHB } from './format';

const TINTS = ['#35d0f5', '#3fdc97', '#f2c14e', '#f47a9c', '#a78bfa', '#ff9d5c'];
const tint = (color, i) => (/^#[0-9a-f]{6}$/i.test(color || '') ? color : TINTS[i % TINTS.length]);
const moneyGoal = (g) => !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim());

/** What a 3D scene draws, from the person's own records. Tappable items carry { label, text }. */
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
        entries: s.activeTx.length,
        core: { label: 'ใช้ได้วันนี้', text: fmtTHB(pulse.safePerDay) },
        towers: rows.slice(0, 6).map((r, i) => ({
          label: `${r.cat?.name || 'ไม่ระบุหมวด'} เดือนนี้`,
          text: fmtTHB(r.amount),
          value: r.amount,
          share: r.amount / spent,
          color: tint(r.cat?.color, i),
        })),
      };
    }
    if (variant === 'graph') {
      const now = new Date();
      const n = Math.max(2, now.getDate());
      const inBy = Array(n).fill(0);
      const outBy = Array(n).fill(0);
      for (const tx of s.activeTx) {
        const at = new Date(tx.date);
        if (at.getMonth() !== now.getMonth() || at.getFullYear() !== now.getFullYear() || at.getDate() > n) continue;
        const amount = Number(tx.amountTHB ?? tx.amount) || 0;
        if (tx.type === 'income') inBy[at.getDate() - 1] += amount;
        else if (tx.type === 'expense') outBy[at.getDate() - 1] += amount;
      }
      const running = (list) => list.reduce((acc, v) => [...acc, (acc[acc.length - 1] || 0) + v], []);
      const income = running(inBy);
      const expense = running(outBy);
      const { rows = [] } = expenseByCategory(s.activeTx, s.categories, s.fxMap);
      const spent = rows.reduce((a, r) => a + r.amount, 0) || 1;
      // The last two weeks of the month so far, one column a day.
      const from = Math.max(0, n - 14);
      return {
        income,
        expense,
        inInfo: { label: 'รับเข้าเดือนนี้', text: fmtTHB(income[n - 1]) },
        outInfo: { label: 'จ่ายออกเดือนนี้', text: fmtTHB(expense[n - 1]) },
        days: outBy.slice(from).map((v, i) => ({ label: `จ่ายวันที่ ${from + i + 1}`, text: fmtTHB(v), value: v })),
        shares: rows.slice(0, 3).map((r, i) => ({
          label: r.cat?.name || 'ไม่ระบุหมวด',
          text: fmtTHB(r.amount),
          share: r.amount / spent,
          color: tint(r.cat?.color, i),
        })),
      };
    }
    if (variant === 'vault') {
      return {
        core: { label: 'เงินรวมทุกกระเป๋า', text: fmtTHB(scopeBalance(s.activeWallets, s.activeTx, null, s.fxMap)) },
        wallets: s.activeWallets
          .map((w, i) => {
            const value = walletBalanceTHB(w, s.activeTx, s.fxMap);
            return { label: w.name, text: fmtTHB(value), value, color: tint(w.color, i) };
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
        core: { label: goal > 0 ? `ออมถึงเป้าแล้ว ${Math.round(pct * 100)}%` : 'ยังไม่ได้ตั้งเป้าออม', text: goal > 0 ? fmtTHB(saved) : '–' },
      };
    }
    return { core: { label: 'ข้อมูลที่ AI ใช้คิด', text: `${s.activeTx.length.toLocaleString('en-US')} รายการ` } };
  }, [variant, s.activeTx, s.activeWallets, s.activeLifeGoals, s.categories, s.fxMap, s.settings]);
  return { data, hide: Boolean(s.settings?.hideBalance) };
}
