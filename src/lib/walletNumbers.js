// Full account and card numbers of a wallet. Older wallets hold only `last4`.

const digits = (v) => String(v || '').replace(/\D/g, '');

/** Cleans the number fields of a wallet and derives `last4`, which slip matching uses. */
export function cleanWalletNumbers(w) {
  const crypto = w.group === 'crypto';
  const accountNo = crypto ? String(w.accountNo || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 128) : digits(w.accountNo).slice(0, 20);
  const cardNo = crypto ? '' : digits(w.cardNo).slice(0, 19);
  const exp = crypto ? '' : digits(w.cardExp).slice(0, 4);
  const holderName = crypto ? '' : String(w.holderName || '').trim().slice(0, 60);
  const last4 = [crypto ? '' : accountNo, cardNo, digits(w.last4)].find((n) => n.length >= 4);
  return {
    accountNo: accountNo || null,
    cardNo: cardNo || null,
    cardExp: exp.length === 4 ? `${exp.slice(0, 2)}/${exp.slice(2)}` : null,
    holderName: holderName || null,
    last4: last4 ? last4.slice(-4) : null,
  };
}

const groups4 = (n) => n.replace(/(.{4})(?=.)/g, '$1 ');

export function formatCardNo(value) {
  return groups4(digits(value).slice(0, 19));
}

/** Thai layout: 123-4-56789-0 for banks, 081-234-5678 for phone-number wallets. */
export function formatAccountNo(value, group = 'bank') {
  if (group === 'crypto') return String(value || '');
  const n = digits(value);
  if (group === 'ewallet' && n.length === 10) return `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`;
  if (n.length === 10) return `${n.slice(0, 3)}-${n.slice(3, 4)}-${n.slice(4, 9)}-${n.slice(9)}`;
  return n.length > 10 ? groups4(n) : n;
}

export function formatCardExp(value) {
  const n = digits(value).slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}

/** One-line number for lists: the whole account number, else the whole card number, else the saved ending. */
export function walletNumberLabel(w) {
  if (w?.accountNo) return formatAccountNo(w.accountNo, w.group);
  if (w?.cardNo) return formatCardNo(w.cardNo);
  return w?.last4 ? `ลงท้าย ${w.last4}` : '';
}

/** Slips show either the last 4 digits or, on Thai bank accounts, the 4 before the final digit (xxx-x-x1234-x). */
export function walletHasDigits(w, four) {
  if (!w || !four) return false;
  if (w.last4 === four) return true;
  const acct = w.group === 'crypto' ? '' : digits(w.accountNo);
  return acct.endsWith(four) || (acct.length === 10 && acct.slice(5, 9) === four) || digits(w.cardNo).endsWith(four);
}
