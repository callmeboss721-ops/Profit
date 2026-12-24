import { useMemo, useState } from 'react';
import { Plus, Landmark, Banknote, Smartphone, Bitcoin, Pencil, Wallet } from 'lucide-react';
import { useStore } from '../../lib/store';
import { walletBalance, walletBalanceTHB } from '../../lib/calc';
import { fmtBase, fmtNative, normalizeBase } from '../../lib/money';
import { WalletForm } from '../../components/forms';
import OrbIcon from '../../components/orbit/OrbIcon';

const GROUPS = [
  { id: 'cash', label: 'เงินสด', tone: 'emerald', icon: Banknote, color: '#4FE0A4' },
  { id: 'bank', label: 'บัญชีธนาคาร', tone: 'cobalt', icon: Landmark, color: '#7AA2FF' },
  { id: 'ewallet', label: 'กระเป๋าเงินดิจิทัล', tone: 'violet', icon: Smartphone, color: '#B896FF' },
  { id: 'crypto', label: 'คริปโตและสินทรัพย์ดิจิทัล', tone: 'cyan', icon: Bitcoin, color: '#5FD8FF' },
  { id: 'other', label: 'บัญชีอื่น ๆ', tone: 'slate', icon: Wallet, color: '#9FB3CF' },
];

const groupInfo = (id) => GROUPS.find((g) => g.id === id) || GROUPS[GROUPS.length - 1];

export default function AccountsManagerPage() {
  const { activeWallets, activeTx, fxMap, settings } = useStore();
  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [form, setForm] = useState(null);

  const rows = useMemo(
    () =>
      activeWallets
        .map((w) => ({
          w,
          group: groupInfo(w.group),
          native: walletBalance(w, activeTx, null, fxMap),
          thb: walletBalanceTHB(w, activeTx, fxMap),
        }))
        .sort((a, b) => b.thb - a.thb),
    [activeWallets, activeTx, fxMap],
  );

  const total = useMemo(() => rows.reduce((s, r) => s + Math.max(0, r.thb), 0), [rows]);

  const distributions = useMemo(() => {
    return GROUPS.map((g) => {
      const value = rows.filter((r) => r.group.id === g.id).reduce((s, r) => s + Math.max(0, r.thb), 0);
      return { ...g, value, count: rows.filter((r) => r.group.id === g.id).length };
    }).filter((g) => g.count > 0);
  }, [rows]);

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <div className="ok-hero__main">
            <span className="ok-hero__label">ยอดคงเหลือรวมทุกบัญชี</span>
            <span className={`ok-hero__value ${hide ? 'is-plain' : ''}`}>{fmt(total)}</span>
            <span className="ok-hero__alt">{rows.length} บัญชี · {distributions.length} ประเภท</span>
            <span className="ok-pill ok-pill--gold">
              <Landmark size={13} aria-hidden="true" /> อัปเดตอัตโนมัติจากรายการล่าสุด
            </span>
          </div>
          <OrbIcon icon={Landmark} tone="cobalt" size={62} />
        </div>

        {distributions.length > 0 && (
          <div className="stack" style={{ gap: 8, marginTop: 14 }}>
            <div className="ok-dist" role="img" aria-label="สัดส่วนยอดเงินตามประเภทบัญชี">
              {distributions.map((g) => (
                <span
                  key={g.id}
                  style={{ width: `${total > 0 ? Math.max(2, (g.value / total) * 100) : 0}%`, background: g.color }}
                  title={`${g.label} ${hide ? '' : fmt(g.value)}`}
                />
              ))}
            </div>
            <div className="ok-legend">
              {distributions.map((g) => (
                <span key={g.id}>
                  <i style={{ background: g.color }} />
                  {g.label} · {total > 0 ? Math.round((g.value / total) * 100) : 0}%
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="ok-actions" style={{ gridTemplateColumns: '1fr' }}>
          <button type="button" className="ok-action" onClick={() => setForm({})}>
            <OrbIcon icon={Plus} tone="gold" size={34} />
            <span>เพิ่มบัญชีหรือกระเป๋าเงินใหม่</span>
          </button>
        </div>
      </section>

      {rows.length === 0 ? (
        <div className="ok-empty ok-card">
          <OrbIcon icon={Wallet} tone="cobalt" size={54} />
          <span className="ok-empty__title">ยังไม่มีบัญชีในระบบ</span>
          <span className="ok-empty__text">เพิ่มบัญชีธนาคาร เงินสด หรือกระเป๋าเงินดิจิทัล เพื่อดูยอดคงเหลือรวม</span>
          <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => setForm({})}>
            <Plus size={15} aria-hidden="true" /> เพิ่มบัญชีแรก
          </button>
        </div>
      ) : (
        distributions.map((g) => {
          const list = rows.filter((r) => r.group.id === g.id);
          return (
            <section key={g.id} className="ok-card">
              <div className="ok-card__head">
                <OrbIcon icon={g.icon} tone={g.tone} size={34} />
                <h2>{g.label}</h2>
                <span className="ok-pill">{hide ? '••••' : fmt(g.value)}</span>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {list.map(({ w, native, thb }) => {
                  const share = total > 0 ? Math.max(3, Math.round((thb / total) * 100)) : 0;
                  const isForeign = String(w.currency || 'THB').toUpperCase() !== 'THB';
                  return (
                    <article key={w.id} className="ok-account">
                      <div className="ok-account__row">
                        <OrbIcon icon={g.icon} tone={g.tone} size={42} />
                        <div className="ok-account__txt">
                          <b>{w.name}</b>
                          <small>
                            {w.providerCode || 'BANK'}
                            {w.last4 ? ` •• ${w.last4}` : ''} · {String(w.currency || 'THB').toUpperCase()}
                          </small>
                        </div>
                        <div className="ok-account__amt">
                          <b>{native < 0 ? '−' : ''}{fmtNative(native, w.currency, hide)}</b>
                          {isForeign && <small>≈ {thb < 0 ? '−' : ''}{fmt(thb)}</small>}
                        </div>
                        <button type="button" className="ok-iconbtn" onClick={() => setForm(w)} aria-label={`แก้ไขบัญชี ${w.name}`}>
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                      </div>
                      <div className="ok-progress">
                        <span
                          className="ok-progress__fill"
                          style={{ width: `${share}%`, background: g.color, boxShadow: `0 0 12px -3px ${g.color}` }}
                        />
                      </div>
                      <span className="ok-muted">
                        คิดเป็น {total > 0 ? Math.round((thb / total) * 100) : 0}% ของยอดเงินรวม
                      </span>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {form && <WalletForm initial={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
