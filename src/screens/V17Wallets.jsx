import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { resolveRateTHB, walletBalance, walletBalanceTHB } from '../lib/calc';
import { inferChannelFromWallet } from '../lib/channels';
import { fmtCurrency, fmtTHB, round2 } from '../lib/format';
import { GROUPS } from '../lib/logos';
import { Menu26Icon, WalletLogo, useUi } from '../components/ui';
import { WalletForm } from '../components/forms';

/* fmtCurrency/fmtTHB return absolute values — prefix the sign so debts stay unambiguous */
const signed = (n) => `${Number(n) < 0 ? '−' : ''}`;

export default function V17Wallets({ openWalletManager }) {
  const { activeWallets, activeTx, transactions, fxMap, settings, saveTransaction } = useStore();
  const { toast } = useUi();
  const hide = Boolean(settings?.hideBalance);

  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const rows = useMemo(
    () =>
      activeWallets
        .map((w) => ({
          wallet: w,
          native: walletBalance(w, transactions, null, fxMap),
          thb: walletBalanceTHB(w, transactions, fxMap),
        }))
        .sort((a, b) => b.thb - a.thb),
    [activeWallets, transactions, fxMap],
  );
  const netWorth = rows.reduce((s, r) => s + r.thb, 0);

  const from = activeWallets.find((w) => w.id === fromId) || activeWallets[0] || null;
  const to =
    activeWallets.find((w) => w.id === toId && w.id !== from?.id) ||
    activeWallets.find((w) => w.id !== from?.id) ||
    null;
  const fromBalance = from ? rows.find((r) => r.wallet.id === from.id)?.native ?? 0 : 0;

  const executeTransfer = async () => {
    if (busy || !from || !to) return;
    const amt = Number(String(amount).replace(/,/g, ''));
    if (!(amt > 0)) {
      toast('ระบุจำนวนเงินที่จะโอนย้ายก่อน');
      return;
    }
    const fromCur = (from.currency || 'THB').toUpperCase();
    const toCur = (to.currency || 'THB').toUpperCase();
    const fromRate = fromCur === 'THB' ? 1 : resolveRateTHB(fromCur, fxMap) || 1;
    const toRate = toCur === 'THB' ? 1 : resolveRateTHB(toCur, fxMap) || 1;
    const amountTHB = round2(amt * fromRate);
    const toAmount = fromCur === toCur ? amt : round2(amountTHB / toRate);
    setBusy(true);
    try {
      await saveTransaction({
        type: 'transfer',
        amount: amt,
        currency: fromCur,
        fxRate: fromRate,
        amountTHB,
        categoryId: 'transfer',
        walletId: from.id,
        toWalletId: to.id,
        toAmount,
        fee: 0,
        channel: inferChannelFromWallet(from),
        merchantCode: null,
        date: new Date().toISOString(),
        reference: '',
        note: `โอนย้าย ${from.name} → ${to.name}`,
        tags: ['โอนย้าย'],
        counterpartyName: null,
      });
      setAmount('');
      toast(`โอน ${fmtCurrency(amt, fromCur)} จาก ${from.name} ไป ${to.name} สำเร็จ`);
    } catch (e) {
      toast(e?.message || 'โอนย้ายไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="v17-stack" data-layer="screen/wallets">
      <section aria-label="ทรัพย์สินรวมทุกกระเป๋า" className="v17-card v17-card--gold">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <p className="v17-note">ทรัพย์สินและสภาพคล่องทุกกระเป๋า</p>
            <p className={`v17-pulse-amount v17-blur ${hide ? 'is-hidden' : ''}`} style={{ margin: '4px 0 0', color: 'var(--gold-2)' }}>
              {hide ? '฿ ••••••' : `${signed(netWorth)}${fmtTHB(netWorth)}`}
            </p>
            <p className="v17-note" style={{ marginTop: 4 }}>
              {activeWallets.length} กระเป๋าทั้งหมด · {activeTx.length} รายการในสมุดบัญชี
            </p>
          </div>
          <Menu26Icon name="nav-portfolio-emerald" size={54} />
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button type="button" className="v17-btn-gold" style={{ flex: 1 }} onClick={() => setAdding(true)}>
            + เพิ่มกระเป๋า
          </button>
          {openWalletManager && (
            <button type="button" className="v17-btn-soft" onClick={openWalletManager}>
              จัดการทั้งหมด
            </button>
          )}
        </div>
      </section>

      <section data-layer="card/one-tap-transfer" aria-label="โอนย้ายเงินระหว่างกระเป๋า" className="v17-card">
        <div className="v17-card-head">
          <h2 className="v17-h">โอนย้ายเงินระหว่างกระเป๋า (1-Tap Transfer)</h2>
          <Menu26Icon name="act-transfer" size={24} />
        </div>

        {activeWallets.length < 2 ? (
          <p className="v17-note">เพิ่มกระเป๋าอย่างน้อย 2 ใบเพื่อโอนย้ายเงินระหว่างกัน</p>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="v17-kicker">จาก</span>
                <select className="v17-select" value={from?.id || ''} onChange={(e) => setFromId(e.target.value)}>
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="v17-kicker">ไป</span>
                <select className="v17-select" value={to?.id || ''} onChange={(e) => setToId(e.target.value)}>
                  {activeWallets
                    .filter((w) => w.id !== from?.id)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="v17-input"
                inputMode="decimal"
                aria-label="จำนวนเงินที่โอน"
                placeholder="จำนวนเงิน เช่น 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
              />
              <button type="button" className="v17-btn-gold" onClick={executeTransfer} disabled={busy}>
                {busy ? 'กำลังโอน…' : 'โอนทันที'}
              </button>
            </div>
            {from && (
              <p className="v17-note" style={{ marginTop: 8 }}>
                {from.name}: ใช้ได้ <b className="num">{hide ? '••••' : `${signed(fromBalance)}${fmtCurrency(fromBalance, from.currency || 'THB')}`}</b>
                {to ? ` → ปลายทาง ${to.name}` : ''}
              </p>
            )}
          </>
        )}
      </section>

      <section aria-label="กระเป๋าเงินทั้งหมด">
        <div className="v17-card-head">
          <h2 className="v17-h">กระเป๋าเงินทั้งหมด</h2>
          <span className="v17-note">{activeWallets.length} ใบ</span>
        </div>

        {rows.length === 0 ? (
          <div className="v17-card v17-empty">
            <Menu26Icon name="empty-wallets" size={112} />
            <h3 className="v17-h">ยังไม่มีกระเป๋าเงิน</h3>
            <p className="v17-note">เพิ่มบัญชีธนาคาร วอลเล็ท หรือเงินสด เพื่อเริ่มติดตามยอดเงิน</p>
            <button type="button" className="v17-btn-gold" style={{ marginTop: 6 }} onClick={() => setAdding(true)}>
              + เพิ่มกระเป๋าแรก
            </button>
          </div>
        ) : (
          <div className="v17-rows">
            {rows.map(({ wallet: w, native, thb }) => {
              const negative = native < 0;
              const groupLabel = GROUPS.find((g) => g.group === w.group)?.label || 'กระเป๋า';
              return (
                <button key={w.id} type="button" className="v17-tx" onClick={() => setEditing(w)}>
                  <WalletLogo code={w.providerCode} size={42} />
                  <span className="v17-tx-body">
                    <span className="v17-tx-title">{w.name}</span>
                    <span className="v17-tx-sub">
                      <span className="truncate">
                        {groupLabel} · {(w.currency || 'THB').toUpperCase()}
                        {w.last4 ? ` ••${w.last4}` : ''}
                      </span>
                    </span>
                  </span>
                  <span style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span className={`v17-amt v17-blur ${hide ? 'is-hidden' : ''} ${negative ? 'v17-amt--exp' : ''}`}>
                      {hide ? '••••' : `${signed(native)}${fmtCurrency(native, w.currency || 'THB')}`}
                    </span>
                    {(w.currency || 'THB').toUpperCase() !== 'THB' && (
                      <span className={`v17-tx-sub v17-blur ${hide ? 'is-hidden' : ''}`} style={{ justifyContent: 'flex-end' }}>
                        ≈ {fmtTHB(thb)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {adding && <WalletForm onClose={() => setAdding(false)} />}
      {editing && <WalletForm initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
