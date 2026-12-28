import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { resolveRateTHB, transferToAmount, walletBalance, walletBalanceTHB } from '../lib/calc';
import { inferChannelFromWallet } from '../lib/channels';
import { fmtCurrency, fmtTHB, round2 } from '../lib/format';
import { GROUPS } from '../lib/logos';
import { Menu26Icon, WalletLogo, useUi } from '../components/ui';
import MiniIcon from '../components/MiniIcon';
const WalletForm = lazy(() => import('../components/forms').then((m) => ({ default: m.WalletForm })));

/* fmtCurrency/fmtTHB return absolute values — prefix the sign so debts stay unambiguous */
const signed = (n) => `${Number(n) < 0 ? '−' : ''}`;

const GROUP_ICON = {
  bank: 'bank',
  ewallet: 'wallet',
  crypto: 'coins',
  cash: 'cash',
};

export default function V17Wallets({ openWalletManager }) {
  const { activeWallets, activeTx, transactions, fxMap, settings, saveTransaction, updateSettings } = useStore();
  const { toast } = useUi();
  const hide = Boolean(settings?.hideBalance);

  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const transferRef = useRef(null);
  const amountRef = useRef(null);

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
  const currencyCount = useMemo(
    () => new Set(activeWallets.map((w) => (w.currency || 'THB').toUpperCase())).size,
    [activeWallets],
  );

  const from = activeWallets.find((w) => w.id === fromId) || activeWallets[0] || null;
  const to =
    activeWallets.find((w) => w.id === toId && w.id !== from?.id) ||
    activeWallets.find((w) => w.id !== from?.id) ||
    null;
  const fromBalance = from ? rows.find((r) => r.wallet.id === from.id)?.native ?? 0 : 0;

  const focusTransfer = () => {
    transferRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => amountRef.current?.focus({ preventScroll: true }), 320);
  };

  const swapDirection = () => {
    if (!from || !to) return;
    setFromId(to.id);
    setToId(from.id);
  };

  const toggleHide = async () => {
    const next = !hide;
    try {
      await updateSettings({ hideBalance: next });
      toast(next ? 'ซ่อนยอดเงินทุกกระเป๋าแล้ว' : 'แสดงยอดเงินทุกกระเป๋าแล้ว');
    } catch (e) {
      toast(e?.message || 'อัปเดตการซ่อนยอดไม่สำเร็จ');
    }
  };

  const quick = [
    { key: 'add', icon: 'plus', label: 'เพิ่มกระเป๋า', tone: 'gold', run: () => setAdding(true) },
    { key: 'transfer', icon: 'transfer', label: 'โอนย้าย', tone: '', run: focusTransfer },
    { key: 'hide', icon: hide ? 'eye' : 'eyeOff', label: hide ? 'แสดงยอด' : 'ซ่อนยอด', tone: '', pressed: hide, run: toggleHide },
    openWalletManager
      ? { key: 'manage', icon: 'settings', label: 'จัดการบัญชี', tone: 'violet', run: openWalletManager }
      : null,
  ].filter(Boolean);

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
    const amountTHB = round2(amt * fromRate);
    const toAmount = transferToAmount({ amount: amt, from: fromCur, to: toCur, fxMap });
    if (!(toAmount > 0)) {
      toast(`ยังไม่มีเรท ${fromCur} → ${toCur} ตั้งเรทก่อนที่ บัญชี & ตั้งค่า`);
      return;
    }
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
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <p className="v17-note">ทรัพย์สินและสภาพคล่องทุกกระเป๋า</p>
            <p className={`v17-pulse-amount v17-blur ${hide ? 'is-hidden' : ''}`} style={{ margin: '4px 0 0', color: 'var(--gold-2)' }}>
              {hide ? '฿ ••••••' : `${signed(netWorth)}${fmtTHB(netWorth)}`}
            </p>
          </div>
          <MiniIcon name="wallet" size={26} tile tone="gold" className="v18-mini-tile--lg" />
        </div>
        <div className="v18-mini-stats">
          <span className="v18-mini-stat">
            <MiniIcon name="wallet" size={15} tile className="v18-mini-tile--sm" />
            <span>
              <b className="num">{activeWallets.length}</b> กระเป๋า
            </span>
          </span>
          <span className="v18-mini-stat">
            <MiniIcon name="globe" size={15} tile tone="gold" className="v18-mini-tile--sm" />
            <span>
              <b className="num">{currencyCount}</b> สกุลเงิน
            </span>
          </span>
          <span className="v18-mini-stat">
            <MiniIcon name="receipt" size={15} tile tone="inc" className="v18-mini-tile--sm" />
            <span>
              <b className="num">{activeTx.length}</b> รายการ
            </span>
          </span>
        </div>
      </section>

      <section aria-label="ทางลัดกระเป๋า" className="v17-quick" style={quick.length < 4 ? { gridTemplateColumns: `repeat(${quick.length}, 1fr)` } : undefined}>
        {quick.map((q) => (
          <button
            key={q.key}
            type="button"
            className="v17-quick-btn"
            aria-pressed={q.pressed === undefined ? undefined : q.pressed}
            onClick={q.run}
          >
            <MiniIcon name={q.icon} size={19} tile tone={q.tone} />
            <span>{q.label}</span>
          </button>
        ))}
      </section>

      <section
        ref={transferRef}
        data-layer="card/one-tap-transfer"
        aria-label="โอนย้ายเงินระหว่างกระเป๋า"
        className="v17-card"
        style={{ scrollMarginTop: 84 }}
      >
        <div className="v17-card-head">
          <h2 className="v17-h">โอนย้ายเงินระหว่างกระเป๋า (1-Tap Transfer)</h2>
          <MiniIcon name="transfer" size={19} tile />
        </div>

        {activeWallets.length < 2 ? (
          <p className="v17-note">เพิ่มกระเป๋าอย่างน้อย 2 ใบเพื่อโอนย้ายเงินระหว่างกัน</p>
        ) : (
          <>
            <div className="v18-transfer-grid">
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="v17-kicker v18-kicker-ic">
                  <MiniIcon name="upRight" size={13} strokeWidth={2.4} />
                  จาก
                </span>
                <select className="v17-select" value={from?.id || ''} onChange={(e) => setFromId(e.target.value)}>
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="v18-swap" onClick={swapDirection} aria-label="สลับกระเป๋าต้นทางและปลายทาง">
                <MiniIcon name="exchange" size={16} strokeWidth={2.4} />
              </button>
              <label style={{ display: 'grid', gap: 4 }}>
                <span className="v17-kicker v18-kicker-ic">
                  <MiniIcon name="downLeft" size={13} strokeWidth={2.4} />
                  ไป
                </span>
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
                ref={amountRef}
                className="v17-input"
                inputMode="decimal"
                aria-label="จำนวนเงินที่โอน"
                placeholder="จำนวนเงิน เช่น 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
              />
              <button type="button" className="v17-btn-gold" onClick={executeTransfer} disabled={busy}>
                <MiniIcon name="transfer" size={16} strokeWidth={2.4} />
                {busy ? 'กำลังโอน…' : 'โอนทันที'}
              </button>
            </div>
            {from && (
              <p className="v17-note v18-note-ic" style={{ marginTop: 8 }}>
                <MiniIcon name="wallet" size={14} strokeWidth={2.2} />
                <span>
                  {from.name}: ใช้ได้{' '}
                  <b className="num">{hide ? '••••' : `${signed(fromBalance)}${fmtCurrency(fromBalance, from.currency || 'THB')}`}</b>
                  {to ? ` → ปลายทาง ${to.name}` : ''}
                </span>
              </p>
            )}
          </>
        )}
      </section>

      <section aria-label="กระเป๋าเงินทั้งหมด">
        <div className="v17-card-head">
          <h2 className="v17-h">กระเป๋าเงินทั้งหมด</h2>
          <span className="v18-count-chip">
            <MiniIcon name="wallet" size={13} strokeWidth={2.4} />
            {activeWallets.length} ใบ
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="v17-card v17-empty">
            <Menu26Icon name="empty-wallets" size={112} />
            <h3 className="v17-h">ยังไม่มีกระเป๋าเงิน</h3>
            <p className="v17-note">เพิ่มบัญชีธนาคาร วอลเล็ท หรือเงินสด เพื่อเริ่มติดตามยอดเงิน</p>
            <button type="button" className="v17-btn-gold" style={{ marginTop: 6 }} onClick={() => setAdding(true)}>
              <MiniIcon name="plus" size={16} strokeWidth={2.4} />
              เพิ่มกระเป๋าแรก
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
                      <MiniIcon
                        name={GROUP_ICON[w.group] || 'wallet'}
                        size={14}
                        strokeWidth={2.2}
                        className="v18-inline-ic"
                      />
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

      <Suspense fallback={null}>
        {adding && <WalletForm onClose={() => setAdding(false)} />}
        {editing && <WalletForm initial={editing} onClose={() => setEditing(null)} />}
      </Suspense>
    </div>
  );
}
