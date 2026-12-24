import { useMemo, useState } from 'react';
import {
  Plus,
  Gem,
  Pencil,
  Trash2,
  Bitcoin,
  Layers,
  Coins,
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { scopeBalance } from '../../lib/calc';
import { round2 } from '../../lib/format';
import { fmtBase, normalizeBase, rateToTHB } from '../../lib/money';
import {
  ASSET_KINDS,
  assetKind,
  assetValueTHB,
  assetCostTHB,
  normalizePortfolio,
  portfolioAllocation,
  portfolioSummary,
} from '../../lib/assetsMath';
import { Sheet, useUi } from '../../components/ui';
import OrbIcon from '../../components/orbit/OrbIcon';
import { DonutChart } from '../../components/orbit/Charts';

const KIND_ICONS = {
  stock: ChartNoAxesCombined,
  crypto: Bitcoin,
  fund: Layers,
  gold: Coins,
  other: Gem,
};

const PRESETS = [
  { symbol: 'BTC', name: 'Bitcoin', kind: 'crypto', currency: 'USD' },
  { symbol: 'ETH', name: 'Ethereum', kind: 'crypto', currency: 'USD' },
  { symbol: 'GLD', name: 'ทองคำแท่ง', kind: 'gold', currency: 'THB' },
  { symbol: 'SET50', name: 'กองทุน SET50', kind: 'fund', currency: 'THB' },
];

function newId() {
  try {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function AssetForm({ initial, holdings, fxMap, base, onSave, onClose }) {
  const { confirm, toast } = useUi();
  const isNew = !initial?.id;

  const [kind, setKind] = useState(initial?.kind || 'stock');
  const [symbol, setSymbol] = useState(initial?.symbol || '');
  const [name, setName] = useState(initial?.name || '');
  const [quantity, setQuantity] = useState(initial?.quantity ? String(initial.quantity) : '');
  const [avgPrice, setAvgPrice] = useState(initial?.avgPrice ? String(initial.avgPrice) : '');
  const [currentPrice, setCurrentPrice] = useState(initial?.currentPrice ? String(initial.currentPrice) : '');
  const [currency, setCurrency] = useState(initial?.currency || 'THB');
  const [busy, setBusy] = useState(false);

  const previewValue = useMemo(() => {
    const q = parseFloat(String(quantity).replace(/,/g, '')) || 0;
    const p = parseFloat(String(currentPrice).replace(/,/g, '')) || 0;
    return round2(q * p * rateToTHB(currency, fxMap));
  }, [quantity, currentPrice, currency, fxMap]);

  const save = async () => {
    const sym = symbol.trim().toUpperCase().slice(0, 12);
    const label = name.trim().slice(0, 60);
    const qty = parseFloat(String(quantity).replace(/,/g, '')) || 0;
    const avg = parseFloat(String(avgPrice).replace(/,/g, '')) || 0;
    const cur = parseFloat(String(currentPrice).replace(/,/g, '')) || 0;
    if (!sym && !label) {
      toast('กรุณากรอกชื่อหรือสัญลักษณ์สินทรัพย์');
      return;
    }
    if (!(qty > 0)) {
      toast('กรุณากรอกจำนวนหน่วยที่ถืออยู่');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const rec = {
        id: initial?.id || newId(),
        kind: ASSET_KINDS.some((k) => k.id === kind) ? kind : 'other',
        symbol: sym || label.slice(0, 12).toUpperCase(),
        name: label || sym,
        quantity: qty,
        avgPrice: Math.max(0, avg),
        currentPrice: Math.max(0, cur),
        currency,
      };
      const next = isNew ? [...holdings, rec] : holdings.map((h) => (h.id === rec.id ? rec : h));
      await onSave(next);
      toast(isNew ? 'เพิ่มสินทรัพย์แล้ว' : 'บันทึกการแก้ไขแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'บันทึกสินทรัพย์ไม่สำเร็จ');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!initial?.id || busy) return;
    const ok = await confirm({
      title: `ลบ ${initial.symbol || initial.name} ออกจากคลัง?`,
      message: 'รายการนี้จะถูกนำออกจากพอร์ตทันที',
      okText: 'ลบสินทรัพย์',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await onSave(holdings.filter((h) => h.id !== initial.id));
      toast('ลบสินทรัพย์แล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'ลบสินทรัพย์ไม่สำเร็จ');
      setBusy(false);
    }
  };

  return (
    <Sheet title={isNew ? 'เพิ่มสินทรัพย์ลงทุน' : 'แก้ไขสินทรัพย์'} onClose={onClose}>
      <div className="stack" style={{ gap: 14 }}>
        <div className="ok-preview">
          <OrbIcon icon={KIND_ICONS[kind] || Gem} tone="violet" size={50} />
          <div className="col grow" style={{ gap: 1 }}>
            <b style={{ fontSize: 15 }}>{symbol.toUpperCase() || name.trim() || 'สินทรัพย์ใหม่'}</b>
            <span className="ok-muted">มูลค่าปัจจุบัน {fmtBase(previewValue, { base, fxMap })}</span>
          </div>
        </div>

        <div className="ok-field">
          <span className="ok-label">ประเภทสินทรัพย์</span>
          <div className="ok-chiprow">
            {ASSET_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                className={`ok-chip ${kind === k.id ? 'on' : ''}`}
                onClick={() => setKind(k.id)}
                aria-pressed={kind === k.id}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ok-form-grid">
          <div className="ok-field">
            <label htmlFor="asset-symbol">สัญลักษณ์</label>
            <input
              id="asset-symbol"
              className="ok-input"
              value={symbol}
              maxLength={12}
              placeholder="เช่น BTC, PTT"
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            />
          </div>
          <div className="ok-field">
            <label htmlFor="asset-name">ชื่อสินทรัพย์</label>
            <input
              id="asset-name"
              className="ok-input"
              value={name}
              maxLength={60}
              placeholder="เช่น Bitcoin, ปตท."
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="ok-field">
            <label htmlFor="asset-qty">จำนวนที่ถือ</label>
            <input
              id="asset-qty"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
          <div className="ok-field">
            <span className="ok-label">สกุลเงินของราคา</span>
            <div className="ok-seg">
              <button type="button" className={currency === 'THB' ? 'on' : ''} onClick={() => setCurrency('THB')}>
                THB
              </button>
              <button type="button" className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>
                USD
              </button>
            </div>
          </div>
          <div className="ok-field">
            <label htmlFor="asset-avg">ราคาทุนเฉลี่ย / หน่วย</label>
            <input
              id="asset-avg"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0.00"
              value={avgPrice}
              onChange={(e) => setAvgPrice(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
          <div className="ok-field">
            <label htmlFor="asset-now">ราคาปัจจุบัน / หน่วย</label>
            <input
              id="asset-now"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0.00"
              value={currentPrice}
              onChange={(e) => setCurrentPrice(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
        </div>

        <span className="ok-hint">
          มูลค่าจะคำนวณจาก จำนวน × ราคาปัจจุบัน และแปลงเป็นสกุลเงินเริ่มต้น ({base}) อัตโนมัติ
        </span>

        <div className="ok-btn-row">
          {!isNew && (
            <button type="button" className="ok-btn ok-btn--danger" onClick={remove} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> ลบสินทรัพย์
            </button>
          )}
          <button type="button" className="ok-btn ok-btn--gold" onClick={save} disabled={busy}>
            {busy ? 'กำลังบันทึก…' : isNew ? 'เพิ่มเข้าคลัง' : 'บันทึกการแก้ไข'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export default function AssetsPortfolioPage() {
  const { settings, updateSettings, activeWallets, activeTx, fxMap } = useStore();
  const { toast } = useUi();

  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [form, setForm] = useState(null);

  const holdings = useMemo(() => normalizePortfolio(settings.assetsPortfolio), [settings.assetsPortfolio]);
  const summary = useMemo(() => portfolioSummary(holdings, fxMap), [holdings, fxMap]);
  const allocation = useMemo(() => portfolioAllocation(holdings, fxMap), [holdings, fxMap]);
  const walletTotal = useMemo(
    () => scopeBalance(activeWallets, activeTx, null, fxMap),
    [activeWallets, activeTx, fxMap],
  );
  const netWorth = round2(walletTotal + summary.value);

  const savePortfolio = async (next) => {
    try {
      await updateSettings({ assetsPortfolio: next });
    } catch (err) {
      toast(err?.message || 'บันทึกคลังสินทรัพย์ไม่สำเร็จ');
      throw err;
    }
  };

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <div className="ok-hero__ring">
            <DonutChart
              slices={allocation.map((a) => ({ value: a.value, color: a.color }))}
              size={116}
              thickness={11}
              label="สัดส่วนสินทรัพย์ตามประเภท"
            >
              <span className="ok-ring__value">{holdings.length}</span>
              <span className="ok-ring__caption">รายการ</span>
            </DonutChart>
          </div>
          <div className="ok-hero__main">
            <span className="ok-hero__label">ความมั่งคั่งสุทธิ</span>
            <span className={`ok-hero__value ${hide ? 'is-plain' : ''}`}>{fmt(netWorth)}</span>
            <span className="ok-hero__alt">
              เงินในบัญชี {fmt(walletTotal)} · พอร์ตลงทุน {fmt(summary.value)}
            </span>
            {summary.cost > 0 ? (
              <span className={`ok-pill ${summary.pnl >= 0 ? 'ok-pill--up' : 'ok-pill--down'}`}>
                {summary.pnl >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
                {summary.pnl >= 0 ? '+' : '−'}
                {fmt(Math.abs(summary.pnl))} ({summary.pnl >= 0 ? '+' : ''}
                {summary.pnlPct}%)
              </span>
            ) : (
              <span className="ok-pill">ยังไม่ได้ระบุราคาทุน</span>
            )}
          </div>
        </div>
        <div className="ok-actions" style={{ gridTemplateColumns: '1fr' }}>
          <button type="button" className="ok-action" onClick={() => setForm({})}>
            <OrbIcon icon={Plus} tone="gold" size={34} />
            <span>เพิ่มสินทรัพย์ลงทุน</span>
          </button>
        </div>
      </section>

      {holdings.length === 0 ? (
        <div className="ok-empty ok-card">
          <OrbIcon icon={Gem} tone="violet" size={54} />
          <span className="ok-empty__title">ยังไม่มีสินทรัพย์ในคลัง</span>
          <span className="ok-empty__text">เพิ่มหุ้น คริปโต ทองคำ หรือกองทุนที่คุณถืออยู่ เพื่อดูมูลค่าปัจจุบันและกำไรขาดทุน</span>
          <div className="ok-goal__foot" style={{ justifyContent: 'center' }}>
            {PRESETS.map((p) => (
              <button key={p.symbol} type="button" className="ok-chip" onClick={() => setForm(p)}>
                + {p.symbol}
              </button>
            ))}
          </div>
          <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => setForm({})}>
            <Plus size={15} aria-hidden="true" /> เพิ่มสินทรัพย์แรก
          </button>
        </div>
      ) : (
        <>
          <section className="ok-card">
            <div className="ok-card__head">
              <OrbIcon icon={Layers} tone="cyan" size={34} />
              <h2>สัดส่วนการลงทุน</h2>
              <span className="ok-pill ok-pill--violet">{holdings.length} รายการ</span>
            </div>
            {allocation.length === 0 ? (
              <span className="ok-muted">กรอกราคาปัจจุบันเพื่อดูสัดส่วนการลงทุน</span>
            ) : (
              <div className="ok-donut-wrap">
                <DonutChart
                  slices={allocation.map((a) => ({ value: a.value, color: a.color }))}
                  size={150}
                  thickness={18}
                  label="สัดส่วนสินทรัพย์ตามประเภท"
                >
                  <span className="ok-ring__value" style={{ fontSize: 15 }}>{hide ? '••••' : fmt(summary.value)}</span>
                  <span className="ok-ring__caption">มูลค่าพอร์ต</span>
                </DonutChart>
                <div className="ok-legend">
                  {allocation.map((a) => (
                    <span key={a.id}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <i style={{ background: a.color }} />
                        {a.label}
                      </span>
                      <b>{summary.value > 0 ? Math.round((a.value / summary.value) * 100) : 0}%</b>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <div className="ok-grid">
            {holdings.map((h) => {
              const kind = assetKind(h.kind);
              const value = assetValueTHB(h, fxMap);
              const cost = assetCostTHB(h, fxMap);
              const pnl = round2(value - cost);
              const pnlPct = cost > 0 ? round2((pnl / cost) * 100) : null;
              const cur = String(h.currency || 'THB').toUpperCase();
              return (
                <article key={h.id} className="ok-hold">
                  <div className="ok-hold__head">
                    <OrbIcon icon={KIND_ICONS[kind.id] || Gem} color={kind.color} size={42} />
                    <div className="ok-hold__sym">
                      <b>{h.symbol || h.name}</b>
                      <small>
                        {h.name}
                        {h.name && h.symbol ? ' · ' : ''}
                        {kind.label}
                      </small>
                    </div>
                    <div className="ok-hold__val">
                      <b>{fmt(value)}</b>
                      {pnlPct != null && (
                        <span className={`ok-pill ${pnl >= 0 ? 'ok-pill--up' : 'ok-pill--down'}`} style={{ alignSelf: 'flex-end' }}>
                          {pnl >= 0 ? '+' : '−'}
                          {Math.abs(pnlPct)}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="ok-hold__meta">
                    <div>
                      <small>จำนวน</small>
                      <b>{Number(h.quantity).toLocaleString('en-US', { maximumFractionDigits: 6 })}</b>
                    </div>
                    <div>
                      <small>ราคาทุนเฉลี่ย</small>
                      <b>{Number(h.avgPrice).toLocaleString('en-US', { maximumFractionDigits: 4 })} {cur}</b>
                    </div>
                    <div>
                      <small>ราคาปัจจุบัน</small>
                      <b>{Number(h.currentPrice).toLocaleString('en-US', { maximumFractionDigits: 4 })} {cur}</b>
                    </div>
                  </div>

                  <div className="between">
                    <span className={`ok-muted ${pnl >= 0 ? 'ok-in' : 'ok-out'}`}>
                      {cost > 0
                        ? `กำไร/ขาดทุน ${pnl >= 0 ? '+' : '−'}${fmt(Math.abs(pnl))}`
                        : 'ยังไม่ได้ระบุราคาทุน'}
                    </span>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="ok-iconbtn" onClick={() => setForm(h)} aria-label={`แก้ไข ${h.symbol || h.name}`}>
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {form && (
        <AssetForm
          initial={form.id ? form : form.symbol ? { ...form, id: undefined } : null}
          holdings={holdings}
          fxMap={fxMap}
          base={base}
          onSave={savePortfolio}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
