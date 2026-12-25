import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { budgetLevel, categorySpent } from '../lib/calc';
import { computeCashflowPulse, expenseByCategory } from '../lib/cashflowPulse';
import { fmtTHB } from '../lib/format';
import { CE_CANONICAL_ASSETS } from '../lib/asset-map';
import { Menu26Icon } from '../components/ui';
import { CeLoadingCircle } from '../components/CeLoadingCircles';

const TOPICS = [
  { id: 'runway', label: 'วิเคราะห์ Runway ล่าสุด', icon: 'stat-cashflow-bars' },
  { id: 'leak', label: 'ตรวจจุดเงินรั่ว / Subscription', icon: 'act-search' },
  { id: 'weekly', label: 'สรุปผู้บริหาร 7 วันล่าสุด', icon: 'badge-sovereign-crest' },
];

function buildAssetGroups() {
  const groups = new Map();
  for (const [, path] of Object.entries(CE_CANONICAL_ASSETS)) {
    const parts = path.split('/');
    const group = parts[3] || 'ui';
    const file = parts[4] || path;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(file);
  }
  return [...groups.entries()].map(([group, files]) => ({ group, files })).sort((a, b) => b.files.length - a.files.length);
}

export default function V17AiCfo({ openCloudHub }) {
  const { activeTx, activeWallets, activeBudgets, activeRecurring, activeLifeGoals, categories, transactions, fxMap, settings } = useStore();
  const hide = Boolean(settings?.hideBalance);
  const now = useMemo(() => new Date(), []);

  const [topic, setTopic] = useState('runway');
  const [thinking, setThinking] = useState(null);
  const [showAssets, setShowAssets] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const ask = (id) => {
    if (thinking) return;
    setThinking(id);
    clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setTopic(id);
      setThinking(null);
    }, 650);
  };

  const pulse = useMemo(
    () =>
      computeCashflowPulse({
        activeTx,
        activeWallets,
        fxMap,
        monthlyBudget: Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0,
        now,
      }),
    [activeTx, activeWallets, fxMap, settings?.monthlySpendTarget, settings?.monthlyBudget, now],
  );

  const byCat = useMemo(() => expenseByCategory(activeTx, categories, fxMap, now), [activeTx, categories, fxMap, now]);

  const budgetsNearCap = useMemo(() => {
    const y = now.getFullYear();
    const m = now.getMonth();
    return activeBudgets
      .map((b) => {
        const cat = categories.find((c) => c.id === b.categoryId);
        const spent = categorySpent(transactions, b.categoryId, y, m, fxMap);
        const lv = budgetLevel(spent, b.amount);
        return { title: cat?.name || 'หมวด', spent, amount: b.amount, pct: lv.pct, level: lv.level };
      })
      .filter((b) => b.amount > 0 && b.pct >= 80)
      .sort((a, b) => b.pct - a.pct);
  }, [activeBudgets, categories, transactions, fxMap, now]);

  const week = useMemo(() => {
    const cutoff = now.getTime() - 7 * 86400000;
    const inWeek = activeTx.filter((t) => {
      const d = new Date(t.date).getTime();
      return Number.isFinite(d) && d >= cutoff;
    });
    let income = 0;
    let expense = 0;
    const map = new Map();
    for (const t of inWeek) {
      const amt = Number(t.amountTHB ?? t.amount ?? 0);
      if (!Number.isFinite(amt)) continue;
      if (t.type === 'income') income += amt;
      else if (t.type === 'expense') {
        expense += amt;
        const k = t.categoryId || '__none__';
        map.set(k, (map.get(k) || 0) + amt);
      }
    }
    const top = [...map.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      count: inWeek.length,
      income,
      expense,
      net: income - expense,
      topCat: top ? categories.find((c) => c.id === top[0])?.name || 'อื่น ๆ' : null,
      topAmt: top ? top[1] : 0,
    };
  }, [activeTx, categories, now]);

  const recurringMonthly = useMemo(() => {
    let total = 0;
    let count = 0;
    for (const r of activeRecurring) {
      if (r.type !== 'expense') continue;
      const amt = Number(r.amount) || 0;
      if (amt <= 0) continue;
      count += 1;
      const days = r.frequency === 'weekly' ? 7 : r.frequency === 'yearly' ? 365 : 30;
      total += (amt * 30) / days;
    }
    return { count, monthly: Math.round(total) };
  }, [activeRecurring]);

  const reply = useMemo(() => {
    const bal = (v) => (hide ? '••••' : v);
    if (topic === 'leak') {
      const top3 = byCat.rows.slice(0, 3);
      const lines = [];
      lines.push(`ตรวจรายจ่ายเดือนนี้รวม ${fmtTHB(byCat.total)} จาก ${byCat.rows.length} หมวด`);
      if (top3.length) {
        lines.push(
          `หมวดที่ใช้มากที่สุด: ${top3
            .map((r) => `${r.cat?.name || 'อื่น ๆ'} ${fmtTHB(r.amount)} (${Math.round(r.share * 100)}%)`)
            .join(' · ')}`,
        );
      } else {
        lines.push('ยังไม่มีรายจ่ายเดือนนี้ให้ตรวจสอบ');
      }
      if (recurringMonthly.count > 0) {
        lines.push(
          `ตัดบัตร/รายการประจำ ${recurringMonthly.count} รายการ ประมาณ ${fmtTHB(recurringMonthly.monthly)} ต่อเดือน — รวมรอบบิลไว้ใบเดียวจะตรวจยอดง่ายขึ้น`,
        );
      }
      if (budgetsNearCap.length) {
        lines.push(
          `งบที่ใกล้เต็ม: ${budgetsNearCap
            .slice(0, 3)
            .map((b) => `${b.title} ${b.level === 'over' ? 'เกินงบแล้ว' : `${Math.round(b.pct)}%`}`)
            .join(' · ')}`,
        );
      }
      return lines.join('\n');
    }

    if (topic === 'weekly') {
      const lines = [];
      lines.push(`สรุปผู้บริหาร 7 วันล่าสุด: บันทึก ${week.count} รายการ`);
      lines.push(`รับเข้า ${fmtTHB(week.income)} · จ่ายออก ${fmtTHB(week.expense)} · สุทธิ ${week.net >= 0 ? '+' : '−'}${fmtTHB(Math.abs(week.net))}`);
      if (week.topCat) lines.push(`หมวดใช้จ่ายสูงสุด: ${week.topCat} ${fmtTHB(week.topAmt)}`);
      lines.push(
        week.net >= 0
          ? `กระแสเงินสดเป็นบวก — แนะนำกันเข้าสำรองฉุกเฉินหรือเป้าหมายออมก่อนใช้จ่ายอื่น`
          : `กระแสเงินสดติดลบ — ตรวจรายจ่ายไม่จำเป็นในหมวด ${week.topCat || 'ที่ใช้สูงสุด'} ก่อน`,
      );
      return lines.join('\n');
    }

    const months = pulse.runwayMonths >= 24 ? '24+' : pulse.runwayMonths.toFixed(1);
    const lines = [];
    lines.push(`สภาพคล่องพร้อมใช้ปัจจุบัน ${bal(fmtTHB(Math.round(pulse.liquid)))} คิดเป็น Runway ${months} เดือน`);
    lines.push(`สมมติฐานรายจ่าย ${bal(fmtTHB(Math.round(pulse.burn)))} ต่อเดือน · วันนี้ใช้ได้ปลอดภัย ${bal(fmtTHB(pulse.safePerDay))} (ใช้ไปแล้ว ${bal(fmtTHB(Math.round(pulse.spentToday)))})`);
    lines.push(
      `เดือนนี้รับ ${bal(fmtTHB(pulse.monthIncome))} จ่าย ${bal(fmtTHB(pulse.monthExpense))} สุทธิ ${
        pulse.netThisMonth >= 0 ? '+' : '−'
      }${bal(fmtTHB(Math.abs(pulse.netThisMonth)))}`,
    );
    lines.push(
      pulse.runwayMonths >= 6
        ? 'สถานะ: อยู่ในเกณฑ์ปลอดภัยสูง — รักษาเพดาน Safe-to-Spend รายวันต่อไป'
        : pulse.runwayMonths >= 3
          ? 'สถานะ: พอใช้ แต่ควรเพิ่มเงินสำรองฉุกเฉินก่อนรายจ่ายก้อนใหญ่'
          : 'สถานะ: ควรระวัง — ลดรายจ่ายไม่จำเป็นและเพิ่มสภาพคล่องโดยเร็ว',
    );
    return lines.join('\n');
  }, [topic, hide, byCat, recurringMonthly, budgetsNearCap, week, pulse]);

  const assetGroups = useMemo(() => buildAssetGroups(), []);
  const assetTotal = assetGroups.reduce((s, g) => s + g.files.length, 0);

  const signals = [
    { label: 'กระเป๋าเงินที่ใช้งาน', value: `${activeWallets.length} ใบ`, icon: 'nav-portfolio-emerald' },
    { label: 'รายการในสมุดบัญชี', value: `${activeTx.length} รายการ`, icon: 'nav-overview-chart' },
    { label: 'งบรายหมวดที่ตั้งไว้', value: `${activeBudgets.length} หมวด`, icon: 'act-budget-target' },
    { label: 'รายการประจำ (รายเดือน)', value: `${recurringMonthly.count} รายการ`, icon: 'cat-subscription-repeat' },
    { label: 'เป้าหมายการออม', value: `${activeLifeGoals.length} เป้าหมาย`, icon: 'nav-goals-trophy' },
  ];

  return (
    <div className="v17-stack" data-layer="screen/ai-cfo">
      <section aria-label="CE Personal CFO Agent" className="v17-card v17-card--gold">
        <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <Menu26Icon name="nav-ai-robot" size={56} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="v17-h" style={{ fontSize: '0.95rem' }}>
              CE Personal CFO Agent
            </h2>
            <p className="v17-note" style={{ marginTop: 2 }}>
              วิเคราะห์สภาพคล่อง บิลประจำ และจุดเงินรั่วไหลจากข้อมูลจริงแบบเรียลไทม์
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="v17-btn-cyan"
              aria-pressed={topic === t.id}
              disabled={Boolean(thinking)}
              onClick={() => ask(t.id)}
            >
              <Menu26Icon name={t.icon} size={20} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="v17-ai-reply" role="status" aria-live="polite" aria-busy={Boolean(thinking)}>
          {thinking ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <CeLoadingCircle tier="medium" size={26} />
              <span>AI CFO กำลังคำนวณจากรายการล่าสุด…</span>
            </span>
          ) : (
            reply
          )}
        </div>

        {openCloudHub && (
          <button type="button" className="v17-link" style={{ marginTop: 10 }} onClick={openCloudHub}>
            <Menu26Icon name="act-cloud-sync" size={18} />
            <span>เชื่อม AI คลาวด์สำหรับคำถามเชิงลึก</span>
          </button>
        )}
      </section>

      <section aria-label="ข้อมูลที่ CFO ใช้วิเคราะห์" className="v17-card">
        <div className="v17-card-head">
          <h2 className="v17-h">ข้อมูลจริงที่ CFO ใช้วิเคราะห์</h2>
          <span className="v17-note">อัปเดตอัตโนมัติ</span>
        </div>
        <div>
          {signals.map((s) => (
            <div key={s.label} className="v17-signal">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-2)' }}>
                <Menu26Icon name={s.icon} size={22} />
                {s.label}
              </span>
              <b>{s.value}</b>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="คลังไอคอนมาตรฐาน v17" className="v17-card">
        <button
          type="button"
          className="v17-card-head"
          style={{ width: '100%', marginBottom: showAssets ? 10 : 0, textAlign: 'left' }}
          aria-expanded={showAssets}
          onClick={() => setShowAssets((v) => !v)}
        >
          <h2 className="v17-h">
            คลังไอคอนมาตรฐาน v17 ({assetTotal} ไฟล์ · {assetGroups.length} กลุ่ม · 0 ไฟล์ซ้ำ)
          </h2>
          <span className="v17-note">{showAssets ? 'ซ่อน' : 'ดูรายการ'}</span>
        </button>
        {showAssets && (
          <div>
            {assetGroups.map((g) => (
              <div key={g.group} className="v17-asset-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: '0.76rem', color: 'var(--cyan)' }}>/assets/ui/{g.group}/</strong>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--income)' }}>{g.files.length} ไฟล์</span>
                </div>
                <p className="v17-note" style={{ marginTop: 3, fontSize: '0.66rem' }}>
                  {g.files.slice(0, 5).join(', ')}
                  {g.files.length > 5 ? ` +${g.files.length - 5} ไฟล์` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
