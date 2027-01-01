/* The numbers behind each tab's summary chart. Pure, so they can be checked without a screen. */

const DAY = 86400000;
const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Where this month's money went: income (and savings, when more went out than came in)
 * on one side; the top 3 categories, the rest and what is left on the other.
 */
export function moneyRiver({ income = 0, byCat = { total: 0, rows: [] } } = {}) {
  const spent = byCat.total;
  const total = Math.max(income, spent);
  if (!(total > 0)) return null;
  const rest = byCat.rows.slice(3).reduce((s, r) => s + r.amount, 0);
  const out = [
    { id: 'left', name: 'ยังเหลือ', amount: Math.max(0, income - spent), tone: 'left' },
    ...byCat.rows.slice(0, 3).map((r, i) => ({ id: r.categoryId, name: r.cat?.name || 'อื่น ๆ', cat: r.cat, amount: r.amount, tone: `s${i + 1}` })),
    { id: 'rest', name: `อีก ${byCat.rows.length - 3} หมวด`, amount: rest, tone: 'rest' },
  ].filter((r) => r.amount > 0);
  return { total, income, spent, fromSavings: Math.max(0, spent - income), out };
}

/**
 * Heights of labelled slots that fill `height`: each at least `min`, and the flows inside
 * them all drawn at one scale, so thickness stays comparable.
 */
export function riverLayout(amounts, height, min) {
  const total = amounts.reduce((s, v) => s + v, 0) || 1;
  let lo = 0;
  let hi = height;
  for (let i = 0; i < 30; i += 1) {
    const s = (lo + hi) / 2;
    if (amounts.reduce((a, v) => a + Math.max(min, (v / total) * s + 4), 0) > height) hi = s;
    else lo = s;
  }
  let y = 0;
  return amounts.map((v) => {
    const thick = (v / total) * lo;
    const slot = Math.max(min, thick + 4);
    const mid = y + slot / 2;
    y += slot;
    return { slot, mid, thick };
  });
}

/** Splits a rectangle into tiles whose areas match the values (largest first), in percent. `ratio` is width / height. */
export function treemap(values, ratio) {
  const out = [];
  const cut = (from, to, x, y, w, h) => {
    if (to - from === 1) { out[from] = { x, y, w, h }; return; }
    const total = values.slice(from, to).reduce((s, v) => s + v, 0);
    let mid = from + 1;
    let acc = values[from];
    while (mid < to - 1 && Math.abs(acc + values[mid] - total / 2) < Math.abs(acc - total / 2)) { acc += values[mid]; mid += 1; }
    const f = acc / total;
    if (w * ratio >= h) { cut(from, mid, x, y, w * f, h); cut(mid, to, x + w * f, y, w * (1 - f), h); }
    else { cut(from, mid, x, y, w, h * f); cut(mid, to, x, y + h * f, w, h * (1 - f)); }
  };
  if (values.length) cut(0, values.length, 0, 0, 100, 100);
  return out;
}

/** Money into and out of one wallet this month, in baht, transfers included. */
export function walletMonthFlow(walletId, activeTx, thb, now = new Date()) {
  let inn = 0;
  let out = 0;
  for (const t of activeTx) {
    const d = new Date(t.date);
    if (t.deletedAt || d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) continue;
    const v = thb(t) || 0;
    if (t.type === 'transfer') {
      if (t.walletId === walletId) out += v;
      if (t.toWalletId === walletId) inn += v;
    } else if (t.walletId === walletId) {
      if (t.type === 'income') inn += v;
      else if (t.type === 'expense') out += v;
    }
  }
  return { in: inn, out };
}

/** How many days of history the records really cover, today included, at most `max`. */
export function recordedDays(activeTx, max, now = new Date()) {
  const today = startOf(now).getTime();
  let oldest = today;
  for (const t of activeTx) {
    const at = new Date(t.date).getTime();
    if (!t.deletedAt && Number.isFinite(at)) oldest = Math.min(oldest, startOf(new Date(at)).getTime());
  }
  return Math.min(max, Math.round((today - oldest) / DAY) + 1);
}

/** Balance for each of the next `days` days if spending keeps its pace and nothing comes in. */
export function cashAhead(balance, perDay, days) {
  return Array.from({ length: days }, (_, i) => Math.max(0, balance - perDay * (i + 1)));
}
