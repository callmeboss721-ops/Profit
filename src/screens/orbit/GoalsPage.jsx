import { useMemo, useState } from 'react';
import { Plus, Pencil, Target, Trash2, Sparkles, Check } from 'lucide-react';
import { useStore } from '../../lib/store';
import { round2 } from '../../lib/format';
import { CATEGORY_COLORS } from '../../lib/categories';
import { fmtBase, normalizeBase } from '../../lib/money';
import { Sheet, useUi } from '../../components/ui';
import OrbIcon from '../../components/orbit/OrbIcon';
import { RingGauge } from '../../components/orbit/Charts';

const GOAL_COLORS = ['#E9CA7D', '#4FE0A4', '#5FD8FF', '#B896FF', '#FF7D8D', '#7AA2FF', '#F0B45C', '#9FB3CF'];

function deadlineInfo(deadline) {
  if (!deadline) return { text: 'ไม่กำหนดวันสิ้นสุด', days: null };
  const end = new Date(`${deadline}T23:59:59`).getTime();
  if (Number.isNaN(end)) return { text: 'ไม่กำหนดวันสิ้นสุด', days: null };
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (days < 0) return { text: `เลยกำหนด ${Math.abs(days)} วัน`, days };
  if (days === 0) return { text: 'ครบกำหนดวันนี้', days };
  return { text: `เหลือ ${days} วัน`, days };
}

function GoalForm({ initial, onClose }) {
  const { saveLifeGoal, deleteLifeGoal } = useStore();
  const { confirm, toast } = useUi();
  const isNew = !initial?.id;

  const [title, setTitle] = useState(initial?.title || '');
  const [target, setTarget] = useState(initial?.targetValue ? String(initial.targetValue) : '');
  const [current, setCurrent] = useState(initial?.currentValue ? String(initial.currentValue) : '');
  const [deadline, setDeadline] = useState(initial?.deadline || '');
  const [color, setColor] = useState(initial?.color || GOAL_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const t = title.trim();
    const targetNum = parseFloat(String(target).replace(/,/g, '')) || 0;
    const currentNum = parseFloat(String(current).replace(/,/g, '')) || 0;
    if (!t) {
      toast('กรุณาตั้งชื่อเป้าหมาย');
      return;
    }
    if (targetNum <= 0) {
      toast('กรุณากรอกจำนวนเป้าหมายที่มากกว่า 0');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await saveLifeGoal({
        ...(initial || {}),
        id: initial?.id,
        title: t.slice(0, 80),
        area: 'finance',
        unit: 'บาท',
        targetValue: targetNum,
        currentValue: Math.max(0, currentNum),
        deadline: deadline || null,
        color,
      });
      toast(isNew ? 'สร้างเป้าหมายแล้ว' : 'บันทึกการแก้ไขแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'บันทึกเป้าหมายไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!initial?.id || busy) return;
    const ok = await confirm({ title: `ลบเป้าหมาย "${initial.title}"?`, message: 'ย้ายไปถังขยะ (กู้คืนได้)', okText: 'ลบเป้าหมาย', danger: true });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteLifeGoal(initial.id);
      toast('ลบเป้าหมายแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'ลบเป้าหมายไม่สำเร็จ');
      setBusy(false);
    }
  };

  return (
    <Sheet title={isNew ? 'เพิ่มเป้าหมายการออม' : 'แก้ไขเป้าหมาย'} onClose={onClose}>
      <div className="stack" style={{ gap: 14 }}>
        <div className="ok-preview">
          <OrbIcon icon={Target} color={color} size={50} />
          <div className="col grow" style={{ gap: 1 }}>
            <b style={{ fontSize: 15 }}>{title.trim() || 'เป้าหมายใหม่'}</b>
            <span className="ok-muted">เก็บเงินให้ครบตามเป้าหมายที่ตั้งไว้</span>
          </div>
        </div>

        <div className="ok-field">
          <label htmlFor="goal-title">ชื่อเป้าหมาย</label>
          <input
            id="goal-title"
            className="ok-input"
            value={title}
            maxLength={80}
            placeholder="เช่น เงินสำรองฉุกเฉิน, เที่ยวญี่ปุ่น"
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="ok-form-grid">
          <div className="ok-field">
            <label htmlFor="goal-target">ยอดเป้าหมาย (บาท)</label>
            <input
              id="goal-target"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0"
              value={target}
              onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
          <div className="ok-field">
            <label htmlFor="goal-current">ออมแล้ว (บาท)</label>
            <input
              id="goal-current"
              className="ok-input ok-num"
              inputMode="decimal"
              placeholder="0"
              value={current}
              onChange={(e) => setCurrent(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </div>
          <div className="ok-field ok-span2">
            <label htmlFor="goal-deadline">วันครบกำหนด (ไม่บังคับ)</label>
            <input
              id="goal-deadline"
              className="ok-input"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
        </div>

        <div className="ok-field">
          <span className="ok-label">สีของเป้าหมาย</span>
          <div className="ok-swatches">
            {GOAL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`ok-swatch ${color === c ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={`เลือกสี ${c}`}
                aria-pressed={color === c}
              />
            ))}
          </div>
        </div>

        <div className="ok-btn-row">
          {!isNew && (
            <button type="button" className="ok-btn ok-btn--danger" onClick={remove} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> ลบเป้าหมาย
            </button>
          )}
          <button type="button" className="ok-btn ok-btn--gold" onClick={save} disabled={busy}>
            {busy ? 'กำลังบันทึก…' : isNew ? 'สร้างเป้าหมาย' : 'บันทึกการแก้ไข'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function GoalCard({ goal, fmt, hide, onEdit, onDeposit }) {
  const target = Number(goal.targetValue) || 0;
  const saved = Number(goal.currentValue) || 0;
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  const remaining = Math.max(0, target - saved);
  const done = target > 0 && saved >= target;
  const dl = deadlineInfo(goal.deadline);
  const monthsLeft = dl.days != null ? Math.max(1, Math.ceil(dl.days / 30)) : null;
  const suggest = monthsLeft && remaining > 0 ? round2(remaining / monthsLeft) : null;
  const [custom, setCustom] = useState(false);
  const [amount, setAmount] = useState('');

  const quickSteps = [500, 1000, 5000].filter((v) => v <= Math.max(500, remaining || 500));
  const color = goal.color || '#E9CA7D';

  const submitCustom = () => {
    const v = parseFloat(String(amount).replace(/,/g, '')) || 0;
    if (v > 0) onDeposit(goal, round2(v));
    setAmount('');
    setCustom(false);
  };

  return (
    <article className="ok-goal">
      <div className="ok-goal__head">
        <OrbIcon icon={Target} color={color} size={42} />
        <div className="ok-goal__title">
          <b>{goal.title}</b>
          <small>{dl.text}</small>
        </div>
        <button type="button" className="ok-iconbtn" onClick={() => onEdit(goal)} aria-label={`แก้ไขเป้าหมาย ${goal.title}`}>
          <Pencil size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="ok-goal__amounts">
        <div className="col" style={{ gap: 0 }}>
          <b>{fmt(saved)}</b>
          <span>จากเป้าหมาย {fmt(target)}</span>
        </div>
        <span className={`ok-pill ${done ? 'ok-pill--up' : ''}`}>
          {done ? <Check size={13} aria-hidden="true" /> : null}
          {hide ? '••' : `${pct}%`}
        </span>
      </div>

      <div className="ok-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`ความคืบหน้า ${goal.title}`}>
        <span
          className="ok-progress__fill"
          style={{ width: `${Math.max(3, pct)}%`, background: color, boxShadow: `0 0 14px -3px ${color}` }}
        />
      </div>

      {done ? (
        <div className="ok-banner">
          <Sparkles size={16} aria-hidden="true" /> ครบเป้าหมายแล้ว เยี่ยมมาก! เก็บส่วนที่เกินต่อได้เลย
        </div>
      ) : (
        <>
          {suggest != null && (
            <span className="ok-muted">
              อีก {fmt(remaining)} · ควรออมประมาณ {fmt(suggest)} / เดือน เพื่อให้ทันกำหนด
            </span>
          )}
          <div className="ok-goal__foot">
            {quickSteps.map((v) => (
              <button key={v} type="button" className="ok-chip" onClick={() => onDeposit(goal, v)}>
                +{v.toLocaleString('en-US')} ฿
              </button>
            ))}
            <button type="button" className={`ok-chip ${custom ? 'on' : ''}`} onClick={() => setCustom((v) => !v)}>
              จำนวนอื่น
            </button>
          </div>
          {custom && (
            <div className="row" style={{ gap: 8 }}>
              <input
                className="ok-input ok-num grow"
                inputMode="decimal"
                placeholder="จำนวนเงินที่ออมเพิ่ม"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) submitCustom();
                }}
                aria-label="จำนวนเงินที่ออมเพิ่ม"
              />
              <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={submitCustom}>
                ออมเพิ่ม
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default function GoalsPage() {
  const { activeLifeGoals, saveLifeGoal, fxMap, settings } = useStore();
  const { toast } = useUi();

  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [form, setForm] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const goals = useMemo(
    () =>
      activeLifeGoals
        .filter((g) => g.area === 'finance' || !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()))
        .slice()
        .sort((a, b) => {
          const da = a.deadline || '9999-12-31';
          const db = b.deadline || '9999-12-31';
          return da.localeCompare(db);
        }),
    [activeLifeGoals],
  );

  const totals = useMemo(() => {
    let saved = 0;
    let target = 0;
    let monthlyNeed = 0;
    for (const g of goals) {
      const c = Number(g.currentValue) || 0;
      const t = Number(g.targetValue) || 0;
      saved += c;
      target += t;
      const rem = Math.max(0, t - c);
      const dl = deadlineInfo(g.deadline);
      if (rem > 0 && dl.days != null && dl.days > 0) monthlyNeed += rem / Math.max(1, Math.ceil(dl.days / 30));
    }
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
    const doneCount = goals.filter((g) => (Number(g.targetValue) || 0) > 0 && (Number(g.currentValue) || 0) >= (Number(g.targetValue) || 0)).length;
    return { saved: round2(saved), target: round2(target), pct, doneCount, monthlyNeed: round2(monthlyNeed) };
  }, [goals]);

  const deposit = async (goal, addAmt) => {
    if (busyId) return;
    setBusyId(goal.id);
    try {
      const nextVal = round2((Number(goal.currentValue) || 0) + addAmt);
      await saveLifeGoal({ ...goal, currentValue: nextVal });
      toast(`ออมเพิ่ม "${goal.title}" +${fmt(addAmt)} แล้ว`);
    } catch (err) {
      toast(err?.message || 'อัปเดตเป้าหมายไม่สำเร็จ');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <div className="ok-hero__ring">
            <RingGauge
              segments={[{ value: totals.saved, color: 'var(--ok-gold)' }, { value: Math.max(0, totals.target - totals.saved), color: 'rgba(233,202,125,0.18)' }]}
              size={116}
              stroke={10}
              label="ความคืบหน้าการออมรวม"
            >
              <span className="ok-ring__value">{hide ? '••' : `${totals.pct}%`}</span>
              <span className="ok-ring__caption">ออมแล้ว</span>
            </RingGauge>
          </div>
          <div className="ok-hero__main">
            <span className="ok-hero__label">เงินออมรวมทุกเป้าหมาย</span>
            <span className={`ok-hero__value ${hide ? 'is-plain' : ''}`}>{fmt(totals.saved)}</span>
            <span className="ok-hero__alt">เป้าหมายรวม {fmt(totals.target)}</span>
            <span className="ok-pill ok-pill--gold">
              <Sparkles size={13} aria-hidden="true" /> {goals.length} เป้าหมาย · สำเร็จแล้ว {totals.doneCount}
            </span>
          </div>
        </div>
        <div className="ok-actions" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" className="ok-action" onClick={() => setForm({})}>
            <OrbIcon icon={Plus} tone="gold" size={34} />
            <span>เพิ่มเป้าหมาย</span>
          </button>
          <div className="ok-action" style={{ cursor: 'default' }}>
            <OrbIcon icon={Target} tone="emerald" size={34} />
            <span>{totals.monthlyNeed > 0 ? `ควรออม ${fmt(totals.monthlyNeed)}/เดือน` : 'ตั้งเป้าหมายเพื่อวางแผน'}</span>
          </div>
        </div>
      </section>

      {goals.length === 0 ? (
        <div className="ok-empty ok-card">
          <OrbIcon icon={Target} tone="gold" size={54} />
          <span className="ok-empty__title">ยังไม่มีเป้าหมายการออม</span>
          <span className="ok-empty__text">กำหนดจำนวนเงินและวันครบกำหนด ระบบจะแนะนำยอดออมต่อเดือนให้อัตโนมัติ</span>
          <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => setForm({})}>
            <Plus size={15} aria-hidden="true" /> สร้างเป้าหมายแรก
          </button>
        </div>
      ) : (
        <div className="ok-grid">
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} fmt={fmt} hide={hide} onEdit={setForm} onDeposit={deposit} />
          ))}
        </div>
      )}

      {form && <GoalForm initial={form.id ? form : null} onClose={() => setForm(null)} />}
    </>
  );
}
