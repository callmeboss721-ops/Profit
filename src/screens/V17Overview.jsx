import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { fmtTHB, fmtCurrency, shortDate } from '../lib/format';
import { computeCashflowPulse } from '../lib/cashflowPulse';
import { CategoryIcon, Menu26Icon } from '../components/ui';
import MiniIcon from '../components/MiniIcon';
import V17QuickCapture from '../components/V17QuickCapture';

const FILTERS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'income', label: '+ รายรับ' },
  { id: 'expense', label: '− รายจ่าย' },
];

export default function V17Overview({ go, openTx, openQuickAdd, openBatchSlips }) {
  const { activeTx, activeWallets, categories, settings, fxMap } = useStore();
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

  const quick = [
    { icon: 'income', label: '+ รายรับ', tone: 'inc', run: () => openQuickAdd('income') },
    { icon: 'expense', label: '− รายจ่าย', tone: 'exp', run: () => openQuickAdd('expense') },
    { icon: 'scan', label: 'สแกนสลิป', tone: '', run: () => openBatchSlips() },
    { icon: 'transfer', label: 'โอนกระเป๋า', tone: '', run: () => go('wallets') },
  ];

  return (
    <div className="v17-stack" data-layer="screen/overview">
      <section aria-label="ทางลัดด่วน" className="v17-quick">
        {quick.map((q) => (
          <button key={q.label} type="button" className={`v17-quick-btn ${q.tone ? `v17-quick-btn--${q.tone}` : ''}`} onClick={q.run}>
            <MiniIcon name={q.icon} size={19} tile tone={q.tone} />
            <span>{q.label}</span>
          </button>
        ))}
      </section>

      <section data-layer="card/safe-to-spend" aria-label="Safe-to-Spend และ Runway" className="v17-card v17-card--gold">
        <div className="v17-pulse">
          <div
            role="img"
            aria-label={`Runway ${pulse.runwayMonths.toFixed(1)} เดือน`}
            className={`v17-ring ${pulse.runwayMonths > 0 ? '' : 'v17-ring--empty'}`}
            style={
              pulse.runwayMonths > 0
                ? {
                    background: `conic-gradient(from 215deg, #3fe0ff 0deg, #44d895 ${Math.round(pulse.runwayDeg * 0.65)}deg, #d4af37 ${pulse.runwayDeg}deg, rgba(255,255,255,0.09) ${pulse.runwayDeg}deg)`,
                  }
                : undefined
            }
          >
            <div className="v17-ring-inner">
              <span className={`v17-ring-val ${pulse.runwayMonths > 0 ? '' : 'v17-ring-val--empty'}`}>
                {pulse.runwayMonths >= 24 ? '24+' : pulse.runwayMonths.toFixed(1)}
              </span>
              <span className="v17-ring-cap">เดือน RUNWAY</span>
            </div>
          </div>
          <div className="v17-pulse-main">
            <p className="v17-pulse-label">ใช้ได้อย่างปลอดภัยวันนี้ (Safe-to-Spend)</p>
            <p className={`v17-pulse-amount v17-blur ${hide ? 'is-hidden' : ''}`} aria-hidden={hide || undefined}>
              {fmtTHB(pulse.safePerDay)}
            </p>
            <p className="v17-pulse-sub">
              สภาพคล่องพร้อมใช้: <span className={`v17-blur ${hide ? 'is-hidden' : ''}`}>{fmtTHB(Math.round(pulse.liquid))}</span>
            </p>
            {pulse.assumedBurn && pulse.burn > 0 && (
              <p className="v17-pulse-assume">
                อิงสมมติฐานรายจ่าย {hide ? '••••' : fmtTHB(Math.round(pulse.burn))}/เดือน
              </p>
            )}
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            gap: 14,
            flexWrap: 'wrap',
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--line-2)',
            fontSize: '0.72rem',
            color: 'var(--text-2)',
          }}
        >
          <span>
            เดือนนี้รับ <b className={`v17-amt v17-amt--inc v17-blur ${hide ? 'is-hidden' : ''}`}>{fmtTHB(pulse.monthIncome)}</b>
          </span>
          <span>
            จ่าย <b className={`v17-amt v17-amt--exp v17-blur ${hide ? 'is-hidden' : ''}`}>{fmtTHB(pulse.monthExpense)}</b>
          </span>
        </div>
      </section>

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
                  <CategoryIcon cat={cat} transfer={isTransfer} size={38} />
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
