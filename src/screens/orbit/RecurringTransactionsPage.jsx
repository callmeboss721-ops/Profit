import { useMemo, useState } from 'react';
import { Plus, CalendarClock, Repeat, Pencil, RefreshCw, Check, Trash2, Clock } from 'lucide-react';
import { useStore } from '../../lib/store';
import { round2, shortDate, TH_MONTHS_SHORT } from '../../lib/format';
import { fmtBase, normalizeBase } from '../../lib/money';
import { ICON_MAP } from '../../lib/iconSet';
import { Sheet, useUi } from '../../components/ui';
import OrbIcon from '../../components/orbit/OrbIcon';
import { RingGauge } from '../../components/orbit/Charts';

const FREQS = [
  { id: 'daily', label: 'ทุกวัน', perMonth: 30 },
  { id: 'weekly', label: 'ทุกสัปดาห์', perMonth: 4.345 },
  { id: 'monthly', label: 'ทุกเดือน', perMonth: 1 },
  { id: 'yearly', label: 'ทุกปี', perMonth: 1 / 12 },
];

const freqInfo = (id) => FREQS.find((f) => f.id === id) || FREQS[2];

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dueLabel(nextRunDate) {
  if (!nextRunDate) return { text: 'ยังไม่กำหนดวัน', urgent: false };
  const dt = new Date(`${nextRunDate}T09:00:00`);
  if (Number.isNaN(dt.getTime())) return { text: 'ยังไม่กำหนดวัน', urgent: false };
  const days = Math.ceil((dt.getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: `เลยกำหนด ${Math.abs(days)} วัน`, urgent: true };
  if (days === 0) return { text: 'ครบกำหนดวันนี้', urgent: true };
  if (days === 1) return { text: 'ครบกำหนดพรุ่งนี้', urgent: true };
  return { text: `อีก ${days} วัน · ${dt.getDate()} ${TH_MONTHS_SHORT[dt.getMonth()]}`, urgent: days <= 3 };
}

function RecurringForm({ initial, onClose }) {
  const { categories, activeWallets, fxMap, usdtRate, saveRecurring, deleteRecurring } = useStore();
  const { confirm, toast } = useUi();
  const isNew = !initial?.id;

  const [type, setType] = useState(initial?.type || 'expense');
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : '');
  const [currency, setCurrency] = useState(initial?.currency || 'THB');
  const [categoryId, setCategoryId] = useState(initial?.categoryId || '');
  const [walletId, setWalletId] = useState(initial?.walletId || activeWallets[0]?.id || '');
  const [frequency, setFrequency] = useState(initial?.frequency || 'monthly');
  const [nextRunDate, setNextRunDate] = useState(initial?.nextRunDate || todayIso());
  const [note, setNote] = useState(initial?.note || '');
  const [busy, setBusy] = useState(false);

  const cats = useMemo(
    () => categories.filter((c) => !c.deletedAt && c.type === type),
    [categories, type],
  );
  const effCat = cats.some((c) => c.id === categoryId) ? categoryId : cats[0]?.id || '';

  const save = async () => {
    const amt = parseFloat(String(amount).replace(/,/g, '')) || 0;
    if (!(amt > 0)) {
      toast('กรุณากรอกจำนวนเงินที่มากกว่า 0');
      return;
    }
    if (!walletId) {
      toast('กรุณาเลือกบัญชีที่ใช้ตัดเงิน');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await saveRecurring({
        ...(initial || {}),
        id: initial?.id,
        type,
        amount: amt,
        currency,
        fxRate: currency === 'THB' ? 1 : Number(fxMap?.USDT) || Number(usdtRate) || 34.5,
        categoryId: effCat || 'exp-other',
        walletId,
        frequency,
        nextRunDate: nextRunDate || todayIso(),
        note: note.trim().slice(0, 100),
        active: initial ? initial.active !== false : true,
      });
      toast(isNew ? 'เพิ่มรายการประจำแล้ว' : 'บันทึกการแก้ไขแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'บันทึกรายการประจำไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!initial?.id || busy) return;
    const ok = await confirm({ title: 'ลบรายการประจำนี้?', message: 'ย้ายไปยังถังขยะ (กู้คืนได้)', okText: 'ลบรายการ', danger: true });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteRecurring(initial.id);
      toast('ลบรายการประจำแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'ลบรายการประจำไม่สำเร็จ');
      setBusy(false);
    }
  };

  return (
    <Sheet title={isNew ? 'เพิ่มรายการประจำ' : 'แก้ไขรายการประจำ'} onClose={onClose}>
      <div className="stack" style={{ gap: 14 }}>
        <div className="ok-seg">
          <button
            type="button"
            className={type === 'expense' ? 'on t-out' : ''}
            onClick={() => { setType('expense'); setCategoryId(''); }}
          >
            รายจ่ายประจำ
          </button>
          <button
            type="button"
            className={type === 'income' ? 'on t-in' : ''}
            onClick={() => { setType('income'); setCategoryId(''); }}
          >
            รายรับประจำ
          </button>
        </div>

        <div className="ok-form-grid">
          <div className="ok-field">
            <label htmlFor="rec-amount">จำนวนเงิน</label>
            <input
              id="rec-amount"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
          <div className="ok-field">
            <span className="ok-label">สกุลเงิน</span>
            <div className="ok-seg">
              <button type="button" className={currency === 'THB' ? 'on' : ''} onClick={() => setCurrency('THB')}>
                THB
              </button>
              <button type="button" className={currency === 'USDT' ? 'on' : ''} onClick={() => setCurrency('USDT')}>
                USDT
              </button>
            </div>
          </div>

          <div className="ok-field">
            <label htmlFor="rec-cat">หมวดหมู่</label>
            <select id="rec-cat" className="ok-input" value={effCat} onChange={(e) => setCategoryId(e.target.value)}>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="ok-field">
            <label htmlFor="rec-wallet">บัญชีที่ใช้ตัดเงิน</label>
            <select id="rec-wallet" className="ok-input" value={walletId} onChange={(e) => setWalletId(e.target.value)}>
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="ok-field">
            <label htmlFor="rec-freq">รอบการทำรายการ</label>
            <select id="rec-freq" className="ok-input" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              {FREQS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="ok-field">
            <label htmlFor="rec-next">ครั้งถัดไป</label>
            <input
              id="rec-next"
              className="ok-input"
              type="date"
              value={nextRunDate}
              onChange={(e) => setNextRunDate(e.target.value)}
            />
          </div>

          <div className="ok-field ok-span2">
            <label htmlFor="rec-note">ชื่อรายการ / บันทึกช่วยจำ</label>
            <input
              id="rec-note"
              className="ok-input"
              value={note}
              maxLength={100}
              placeholder="เช่น ค่าเช่าห้อง, Netflix, เงินเดือน"
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="ok-btn-row">
          {!isNew && (
            <button type="button" className="ok-btn ok-btn--danger" onClick={remove} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> ลบรายการ
            </button>
          )}
          <button type="button" className="ok-btn ok-btn--gold" onClick={save} disabled={busy}>
            {busy ? 'กำลังบันทึก…' : isNew ? 'เพิ่มรายการประจำ' : 'บันทึกการแก้ไข'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export default function RecurringTransactionsPage() {
  const { activeRecurring, categories, wallets, fxMap, settings, saveRecurring, runRecurringNow } = useStore();
  const { toast } = useUi();

  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [form, setForm] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const summary = useMemo(() => {
    let monthlyExp = 0;
    let monthlyInc = 0;
    let activeCount = 0;
    for (const r of activeRecurring) {
      if (!r.active) continue;
      activeCount += 1;
      const cur = String(r.currency || 'THB').toUpperCase();
      const fx = cur === 'THB' ? 1 : Number(r.fxRate) || Number(fxMap?.[cur]) || 34.5;
      const thb = (Number(r.amount) || 0) * fx * freqInfo(r.frequency).perMonth;
      if (r.type === 'income') monthlyInc += thb;
      else monthlyExp += thb;
    }
    return { monthlyExp: round2(monthlyExp), monthlyInc: round2(monthlyInc), activeCount };
  }, [activeRecurring, fxMap]);

  const upcoming = useMemo(() => {
    const list = activeRecurring
      .filter((r) => r.active)
      .map((r) => {
        const nd = r.nextRunDate || todayIso();
        const dt = new Date(`${nd}T09:00:00`);
        const days = Math.ceil((dt.getTime() - Date.now()) / 86400000);
        return { r, days: Math.max(0, days), nd };
      })
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);
    return list;
  }, [activeRecurring]);

  const toggleActive = async (r) => {
    try {
      await saveRecurring({ ...r, active: !r.active });
      toast(r.active ? 'ปิดการทำรายการอัตโนมัติแล้ว' : 'เปิดการทำรายการอัตโนมัติแล้ว');
    } catch (err) {
      toast(err?.message || 'อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const runNow = async (r) => {
    if (busyId) return;
    setBusyId(r.id);
    try {
      await runRecurringNow(r.id);
      toast('บันทึกรายการประจำเข้าบัญชีแล้ว');
    } catch (err) {
      toast(err?.message || 'บันทึกรายการไม่สำเร็จ');
    } finally {
      setBusyId(null);
    }
  };

  const expShare = summary.monthlyInc + summary.monthlyExp > 0
    ? Math.round((summary.monthlyExp / (summary.monthlyInc + summary.monthlyExp)) * 100)
    : 0;

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <div className="ok-hero__ring">
            <RingGauge
              segments={[
                { value: summary.monthlyExp, color: 'var(--ok-coral)' },
                { value: summary.monthlyInc, color: 'var(--ok-emerald)' },
              ]}
              size={116}
              stroke={10}
              label="สัดส่วนรายจ่ายและรายรับประจำต่อเดือน"
            >
              <span className="ok-ring__value">{expShare}%</span>
              <span className="ok-ring__caption">เป็นรายจ่าย</span>
            </RingGauge>
          </div>
          <div className="ok-hero__main">
            <span className="ok-hero__label">ภาระจ่ายประจำต่อเดือน</span>
            <span className={`ok-hero__value ${hide ? 'is-plain' : ''}`}>{fmt(summary.monthlyExp)}</span>
            <span className="ok-hero__alt">รายรับประจำ {fmt(summary.monthlyInc)} / เดือน</span>
            <span className="ok-pill ok-pill--gold">
              <Repeat size={13} aria-hidden="true" /> ใช้งานอยู่ {summary.activeCount} รายการ
            </span>
          </div>
        </div>
        <div className="ok-actions" style={{ gridTemplateColumns: '1fr' }}>
          <button type="button" className="ok-action" onClick={() => setForm({})}>
            <OrbIcon icon={Plus} tone="gold" size={34} />
            <span>เพิ่มรายการประจำใหม่</span>
          </button>
        </div>
      </section>

      <section className="ok-card">
        <div className="ok-card__head">
          <OrbIcon icon={CalendarClock} tone="emerald" size={34} />
          <h2>กำหนดการที่ใกล้ถึง</h2>
        </div>
        {upcoming.length === 0 ? (
          <span className="ok-muted">ยังไม่มีรายการประจำที่เปิดใช้งาน</span>
        ) : (
          <div className="ok-timeline">
            {upcoming.map(({ r, days, nd }) => {
              const cat = categories.find((c) => c.id === r.categoryId);
              const title = r.note || cat?.name || 'รายการประจำ';
              const dateText = days <= 0 ? 'วันนี้ / เลยกำหนด' : `อีก ${days} วัน · ${shortDate(`${nd}T09:00:00`, settings.yearFormat)}`;
              return (
                <button key={r.id} type="button" className={`ok-timeline__item ${days <= 0 ? 'is-today' : ''}`} onClick={() => setForm(r)}>
                  <span className="ok-timeline__date">{dateText}</span>
                  <span className="ok-timeline__name">{title}</span>
                  <span className={`ok-timeline__amt ${r.type === 'income' ? 'ok-in' : 'ok-out'}`}>
                    {r.type === 'income' ? '+' : '−'}
                    {hide ? '••••' : fmtBase((Number(r.amount) || 0) * (r.currency === 'THB' || !r.currency ? 1 : Number(r.fxRate) || 34.5), { base, fxMap })}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {activeRecurring.length === 0 ? (
        <div className="ok-empty ok-card">
          <OrbIcon icon={CalendarClock} tone="emerald" size={54} />
          <span className="ok-empty__title">ยังไม่มีรายการประจำ</span>
          <span className="ok-empty__text">เพิ่มค่าเช่า ค่าบริการรายเดือน หรือเงินเดือน เพื่อวางแผนกระแสเงินสดล่วงหน้า</span>
          <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => setForm({})}>
            <Plus size={15} aria-hidden="true" /> เพิ่มรายการประจำ
          </button>
        </div>
      ) : (
        <div className="ok-grid">
          {activeRecurring.map((r) => {
            const cat = categories.find((c) => c.id === r.categoryId);
            const w = wallets.find((x) => x.id === r.walletId);
            const title = r.note || cat?.name || 'รายการประจำ';
            const dl = dueLabel(r.nextRunDate);
            const cur = String(r.currency || 'THB').toUpperCase();
            const thb = (Number(r.amount) || 0) * (cur === 'THB' ? 1 : Number(r.fxRate) || Number(fxMap?.[cur]) || 34.5);
            return (
              <article key={r.id} className="ok-account" style={{ opacity: r.active === false ? 0.62 : 1 }}>
                <div className="ok-account__row">
                  <OrbIcon
                    icon={ICON_MAP[cat?.icon] || Repeat}
                    color={cat?.color}
                    tone={r.type === 'income' ? 'emerald' : 'coral'}
                    size={44}
                  />
                  <div className="ok-account__txt">
                    <b>{title}</b>
                    <small>
                      {cat?.name || 'ไม่ระบุหมวด'} · {w?.name || 'ไม่ระบุบัญชี'} · {freqInfo(r.frequency).label}
                    </small>
                  </div>
                  <div className="ok-account__amt">
                    <b className={r.type === 'income' ? 'ok-in' : 'ok-out'}>
                      {r.type === 'income' ? '+' : '−'}
                      {hide ? '••••' : fmt(thb)}
                    </b>
                    <small>{cur === 'THB' ? 'ต่อครั้ง' : `${Number(r.amount).toLocaleString('en-US')} ${cur}`}</small>
                  </div>
                </div>

                <div className="between" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <span className={`ok-pill ${dl.urgent ? 'ok-pill--down' : 'ok-pill--gold'}`}>
                    <Clock size={12} aria-hidden="true" /> {dl.text}
                  </span>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="ok-btn ok-btn--ghost ok-btn--sm"
                      onClick={() => runNow(r)}
                      disabled={busyId === r.id}
                      title="บันทึกรายการนี้เข้าบัญชีทันที"
                    >
                      <RefreshCw size={14} aria-hidden="true" /> บันทึกตอนนี้
                    </button>
                    <button type="button" className="ok-iconbtn" onClick={() => toggleActive(r)} aria-label={r.active ? 'ปิดรายการอัตโนมัติ' : 'เปิดรายการอัตโนมัติ'} title={r.active ? 'ปิดอัตโนมัติ' : 'เปิดอัตโนมัติ'}>
                      {r.active ? <Check size={15} aria-hidden="true" /> : <Repeat size={15} aria-hidden="true" />}
                    </button>
                    <button type="button" className="ok-iconbtn" onClick={() => setForm(r)} aria-label={`แก้ไข ${title}`}>
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && <RecurringForm initial={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
