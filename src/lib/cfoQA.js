import { budgetLevel, categorySpent, periodTotals, txTHB } from './calc.js';
import { computeCashflowPulse } from './cashflowPulse.js';
import { fmtTHB, monthLabel } from './format.js';
import { compute30DayRunway } from './runwayCalc.js';

/*
 * The AI CFO's questions and answers. Every answer is worked out on the device from
 * the person's own records. When the records cannot support a figure the answer says
 * so and names what to add, rather than showing a guess. No investment advice here.
 */

export const CFO_BASIS = 'คิดจากข้อมูลที่มีตอนนี้';
export const FEW_DATA = 'ยังมีข้อมูลน้อย บันทึกอีก 2–3 รายการ แล้วฉันจะช่วยดูจุดรั่วได้ชัดขึ้น';
export const SAFE_UNKNOWN = 'ตอนนี้ใช้ได้วันนี้ยังคำนวณไม่ครบ ลองตั้งงบหรือบันทึกรายจ่ายก่อน';
const MIN_ENTRIES = 3;

export const CFO_GROUPS = [
  {
    id: 'today',
    label: 'ใช้ได้วันนี้',
    icon: 'stat-cashflow-bars',
    questions: [
      { id: 'safe-today', label: 'วันนี้ใช้ได้เท่าไหร่โดยไม่กระทบเป้า' },
      { id: 'if-pay', label: 'ถ้าจ่ายก้อนนี้ ใช้ได้วันนี้จะเหลือเท่าไหร่', needsAmount: true },
      { id: 'cut-today', label: 'ควรลดอะไรวันนี้เพื่อให้เงินอยู่ได้นานขึ้น' },
    ],
  },
  {
    id: 'health',
    label: 'ภาพรวม',
    icon: 'nav-overview-chart',
    questions: [
      { id: 'left-after-bills', label: 'เงินเดือนนี้เหลือเท่าไหร่หลังจ่ายของจำเป็น' },
      { id: 'health', label: 'สุขภาพการเงินตอนนี้เป็นยังไง' },
      { id: 'vs-last-month', label: 'เดือนนี้ดีกว่าหรือแย่กว่าเดือนก่อน' },
      { id: 'runway', label: 'ถ้าไม่เปลี่ยนอะไร จะใช้เงินได้นานแค่ไหน' },
      { id: 'weekly', label: 'สรุป 7 วันล่าสุด' },
    ],
  },
  {
    id: 'leak',
    label: 'เงินรั่วตรงไหน',
    icon: 'act-search',
    questions: [
      { id: 'top-category', label: 'รายจ่ายหมวดไหนใช้เยอะที่สุดเดือนนี้' },
      { id: 'repeats', label: 'มีรายจ่ายซ้ำ ๆ ที่ควรตัดไหม' },
      { id: 'over-budget', label: 'ใช้เงินเกินงบหมวดไหนบ้าง' },
      { id: 'unneeded', label: 'รายจ่ายที่ไม่จำเป็นเดือนนี้มีอะไรบ้าง' },
    ],
  },
  {
    id: 'goals',
    label: 'เป้าหมาย / ออม',
    icon: 'nav-goals-trophy',
    questions: [
      { id: 'emergency-when', label: 'ถึงเป้าออมฉุกเฉินเมื่อไหร่' },
      { id: 'save-how-much', label: 'ควรออมเดือนละเท่าไหร่ถึงจะทันเป้า' },
      { id: 'debt-or-save', label: 'ตอนนี้ควรโฟกัสจ่ายหนี้หรือออมก่อน' },
    ],
  },
  {
    id: 'next',
    label: 'ทำอะไรต่อ',
    icon: 'badge-sovereign-crest',
    questions: [
      { id: 'one-thing', label: 'ควรทำอะไร 1 อย่างวันนี้เพื่อการเงินดีขึ้น' },
      { id: 'budget-first', label: 'ตั้งงบหมวดไหนก่อนดี' },
      { id: 'make-recurring', label: 'มีอะไรที่ควรตั้งเป็นรายการประจำไหม' },
    ],
  },
];

// Categories people can usually trim. The answer always leaves the call to the person.
const TRIMMABLE = ['exp-alcohol', 'exp-gambling', 'exp-shopping', 'exp-fun'];

const DAY = 86400000;
const time = (t) => new Date(t.date).getTime();
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const within = (txs, from, to) => txs.filter((t) => time(t) >= from && time(t) < to);
const clean = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** Everything the answers need, worked out once per change in the records. */
export function buildCfoData({
  activeTx = [], activeWallets = [], activeBudgets = [], activeRecurring = [], activeLifeGoals = [],
  lifeTasks = [], categories = [], fxMap = {}, settings = {}, now = new Date(),
} = {}) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const input = {
    activeTx, activeWallets, fxMap, now,
    monthlyBudget: Number(settings?.monthlySpendTarget) || Number(settings?.monthlyBudget) || 0,
  };
  const pulse = computeCashflowPulse(input);
  const thb = (t) => txTHB(t, fxMap);
  const nameOf = (id) => categories.find((c) => c.id === id)?.name || 'อื่น ๆ';
  const monthStart = new Date(y, m, 1).getTime();
  const tomorrow = new Date(y, m, now.getDate() + 1).getTime();
  const expenses = activeTx.filter((t) => t.type === 'expense' && Number.isFinite(time(t)) && time(t) < tomorrow);
  const last30 = within(expenses, tomorrow - 30 * DAY, tomorrow);

  const catMap = new Map();
  for (const t of within(expenses, monthStart, tomorrow)) catMap.set(t.categoryId, (catMap.get(t.categoryId) || 0) + thb(t));
  const byCat = [...catMap].map(([id, amount]) => ({ id, amount, name: nameOf(id) })).sort((a, b) => b.amount - a.amount);

  const budgets = activeBudgets
    .filter((b) => Number(b.amount) > 0)
    .map((b) => {
      const spent = categorySpent(activeTx, b.categoryId, y, m, fxMap);
      return { id: b.categoryId, name: nameOf(b.categoryId), amount: Number(b.amount), spent, ...budgetLevel(spent, Number(b.amount)) };
    })
    .sort((a, b) => b.pct - a.pct);

  const monthEnd = `${y}-${String(m + 1).padStart(2, '0')}-31`;
  const bills = compute30DayRunway({ wallets: activeWallets, transactions: activeTx, recurring: activeRecurring, lifeTasks, categories, fxRates: fxMap })
    .upcomingItems.filter((i) => i.type === 'expense' && i.dateYmd <= monthEnd);
  const debts = (Array.isArray(settings?.debtTrackers) ? settings.debtTrackers : [])
    .filter((d) => d.kind !== 'receivable')
    .map((d) => {
      const total = Number(d.totalAmount) || 0;
      const left = Math.max(0, total - (Number(d.paidAmount) || 0));
      const inst = Number(d.totalInstallments) || 0;
      return { title: d.title || 'หนี้', left, due: Math.min(left, inst > 0 ? total / inst : left), dueDay: Number(d.dueDay) || 31 };
    })
    .filter((d) => d.left > 0);

  // How much is left over in a month: past full months when there are any, else this month so far.
  const past = [1, 2, 3].map((i) => periodTotals(activeTx, 'month', new Date(y, m - i, 1), fxMap)).filter((t) => t.income || t.expense);
  const saveRate = past.length ? sum(past, (t) => t.net) / past.length : pulse.netThisMonth;

  const goals = activeLifeGoals
    .filter((g) => g.area === 'finance' || !g.unit || ['บาท', 'THB', '฿'].includes(String(g.unit).trim()))
    .map((g) => {
      const left = Math.max(0, (Number(g.targetValue) || 0) - (Number(g.currentValue) || 0));
      const end = g.deadline ? new Date(`${String(g.deadline).slice(0, 10)}T23:59:59`).getTime() : NaN;
      return {
        title: g.title || 'เป้าหมาย', left, target: Number(g.targetValue) || 0,
        late: Number.isFinite(end) && end < now.getTime(),
        months: Number.isFinite(end) ? Math.max(1, Math.ceil((end - now.getTime()) / (30 * DAY))) : null,
      };
    })
    .filter((g) => g.target > 0);

  const budgeted = !pulse.assumedBurn;
  return {
    input, pulse, now, y, m, thb, nameOf, activeTx, expenses, byCat, budgets, bills, debts, goals, saveRate,
    savePast: past.length, activeRecurring, budgeted, tomorrow,
    yearFormat: settings?.yearFormat,
    count: activeTx.length,
    few: activeTx.length < MIN_ENTRIES,
    hasMoney: pulse.liquid > 0,
    canSpendToday: budgeted || last30.length >= MIN_ENTRIES,
    // A month's spending the records really show, for goals and debt. 0 when unknown.
    monthlySpend: budgeted ? pulse.monthlyBudget : last30.length >= MIN_ENTRIES ? sum(last30, thb) : 0,
  };
}

/** Payments that keep coming back with the same amount, and the ones that span two months or more. */
export function findRepeats(d) {
  const groups = new Map();
  for (const t of d.expenses) {
    if (time(t) < d.tomorrow - 92 * DAY) continue;
    const amount = d.thb(t);
    if (!(amount > 0)) continue;
    const key = `${clean(t.note) || t.categoryId}|${amount}`;
    const g = groups.get(key) || { name: String(t.note || '').trim() || d.nameOf(t.categoryId), categoryId: t.categoryId, amount, days: new Set(), months: new Set(), times: 0 };
    const at = new Date(t.date);
    g.days.add(at.toDateString());
    g.months.add(`${at.getFullYear()}-${at.getMonth()}`);
    g.times += 1;
    groups.set(key, g);
  }
  return [...groups.values()].filter((g) => g.days.size >= 2).sort((a, b) => b.amount * b.times - a.amount * a.times);
}

/**
 * Answer one question. Returns { lines, action } where action names the next step
 * the screen can offer: 'add' (record an entry), 'budget' or 'goals'.
 */
export function answerCfo(id, d, { hide = false, amount = 0 } = {}) {
  const { pulse } = d;
  const b = (v) => (hide ? '฿ ••••' : `${v < 0 ? '−' : ''}${fmtTHB(Math.round(v)).replace(/\.\d+$/, '')}`);
  const say = (lines, action = null) => ({ lines: lines.filter(Boolean), action });
  const guess = pulse.assumedBurn && `ยังไม่ได้ตั้งงบรายเดือน ตัวเลขนี้จึงประมาณว่าใช้เดือนละ ${b(pulse.burn)} ตั้งงบแล้วจะตรงขึ้น`;
  const noMoney = 'ยอดเงินในกระเป๋ารวมเป็น 0 ใส่ยอดเริ่มต้นของกระเป๋าหรือบันทึกรายรับก่อน แล้วจะเห็นตัวเลขนี้';
  const topTrim = d.byCat.find((c) => TRIMMABLE.includes(c.id));
  const monthBills = sum(d.bills, (i) => i.amountTHB);
  const duesLeft = sum(d.debts.filter((x) => x.dueDay >= d.now.getDate()), (x) => x.due);
  const months = pulse.runwayMonths >= 24 ? 'มากกว่า 24 เดือน' : pulse.runwayMonths < 1 ? `ประมาณ ${Math.floor(pulse.runwayMonths * 30)} วัน` : `ประมาณ ${pulse.runwayMonths.toFixed(1)} เดือน`;
  const goalNeed = sum(d.goals.filter((g) => g.left > 0 && g.months && !g.late), (g) => g.left / g.months);
  const over = d.budgets.filter((x) => x.level === 'over');

  switch (id) {
    case 'safe-today': {
      if (!d.canSpendToday) return say([SAFE_UNKNOWN, d.hasMoney && `ตอนนี้เห็นแค่ยอดเงินรวม ${b(pulse.liquid)}`], 'budget');
      if (!d.hasMoney) return say([noMoney], 'add');
      return say([
        `วันนี้ใช้ได้ ${b(pulse.safePerDay)}`,
        `วันนี้จ่ายไปแล้ว ${b(pulse.spentToday)}`,
        pulse.safePerDay <= 0 && 'วันนี้เต็มวงเงินแล้ว ถ้าเลื่อนได้ให้จ่ายวันอื่น',
        monthBills + duesLeft > 0 && `ยังมีบิลและงวดที่ต้องจ่ายในเดือนนี้ ${b(monthBills + duesLeft)} ตัวเลขข้างบนยังไม่ได้หักส่วนนี้`,
        goalNeed > 0 && `ถ้าจะออมให้ทันเป้า ต้องกันไว้เดือนละ ${b(goalNeed)} ตัวเลขข้างบนยังไม่ได้หักส่วนนี้`,
        guess,
      ], pulse.assumedBurn ? 'budget' : null);
    }
    case 'if-pay': {
      if (!d.canSpendToday) return say([SAFE_UNKNOWN], 'budget');
      if (!d.hasMoney) return say([noMoney], 'add');
      if (!(amount > 0)) return say(['ใส่จำนวนเงินที่จะจ่าย แล้วกดคำนวณ']);
      if (amount > pulse.liquid) return say([`ก้อนนี้ ${b(amount)} มากกว่าเงินที่มีอยู่ ${b(pulse.liquid)} ยังจ่ายไม่ได้โดยไม่ยืม`]);
      const after = computeCashflowPulse({
        ...d.input,
        activeTx: [...d.input.activeTx, { type: 'expense', amount, amountTHB: amount, currency: 'THB', fxRate: 1, walletId: d.input.activeWallets[0]?.id, date: d.now.toISOString() }],
      });
      return say([
        `จ่าย ${b(amount)} แล้ว ใช้ได้วันนี้จะเหลือ ${b(after.safePerDay)} จากเดิม ${b(pulse.safePerDay)}`,
        `เงินรวมจะเหลือ ${b(after.liquid)}`,
        pulse.safePerDay <= 0 ? 'วันนี้เต็มวงเงินอยู่แล้ว ถ้าไม่ด่วน ให้รอก่อน' : after.safePerDay <= 0 ? 'ก้อนนี้ทำให้เกินวงเงิน ถ้าไม่ด่วน รอรายรับรอบหน้าหรือแบ่งจ่ายจะปลอดภัยกว่า' : amount > pulse.safePerDay ? `ก้อนนี้มากกว่าที่ใช้ได้วันนี้ เท่ากับใช้เงินล่วงหน้าประมาณ ${Math.ceil(amount / pulse.safePerDay)} วัน` : 'ยังอยู่ในวงเงินของวันนี้',
        guess,
      ], pulse.assumedBurn ? 'budget' : null);
    }
    case 'cut-today': {
      if (d.few || !d.byCat.length) return say([FEW_DATA], 'add');
      const c = topTrim || d.byCat[0];
      const half = c.amount / 2;
      const days = d.canSpendToday && pulse.dailyAllowance > 0 ? Math.floor(half / pulse.dailyAllowance) : 0;
      return say([
        `ลองเริ่มที่หมวด${c.name} เดือนนี้ใช้ไป ${b(c.amount)}`,
        `ถ้าใช้หมวดนี้แค่ครึ่งเดียว จะเหลือเงินเพิ่ม ${b(half)}${days > 0 ? ` เท่ากับใช้เงินได้นานขึ้นประมาณ ${days} วัน` : ''}`,
        !topTrim && 'หมวดนี้อาจมีของจำเป็นอยู่ด้วย ลดเฉพาะส่วนที่เลื่อนได้',
      ]);
    }

    case 'left-after-bills': {
      if (!pulse.monthIncome && !pulse.monthExpense) return say(['เดือนนี้ยังไม่มีรายรับหรือรายจ่าย จึงยังบอกยอดเหลือไม่ได้', FEW_DATA], 'add');
      const left = pulse.netThisMonth - monthBills - duesLeft;
      return say([
        `เดือนนี้จะเหลือ ${b(left)} หลังจ่ายของที่ต้องจ่าย`,
        `รับ ${b(pulse.monthIncome)} จ่ายไปแล้ว ${b(pulse.monthExpense)}`,
        monthBills + duesLeft > 0
          ? `ที่ยังต้องจ่าย: บิลประจำ ${b(monthBills)} งวดหนี้ ${b(duesLeft)}`
          : 'ยังไม่มีบิลประจำหรืองวดหนี้ที่รอจ่ายในเดือนนี้ ถ้ามี ให้เพิ่มไว้ ตัวเลขจะตรงขึ้น',
        !pulse.monthIncome && 'เดือนนี้ยังไม่ได้บันทึกรายรับ ยอดจึงติดลบได้',
      ]);
    }
    case 'health': {
      if (d.few) return say([FEW_DATA, d.hasMoney && `ตอนนี้เห็นยอดเงินรวม ${b(pulse.liquid)}`], 'add');
      const good = [];
      const watch = [];
      (pulse.netThisMonth >= 0 ? good : watch).push(`เดือนนี้${pulse.netThisMonth >= 0 ? 'เหลือ' : 'จ่ายเกินรับ'} ${b(Math.abs(pulse.netThisMonth))}`);
      if (d.canSpendToday) (pulse.runwayMonths >= 3 ? good : watch).push(`เงินที่มีใช้ได้${months}`);
      if (d.budgets.length) (over.length ? watch : good).push(over.length ? `เกินงบ ${over.length} หมวด` : 'ยังไม่มีหมวดไหนเกินงบ');
      if (d.debts.length) watch.push(`มีหนี้คงเหลือ ${b(sum(d.debts, (x) => x.left))}`);
      return say([
        watch.length === 0 ? 'ตอนนี้อยู่ในเกณฑ์ดี' : good.length === 0 ? 'ตอนนี้ควรระวัง' : 'ตอนนี้พอไปได้ แต่มีจุดที่ควรดู',
        good.length && `ที่ดีแล้ว: ${good.join(' · ')}`,
        watch.length && `ที่ควรดู: ${watch.join(' · ')}`,
        d.canSpendToday && guess,
      ]);
    }
    case 'vs-last-month': {
      // Same number of days in both months, so an unfinished month is not flattered.
      const start = new Date(d.y, d.m - 1, 1).getTime();
      const end = Math.min(new Date(d.y, d.m, 1).getTime(), new Date(d.y, d.m - 1, d.now.getDate() + 1).getTime());
      const prev = within(d.activeTx, start, end);
      if (!prev.length) return say(['ยังไม่มีรายการของช่วงเดียวกันในเดือนก่อน จึงยังเทียบไม่ได้', (pulse.monthIncome || pulse.monthExpense) && `เดือนนี้รับ ${b(pulse.monthIncome)} จ่าย ${b(pulse.monthExpense)} เดือนหน้าจะเทียบให้ได้`], 'add');
      const inc = sum(prev.filter((t) => t.type === 'income'), d.thb);
      const exp = sum(prev.filter((t) => t.type === 'expense'), d.thb);
      const diff = pulse.netThisMonth - (inc - exp);
      const gap = pulse.monthExpense - exp;
      return say([
        Math.abs(diff) < 1 ? 'เดือนนี้พอ ๆ กับเดือนก่อน' : `เดือนนี้${diff > 0 ? 'ดีกว่า' : 'แย่กว่า'}เดือนก่อน ${b(Math.abs(diff))}`,
        `ยอดสุทธิเดือนนี้ ${b(pulse.netThisMonth)} เดือนก่อน ${b(inc - exp)}`,
        Math.abs(gap) >= 1 && `รายจ่าย${gap > 0 ? 'เพิ่มขึ้น' : 'ลดลง'} ${b(Math.abs(gap))}`,
        `เทียบวันที่ 1–${d.now.getDate()} ของทั้งสองเดือน`,
      ]);
    }
    case 'runway':
      if (!d.canSpendToday) return say(['ยังบอกไม่ได้ว่าเงินจะอยู่ได้นานแค่ไหน เพราะยังไม่รู้ว่าเดือนหนึ่งใช้เท่าไหร่ ลองตั้งงบหรือบันทึกรายจ่ายก่อน'], 'budget');
      if (!d.hasMoney) return say([noMoney], 'add');
      return say([
        `ถ้าใช้แบบเดิมและไม่มีรายรับเข้ามา เงินจะอยู่ได้${months}`,
        `มีเงิน ${b(pulse.liquid)} ใช้เดือนละ ${b(pulse.burn)}`,
        pulse.runwayMonths < 3 && 'ควรมีเงินสำรองอย่างน้อย 3 เดือน ลดรายจ่ายที่เลื่อนได้ก่อน',
        guess,
      ], pulse.assumedBurn ? 'budget' : null);
    case 'weekly': {
      const week = within(d.activeTx, d.tomorrow - 7 * DAY, d.tomorrow);
      if (!week.length) return say(['7 วันล่าสุดยังไม่มีรายการ'], 'add');
      const inc = sum(week.filter((t) => t.type === 'income'), d.thb);
      const spent = week.filter((t) => t.type === 'expense');
      const exp = sum(spent, d.thb);
      const cats = new Map();
      for (const t of spent) cats.set(t.categoryId, (cats.get(t.categoryId) || 0) + d.thb(t));
      const top = [...cats].sort((p, q) => q[1] - p[1])[0];
      return say([
        `7 วันล่าสุดบันทึก ${week.length} รายการ`,
        `รับ ${b(inc)} จ่าย ${b(exp)} สุทธิ ${b(inc - exp)}`,
        top && `จ่ายมากที่สุดที่หมวด${d.nameOf(top[0])} ${b(top[1])}`,
      ]);
    }

    case 'top-category': {
      if (!d.byCat.length) return say(['เดือนนี้ยังไม่มีรายจ่าย', FEW_DATA], 'add');
      const total = sum(d.byCat, (c) => c.amount);
      const [first, ...rest] = d.byCat;
      return say([
        `หมวด${first.name}ใช้มากที่สุด ${b(first.amount)} คิดเป็น ${Math.round((first.amount / total) * 100)}% ของรายจ่ายเดือนนี้`,
        rest.length && `รองลงมา: ${rest.slice(0, 2).map((c) => `${c.name} ${b(c.amount)}`).join(' · ')}`,
        d.few && FEW_DATA,
      ], d.few ? 'add' : null);
    }
    case 'repeats': {
      const found = findRepeats(d).slice(0, 3);
      const fixed = d.activeRecurring.filter((r) => r.type === 'expense' && r.active !== false && Number(r.amount) > 0);
      if (!found.length && !fixed.length) return say([d.few ? FEW_DATA : 'ยังไม่เจอรายจ่ายที่ยอดซ้ำกันใน 3 เดือนล่าสุด'], d.few ? 'add' : null);
      return say([
        found.length && 'รายจ่ายยอดเดิมที่เจอซ้ำใน 3 เดือนล่าสุด',
        ...found.map((g) => `${g.name} ${b(g.amount)} × ${g.times} ครั้ง รวม ${b(g.amount * g.times)}`),
        fixed.length && `รายการประจำที่ตั้งไว้: ${fixed.slice(0, 3).map((r) => r.note || d.nameOf(r.categoryId)).join(' · ')}`,
        'อันไหนไม่ได้ใช้แล้ว ให้ยกเลิกอันนั้นก่อน',
      ]);
    }
    case 'over-budget': {
      if (!d.budgets.length) return say(['ยังไม่ได้ตั้งงบรายหมวด จึงยังบอกไม่ได้ว่าหมวดไหนเกิน'], 'goals');
      const near = d.budgets.filter((x) => x.level === 'warn');
      return say([
        over.length ? `เกินงบแล้ว ${over.length} หมวด` : 'ยังไม่มีหมวดไหนเกินงบ',
        ...over.slice(0, 3).map((x) => `${x.name} ใช้ ${b(x.spent)} จากงบ ${b(x.amount)} เกิน ${b(x.spent - x.amount)}`),
        near.length && `ใกล้เต็ม: ${near.slice(0, 3).map((x) => `${x.name} ${Math.round(x.pct)}%`).join(' · ')}`,
      ]);
    }
    case 'unneeded': {
      const list = d.byCat.filter((c) => TRIMMABLE.includes(c.id));
      if (!list.length) return say([d.few ? FEW_DATA : 'เดือนนี้ยังไม่มีรายจ่ายในหมวดที่มักลดได้ เช่น ซื้อของ เที่ยว ของเมา พนัน'], d.few ? 'add' : null);
      return say([
        `หมวดที่มักลดได้ รวม ${b(sum(list, (c) => c.amount))}`,
        ...list.map((c) => `${c.name} ${b(c.amount)}`),
        'ฉันดูจากชื่อหมวดเท่านั้น อันไหนจำเป็นจริง คุณเป็นคนตัดสิน',
      ]);
    }

    case 'emergency-when': {
      const g = d.goals.find((x) => /ฉุกเฉิน|สำรอง|emergency/i.test(x.title));
      if (!g) return say(['ยังไม่มีเป้าออมฉุกเฉิน', d.monthlySpend > 0 ? `เริ่มที่ 3 เดือนของรายจ่ายก็พอ คือประมาณ ${b(d.monthlySpend * 3)}` : 'ตั้งงบหรือบันทึกรายจ่ายก่อน แล้วฉันจะช่วยบอกว่าควรตั้งเป้าเท่าไหร่'], 'goals');
      if (g.left <= 0) return say([`${g.title} ครบเป้า ${b(g.target)} แล้ว`]);
      if (d.saveRate <= 0) return say([`${g.title} ยังขาด ${b(g.left)}`, 'ตอนนี้ยังไม่มีเงินเหลือต่อเดือน จึงยังบอกวันที่จะถึงเป้าไม่ได้']);
      const n = Math.ceil(g.left / d.saveRate);
      return say([
        n > 120 ? `${g.title} จะใช้เวลานานกว่า 10 ปี ลองลดเป้าหรือออมเพิ่ม` : `${g.title} น่าจะครบประมาณ${monthLabel(new Date(d.y, d.m + n, 1).getFullYear(), new Date(d.y, d.m + n, 1).getMonth(), d.yearFormat)} อีก ${n} เดือน`,
        `ยังขาด ${b(g.left)} ถ้าออมได้เดือนละ ${b(d.saveRate)}`,
        d.savePast ? `ยอดออมนี้มาจากเงินเหลือเฉลี่ย ${d.savePast} เดือนก่อน` : 'ยอดออมนี้มาจากเงินเหลือของเดือนนี้เดือนเดียว อาจเปลี่ยนได้',
      ]);
    }
    case 'save-how-much': {
      const open = d.goals.filter((g) => g.left > 0);
      if (!open.length) return say([d.goals.length ? 'เป้าที่ตั้งไว้ครบหมดแล้ว' : 'ยังไม่มีเป้าออม ตั้งยอดกับวันที่ แล้วฉันจะคิดให้ว่าต้องออมเดือนละเท่าไหร่'], 'goals');
      const dated = open.filter((g) => g.months && !g.late);
      const need = sum(dated, (g) => g.left / g.months);
      return say([
        dated.length ? `ควรออมเดือนละ ${b(need)} ถึงจะทันเป้า` : 'เป้ายังไม่มีวันที่ที่ใช้ได้ ใส่วันเป้าหมายก่อน แล้วฉันจะคิดยอดต่อเดือนให้',
        ...dated.slice(0, 3).map((g) => `${g.title} ขาด ${b(g.left)} เหลือ ${g.months} เดือน ออมเดือนละ ${b(g.left / g.months)}`),
        open.some((g) => g.late) && `เลยวันเป้าหมายแล้ว: ${open.filter((g) => g.late).map((g) => g.title).join(' · ')} ควรเลื่อนวันใหม่`,
        dated.length && !d.few && (d.saveRate >= need ? `เงินเหลือต่อเดือนตอนนี้ ${b(d.saveRate)} พอสำหรับยอดนี้` : `เงินเหลือต่อเดือนตอนนี้ ${b(d.saveRate)} ยังขาดอีก ${b(need - d.saveRate)}`),
      ], dated.length ? null : 'goals');
    }
    case 'debt-or-save': {
      if (!d.debts.length) return say(['ยังไม่มีหนี้ที่บันทึกไว้ จึงแนะนำให้ออมก่อน', 'ถ้ามีหนี้ ให้เพิ่มไว้ในหน้าเป้าหมาย แล้วฉันจะดูให้ใหม่'], 'goals');
      const due = sum(d.debts, (x) => x.due);
      const first = [...d.debts].sort((p, q) => p.left - q.left)[0];
      const facts = `หนี้คงเหลือ ${b(sum(d.debts, (x) => x.left))} งวดเดือนนี้ ${b(due)}`;
      const rate = 'แอปยังไม่รู้ดอกเบี้ย ถ้าก้อนไหนดอกแพง เช่น บัตรเครดิต ให้จ่ายก้อนนั้นก่อน';
      if (!d.monthlySpend) return say(['จ่ายงวดให้ครบก่อน ส่วนที่เหลือค่อยออม', facts, rate, 'บันทึกรายจ่ายเพิ่มหรือตั้งงบ แล้วฉันจะบอกได้ว่าเงินสำรองพอหรือยัง'], 'add');
      return say(pulse.liquid - due < d.monthlySpend
        ? ['จ่ายงวดให้ครบ แล้วเก็บเงินสำรองให้ได้ 1 เดือนก่อน', facts, `เงินที่มี ${b(pulse.liquid)} ยังไม่ถึงรายจ่าย 1 เดือน ${b(d.monthlySpend)} หลังจ่ายงวด`, rate]
        : ['โฟกัสจ่ายหนี้ก่อน เพราะเงินสำรองพอเกิน 1 เดือนแล้ว', facts, `ก้อนที่ปิดได้เร็วที่สุดคือ ${first.title} เหลือ ${b(first.left)}`, rate]);
    }

    case 'one-thing':
      if (d.few) return say(['บันทึกรายจ่ายของวันนี้ 1 รายการ', FEW_DATA], 'add');
      if (d.hasMoney && monthBills + duesLeft > pulse.liquid) return say([`กันเงินไว้จ่ายบิลก่อน เดือนนี้ยังต้องจ่าย ${b(monthBills + duesLeft)} แต่มีเงิน ${b(pulse.liquid)}`]);
      if (over.length) return say([`ลดรายจ่ายหมวด “${over[0].name}” ก่อน เพราะเดือนนี้เกินงบแล้ว ${b(over[0].spent - over[0].amount)}`]);
      if (!d.budgeted) return say(['ตั้งงบรายเดือน', 'พอมีงบ ตัวเลขใช้ได้วันนี้จะคิดจากงบของคุณ ไม่ใช่ค่าประมาณ'], 'budget');
      if (!d.goals.length) return say(['ตั้งเป้าออมฉุกเฉิน 1 เป้า', d.monthlySpend > 0 && `เริ่มที่ 3 เดือนของรายจ่าย ประมาณ ${b(d.monthlySpend * 3)}`], 'goals');
      return say(pulse.safePerDay > 0
        ? [`ใช้วันนี้ไม่เกิน ${b(pulse.safePerDay)}`, 'ทำได้ทุกวัน งบเดือนนี้จะไม่เกิน']
        : ['วันนี้งดจ่ายของที่เลื่อนได้', 'วงเงินของวันนี้หมดแล้ว']);
    case 'budget-first': {
      if (d.few || !d.byCat.length) return say([FEW_DATA], 'add');
      const c = d.byCat.find((x) => !d.budgets.some((q) => q.id === x.id));
      if (!c) return say(['ทุกหมวดที่ใช้เดือนนี้มีงบแล้ว']);
      const last = sum(within(d.expenses, new Date(d.y, d.m - 1, 1).getTime(), new Date(d.y, d.m, 1).getTime()).filter((t) => t.categoryId === c.id), d.thb);
      return say([
        `เริ่มที่หมวด${c.name} เพราะใช้มากที่สุดในหมวดที่ยังไม่มีงบ เดือนนี้ ${b(c.amount)}`,
        last > 0 ? `เดือนก่อนใช้ ${b(last)} ใช้ยอดนี้เป็นงบตั้งต้นได้` : 'ยังไม่มียอดของเดือนก่อน ตั้งไว้คร่าว ๆ ก่อน แล้วค่อยปรับเดือนหน้า',
      ], 'goals');
    }
    case 'make-recurring': {
      const known = (g) => d.activeRecurring.some((r) => Math.abs(Number(r.amount) - g.amount) < 1 && (r.categoryId === g.categoryId || clean(r.note) === clean(g.name)));
      const list = findRepeats(d).filter((g) => g.months.size >= 2 && !known(g)).slice(0, 3);
      if (!list.length) return say([d.few ? FEW_DATA : 'ยังไม่เจอรายจ่ายยอดเดิมที่จ่ายข้ามเดือน พอบันทึกครบ 2 เดือนจะเห็นชัดขึ้น'], d.few ? 'add' : null);
      return say(['รายการนี้จ่ายยอดเดิมมากกว่า 1 เดือน ตั้งเป็นรายการประจำได้', ...list.map((g) => `${g.name} ${b(g.amount)} เจอ ${g.months.size} เดือน`)], 'goals');
    }
    default:
      return say([FEW_DATA], 'add');
  }
}
