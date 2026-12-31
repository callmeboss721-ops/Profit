import { useEffect, useMemo, useRef, useState } from 'react';
import IsleStage from '../components/IsleStage';
import { AiArt } from '../components/TabArt';
import { useStore } from '../lib/store';
import { balanceTrend } from '../lib/cashflowPulse';
import { answerCfo, buildCfoData, CFO_BASIS, CFO_GROUPS } from '../lib/cfoQA';
import { fmtTHB } from '../lib/format';
import { Menu26Icon } from '../components/ui';
import { Curve } from '../components/V22Kit';

// The next step an answer can offer.
const ACTIONS = { add: 'บันทึกรายการ', budget: 'ตั้งงบเดือนนี้', goals: 'เปิดหน้าเป้าหมายและงบ' };

export default function V17AiCfo({ openCloudHub, openQuickAdd, openBudget, go }) {
  const { activeTx, activeWallets, activeBudgets, activeRecurring, activeLifeGoals, lifeTasks, categories, fxMap, settings } = useStore();
  const hide = Boolean(settings?.hideBalance);
  // The records changing is also what moves "today" on for a screen left open.
  const now = useMemo(() => new Date(), [activeTx]);

  const [groupId, setGroupId] = useState('today');
  const [topic, setTopic] = useState('safe-today');
  const [thinking, setThinking] = useState(false);
  const [amountText, setAmountText] = useState('');
  const [paying, setPaying] = useState(0);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const data = useMemo(
    () => buildCfoData({ activeTx, activeWallets, activeBudgets, activeRecurring, activeLifeGoals, lifeTasks, categories, fxMap, settings, now }),
    [activeTx, activeWallets, activeBudgets, activeRecurring, activeLifeGoals, lifeTasks, categories, fxMap, settings, now],
  );
  const { pulse } = data;
  const group = CFO_GROUPS.find((g) => g.id === groupId);
  const question = group.questions.find((q) => q.id === topic);
  const answer = useMemo(() => answerCfo(topic, data, { hide, amount: paying }), [topic, data, hide, paying]);

  const ask = (id, amount = 0) => {
    if (thinking) return;
    setTopic(id);
    setPaying(amount);
    setThinking(true);
    clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setThinking(false), 650);
  };
  const pickGroup = (g) => {
    if (thinking || g.id === groupId) return;
    setGroupId(g.id);
    ask(g.questions[0].id);
  };

  const trend = useMemo(
    () => balanceTrend({ activeTx, activeWallets, fxMap, balance: pulse.liquid, now }),
    [activeTx, activeWallets, fxMap, pulse.liquid, now],
  );

  const doNext = {
    add: openQuickAdd && (() => openQuickAdd('expense')),
    budget: openBudget,
    goals: go && (() => go('goals')),
  };

  const signals = [
    { label: 'กระเป๋าเงินที่ใช้งาน', value: `${activeWallets.length} ใบ`, icon: 'nav-portfolio-emerald' },
    { label: 'รายการในสมุดบัญชี', value: `${activeTx.length} รายการ`, icon: 'nav-overview-chart' },
    { label: 'งบรายหมวดที่ตั้งไว้', value: `${activeBudgets.length} หมวด`, icon: 'act-budget-target' },
    { label: 'รายการประจำ (รายเดือน)', value: `${activeRecurring.filter((r) => r.type === 'expense' && Number(r.amount) > 0).length} รายการ`, icon: 'cat-subscription-repeat' },
    { label: 'เป้าหมายการออม', value: `${activeLifeGoals.length} เป้าหมาย`, icon: 'nav-goals-trophy' },
  ];

  return (
    <div className="v17-stack" data-layer="screen/ai-cfo">
      <section aria-label="ผู้ช่วยการเงิน" className="v22-hero">
        <IsleStage label="ใช้ได้วันนี้" hide={hide} value={!data.canSpendToday ? '฿ –' : hide ? '฿ ••••' : fmtTHB(pulse.safePerDay).replace(/\.\d+$/, '')} sub={data.canSpendToday ? null : 'ตั้งงบหรือบันทึกรายจ่ายก่อน'}>
          <AiArt game busy={thinking} />
        </IsleStage>
        <h2 className="v22-headline">นกฮูกพร้อมแล้ว ถามมาได้เลย</h2>
        <p className="v17-note">คำตอบคิดจากรายการที่บันทึกไว้ ยิ่งบันทึกมาก คำตอบยิ่งตรง</p>
      </section>

      <section aria-label="ตัวเลขสำคัญ" className="v22-duo">
        <div className="v17-card">
          <span className="v17-note">เงินอยู่ได้</span>
          <b className="v22-stat">{!data.canSpendToday || !data.hasMoney ? '–' : `${pulse.runwayMonths >= 24 ? '24+' : pulse.runwayMonths.toFixed(1)} เดือน`}</b>
          <Curve points={trend} height={56} tone="violet" label="กราฟยอดเงิน 14 วัน" />
        </div>
        <div className="v17-card">
          <span className="v17-note">เดือนนี้เหลือสุทธิ</span>
          <b className="v22-stat">{hide ? '••••' : `${pulse.netThisMonth < 0 ? '−' : ''}${fmtTHB(pulse.netThisMonth).replace(/\.\d+$/, '')}`}</b>
          <div className="v22-bars" aria-hidden="true">
            {[
              ['emerald', 'รับ', pulse.monthIncome],
              ['ruby', 'จ่าย', pulse.monthExpense],
            ].map(([tone, label, v]) => (
              <span key={tone}>
                <i className={`v22-tone--${tone}`} style={{ width: `${(v / Math.max(1, pulse.monthIncome, pulse.monthExpense)) * 100}%` }} />
                <em>{label}</em>
              </span>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="ถาม AI CFO" className="v17-card">
        <div className="cfo-groups" role="group" aria-label="เรื่องที่อยากถาม">
          {CFO_GROUPS.map((g) => (
            <button key={g.id} type="button" className="cfo-group" aria-pressed={g.id === groupId} disabled={thinking} onClick={() => pickGroup(g)}>
              <Menu26Icon name={g.icon} size={20} />
              <span>{g.label}</span>
            </button>
          ))}
        </div>
        <div className="v22-topics" role="group" aria-label={`คำถามเรื่อง${group.label}`}>
          {group.questions.map((q) => (
            <button key={q.id} type="button" className="v17-btn-cyan" aria-pressed={topic === q.id} disabled={thinking} onClick={() => ask(q.id)}>
              <span>{q.label}</span>
            </button>
          ))}
        </div>

        {question?.needsAmount && (
          <form
            className="cfo-amount"
            onSubmit={(e) => {
              e.preventDefault();
              ask(topic, Number(amountText.replace(/,/g, '')) || 0);
            }}
          >
            <label htmlFor="cfo-pay">จะจ่ายเท่าไหร่ (บาท)</label>
            <div>
              <input id="cfo-pay" className="num" inputMode="decimal" autoComplete="off" placeholder="เช่น 1,500" value={amountText} onChange={(e) => setAmountText(e.target.value.replace(/[^\d.,]/g, ''))} />
              <button type="submit" className="v17-btn-soft" disabled={thinking || !(Number(amountText.replace(/,/g, '')) > 0)}>คำนวณ</button>
            </div>
          </form>
        )}

        <div className="v17-ai-reply" role="status" aria-live="polite" aria-busy={thinking}>
          {thinking ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <span className="v22-wave" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ '--i': i }} />)}</span>
              <span>กำลังคิดจากรายการล่าสุด…</span>
            </span>
          ) : (
            <>
              {answer.lines.map((l, i) => <span key={`${topic}${i}`} className={`v22-line ${i === 0 ? 'cfo-lead' : ''}`} style={{ '--i': i }}>{l}</span>)}
              <span className="v22-line cfo-basis" style={{ '--i': answer.lines.length }}>{CFO_BASIS} ({data.count} รายการ)</span>
            </>
          )}
        </div>
        {!thinking && doNext[answer.action] && (
          <button type="button" className="v17-btn-soft cfo-next" onClick={doNext[answer.action]}>{ACTIONS[answer.action]}</button>
        )}

        {openCloudHub && (
          <button type="button" className="v17-link" style={{ marginTop: 10 }} onClick={openCloudHub}>
            <Menu26Icon name="act-cloud-sync" size={18} />
            <span>เชื่อม AI เพื่อถามลึกขึ้น</span>
          </button>
        )}
      </section>

      <section aria-label="ข้อมูลที่ AI ใช้คิด" className="v17-card">
        <div className="v17-card-head">
          <h2 className="v17-h">ข้อมูลที่ AI ใช้คิด: {data.count} รายการ</h2>
        </div>
        <p className="v17-note">อัปเดตอัตโนมัติเมื่อมีรายการใหม่</p>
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
    </div>
  );
}
