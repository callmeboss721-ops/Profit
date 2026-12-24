import { useMemo, useState } from 'react';
import { Search, X, ReceiptText, Download } from 'lucide-react';
import { useStore } from '../../lib/store';
import { signed } from '../../lib/calc';
import { TH_MONTHS_SHORT, fullDate, yearOf } from '../../lib/format';
import { fmtBase, fmtSignedBase, normalizeBase } from '../../lib/money';
import { resolveTxMerchant } from '../../lib/merchants';
import { useUi } from '../../components/ui';
import { TxRow } from '../Transactions';
import OrbIcon from '../../components/orbit/OrbIcon';

const TYPE_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'expense', label: 'รายจ่าย' },
  { id: 'income', label: 'รายรับ' },
  { id: 'transfer', label: 'โอน' },
];

const PAGE_SIZE = 40;

export default function TransactionsPage({ openTx }) {
  const { activeTx, categories, wallets, fxMap, settings, exportCsv } = useStore();
  const { toast } = useUi();

  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const yearFmt = settings.yearFormat;
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [month, setMonth] = useState('all');
  const [catId, setCatId] = useState('all');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const months = useMemo(() => {
    const d = new Date();
    const out = [];
    for (let i = 0; i < 6; i++) {
      const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
      out.push({
        key: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`,
        label: `${TH_MONTHS_SHORT[dt.getMonth()]} ${yearOf(dt.getFullYear(), yearFmt)}`,
      });
    }
    return out;
  }, [yearFmt]);

  const filterCats = useMemo(
    () =>
      categories
        .filter((c) => !c.deletedAt && (type === 'all' || c.type === type))
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'th')),
    [categories, type],
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return activeTx
      .filter((t) => {
        if (type !== 'all' && t.type !== type) return false;
        if (catId !== 'all' && t.categoryId !== catId) return false;
        if (month !== 'all') {
          const d = new Date(t.date);
          if (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` !== month) return false;
        }
        if (!s) return true;
        const cat = categories.find((c) => c.id === t.categoryId);
        const w = wallets.find((x) => x.id === t.walletId);
        const toW = t.toWalletId ? wallets.find((x) => x.id === t.toWalletId) : null;
        const merch = resolveTxMerchant(t);
        return [
          t.note,
          t.reference,
          merch?.name,
          merch?.code,
          cat?.name,
          w?.name,
          toW?.name,
          ...(t.tags || []),
          String(t.amount),
        ].some((x) => String(x || '').toLowerCase().includes(s));
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [activeTx, categories, wallets, q, type, catId, month]);

  const totals = useMemo(() => {
    // Signed THB covers currency conversion consistently with the rest of the app.
    let net = 0;
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      const s = signed(t, fxMap);
      net += s;
      if (s > 0) income += s;
      else expense += -s;
    }
    return { count: filtered.length, income, expense, net };
  }, [filtered, fxMap]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const t of filtered.slice(0, limit)) {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(key)) map.set(key, { key, date: t.date, items: [], net: 0 });
      const g = map.get(key);
      g.items.push(t);
      g.net += signed(t, fxMap);
    }
    return [...map.values()];
  }, [filtered, limit, fxMap]);

  const hasFilter = q.trim() || type !== 'all' || month !== 'all' || catId !== 'all';
  const clearFilters = () => {
    setQ('');
    setType('all');
    setMonth('all');
    setCatId('all');
    setLimit(PAGE_SIZE);
  };

  const handleExport = async () => {
    try {
      await exportCsv(month === 'all' ? '' : month);
      toast('ส่งออกไฟล์ CSV แล้ว');
    } catch (err) {
      toast(err?.message || 'ส่งออก CSV ไม่สำเร็จ');
    }
  };

  return (
    <>
      <section className="ok-card">
        <div className="ok-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="ok-input"
            type="search"
            inputMode="search"
            placeholder="ค้นหาโน้ต ร้านค้า หมวด ยอดเงิน หรือเลขอ้างอิง"
            value={q}
            onChange={(e) => { setQ(e.target.value); setLimit(PAGE_SIZE); }}
            aria-label="ค้นหารายการธุรกรรม"
          />
          {q && (
            <button
              type="button"
              className="ok-iconbtn"
              style={{ position: 'absolute', right: 4, width: 34, height: 34, border: 0, background: 'transparent' }}
              onClick={() => setQ('')}
              aria-label="ล้างคำค้นหา"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="ok-seg" role="tablist" aria-label="ประเภทรายการ">
          {TYPE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={type === t.id}
              className={`${type === t.id ? 'on' : ''} ${t.id === 'expense' ? 't-out' : ''} ${t.id === 'income' ? 't-in' : ''}`}
              onClick={() => { setType(t.id); setCatId('all'); setLimit(PAGE_SIZE); }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="ok-chiprow" aria-label="กรองตามเดือน">
          <button type="button" className={`ok-chip ${month === 'all' ? 'on' : ''}`} onClick={() => { setMonth('all'); setLimit(PAGE_SIZE); }}>
            ทุกเดือน
          </button>
          {months.map((m) => (
            <button
              key={m.key}
              type="button"
              className={`ok-chip ${month === m.key ? 'on' : ''}`}
              onClick={() => { setMonth(m.key); setLimit(PAGE_SIZE); }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="ok-field grow" style={{ minWidth: 160 }}>
            <select
              className="ok-input"
              aria-label="กรองตามหมวดหมู่"
              value={catId}
              onChange={(e) => { setCatId(e.target.value); setLimit(PAGE_SIZE); }}
            >
              <option value="all">ทุกหมวดหมู่</option>
              {filterCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="ok-btn ok-btn--ghost ok-btn--sm" onClick={handleExport}>
            <Download size={15} aria-hidden="true" /> ส่งออก CSV
          </button>
        </div>
      </section>

      <div className="ok-stats ok-stats--3">
        <div className="ok-stat">
          <span className="ok-stat__label">รายรับ</span>
          <span className="ok-stat__value is-in">{fmt(totals.income)}</span>
          <span className="ok-stat__hint">{totals.count} รายการที่กรอง</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">รายจ่าย</span>
          <span className="ok-stat__value is-out">{fmt(totals.expense)}</span>
        </div>
        <div className="ok-stat">
          <span className="ok-stat__label">คงเหลือสุทธิ</span>
          <span className={`ok-stat__value ${totals.net >= 0 ? 'is-gold' : 'is-out'}`}>
            {hide ? '••••••' : fmtSignedBase(totals.net, { base, fxMap })}
          </span>
        </div>
      </div>

      <section className="ok-card">
        <div className="ok-card__head">
          <OrbIcon icon={ReceiptText} tone="cyan" size={34} />
          <h2>ประวัติธุรกรรม</h2>
          {hasFilter && (
            <button type="button" className="ok-card__link" onClick={clearFilters}>
              ล้างตัวกรอง
            </button>
          )}
        </div>

        {groups.length === 0 ? (
          <div className="ok-empty">
            <span className="ok-empty__title">ไม่พบรายการที่ตรงเงื่อนไข</span>
            <span className="ok-empty__text">ลองเปลี่ยนคำค้นหา ประเภท หรือช่วงเดือนที่เลือก</span>
          </div>
        ) : (
          <div className="list">
            {groups.map((g) => (
              <div key={g.key}>
                <div className="ok-dayhead">
                  <span>{fullDate(g.date, yearFmt)}</span>
                  <b className={g.net > 0 ? 'ok-in' : g.net < 0 ? 'ok-out' : ''}>
                    {hide ? '••••' : fmtSignedBase(g.net, { base, fxMap })}
                  </b>
                </div>
                <div className="ok-list">
                  {g.items.map((t) => (
                    <div key={t.id} className="ok-list__item">
                      <TxRow tx={t} onClick={() => openTx?.(t)} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {filtered.length > limit && (
          <button type="button" className="ok-btn ok-btn--ghost ok-btn--block" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            แสดงเพิ่มเติม ({filtered.length - limit} รายการที่เหลือ)
          </button>
        )}
      </section>
    </>
  );
}
