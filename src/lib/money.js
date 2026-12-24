import { round2 } from './format';

export const BASE_CURRENCIES = [
  { code: 'THB', label: 'บาทไทย', hint: '฿ THB', symbol: '฿' },
  { code: 'USD', label: 'ดอลลาร์สหรัฐ', hint: '$ USD', symbol: '$' },
  { code: 'USDT', label: 'เทเธอร์', hint: '₮ USDT', symbol: 'USDT' },
];

export function normalizeBase(code) {
  const c = String(code || 'THB').toUpperCase();
  return BASE_CURRENCIES.some((b) => b.code === c) ? c : 'THB';
}

/** THB per one unit of `code`. */
export function rateToTHB(code, fxMap = {}) {
  const c = String(code || 'THB').toUpperCase();
  if (c === 'THB') return 1;
  const r = Number(fxMap?.[c]);
  if (r > 0) return r;
  if (c === 'USD' || c === 'USDT') return 34.5;
  return 0;
}

export function toBase(amountTHB, base = 'THB', fxMap = {}) {
  const n = Number(amountTHB) || 0;
  if (base === 'THB') return round2(n);
  const r = rateToTHB(base, fxMap);
  return r > 0 ? round2(n / r) : round2(n);
}

export function toTHB(amount, currency = 'THB', fxMap = {}) {
  const n = Number(amount) || 0;
  if (!currency || currency === 'THB') return round2(n);
  const r = rateToTHB(currency, fxMap);
  return r > 0 ? round2(n * r) : 0;
}

const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats a THB amount in the user's display currency, e.g. ฿48,920.00 / $1,420.50 / 1,420.50 USDT. */
export function fmtBase(amountTHB, { base = 'THB', fxMap = {}, hide = false } = {}) {
  if (hide) return '••••••';
  const v = Math.abs(toBase(amountTHB, base, fxMap));
  if (base === 'USD') return `$${nf.format(v)}`;
  if (base === 'USDT') return `${nf.format(v)} USDT`;
  return `฿${nf.format(v)}`;
}

export function fmtSignedBase(amountTHB, opts = {}) {
  const v = Number(amountTHB) || 0;
  const abs = Math.abs(v);
  const label = fmtBase(abs, opts);
  if (opts.hide) return label;
  if (v > 0) return `+${label}`;
  if (v < 0) return `−${label}`;
  return label;
}

/** Native wallet amount with its own currency. */
export function fmtNative(amount, currency = 'THB', hide = false) {
  if (hide) return '••••••';
  const cur = String(currency || 'THB').toUpperCase();
  const abs = Math.abs(Number(amount) || 0);
  if (cur === 'THB') return `฿${nf.format(abs)}`;
  if (cur === 'USD') return `$${nf.format(abs)}`;
  const dec = cur === 'BTC' ? 6 : cur === 'ETH' ? 5 : 2;
  return `${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: dec })} ${cur}`;
}
