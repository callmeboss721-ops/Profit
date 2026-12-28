/**
 * Shared 1-Line Natural Financial Command Parser (isomorphic: Node server/bot.js + Browser UI)
 * Examples supported:
 *  - "กาแฟอเมซอน 65 kbank" -> expense, 65 THB, exp-food, CAFE_AMAZON, KBANK
 *  - "+50000 เงินเดือน scb" -> income, 50000 THB, inc-salary, SCB
 *  - "รับเงินลูกค้า 12500 bbl" -> income, 12500 THB, inc-sales, BBL
 *  - "เติมน้ำมัน ปตท 1200 ktc" -> expense, 1200 THB, exp-travel, PTT, KTC
 *  - "ซื้อเหรียญ 150 usdt" -> expense, 150 USDT, USDT
 */
import { detectMerchantCode } from './merchantRules.js';

// `\b` only works around ASCII word characters, so Thai aliases must be matched without it.
const alias = (ascii = [], thai = []) =>
  new RegExp([...(ascii.length ? [`\\b(?:${ascii.join('|')})\\b`] : []), ...thai].join('|'), 'i');

const WALLET_ALIASES = [
  { code: 'KBANK', rx: alias(['kbank', 'kplus', 'k\\+'], ['กสิกร', 'เคพลัส']) },
  { code: 'SCB', rx: alias(['scb'], ['ไทยพาณิชย์', 'แม่มณี']) },
  { code: 'KKP', rx: alias(['kkp'], ['เกียรตินาคิน', 'ภัทร']) },
  { code: 'DIME', rx: alias(['dime'], ['ไดม์']) },
  { code: 'BBL', rx: alias(['bbl'], ['กรุงเทพ', 'บัวหลวง']) },
  { code: 'KTB', rx: alias(['ktb', 'next'], ['กรุงไทย']) },
  { code: 'PAOTANG', rx: alias(['paotang'], ['เป๋าตัง']) },
  { code: 'BAY', rx: alias(['bay', 'krungsri', 'kma'], ['กรุงศรี']) },
  { code: 'KEPT', rx: alias(['kept'], ['เคปท์']) },
  { code: 'TTB', rx: alias(['ttb'], ['ทีทีบี', 'ทหารไทย']) },
  { code: 'GSB', rx: alias(['gsb', 'mymo'], ['ออมสิน']) },
  { code: 'UOB', rx: alias(['uob', 'tmrw'], ['ยูโอบี']) },
  { code: 'CIMBT', rx: alias(['cimb', 'cimbt'], ['ซีไอเอ็มบี']) },
  { code: 'TISCO', rx: alias(['tisco'], ['ทิสโก้']) },
  { code: 'LHBANK', rx: alias(['lhbank', 'lhb'], ['แลนด์แอนด์เฮ้าส์']) },
  { code: 'INNOVESTX', rx: alias(['innovestx', 'invx']) },
  { code: 'MAKE', rx: alias(['make'], ['เมค']) },
  { code: 'KTC', rx: alias(['ktc'], ['เคทีซี']) },
  { code: 'TRUEMONEY', rx: alias(['truemoney', 'truewallet', 'tmn'], ['ทรูมันนี่', 'ทรูวอลเล็ท']) },
  { code: 'SHOPEEPAY', rx: alias(['shopeepay'], ['ช้อปปี้เพย์']) },
  { code: 'LINEPAY', rx: alias(['linepay'], ['ไลน์เพย์']) },
  { code: 'YOUTRIP', rx: alias(['youtrip'], ['ยูทริป']) },
  { code: 'PAYPAL', rx: alias(['paypal'], ['เพย์พาล']) },
  { code: 'BINANCE_TH', rx: alias(['binanceth', 'binance_th'], ['กัลฟ์ไบแนนซ์']) },
  { code: 'BINANCE', rx: alias(['binance'], ['ไบแนนซ์']) },
  { code: 'PHANTOM', rx: alias(['phantom'], ['แฟนทอม']) },
  { code: 'BITGET_WALLET', rx: alias(['bitgetwallet', 'bitget_wallet', 'bitkeep'], ['บิทเก็ตวอลเล็ท']) },
  { code: 'BITGET', rx: alias(['bitget'], ['บิทเก็ต']) },
  { code: 'OKX_WALLET', rx: alias(['okxwallet', 'okx_wallet']) },
  { code: 'OKX', rx: alias(['okx'], ['โอเคเอ็กซ์']) },
  { code: 'BYBIT', rx: alias(['bybit'], ['บายบิท']) },
  { code: 'METAMASK', rx: alias(['metamask'], ['เมตามาสก์']) },
  { code: 'TRUST', rx: alias(['trustwallet', 'trust'], ['ทรัสต์']) },
  { code: 'BITKUB', rx: alias(['bitkub'], ['บิทคับ']) },
  { code: 'ORBIX', rx: alias(['orbix'], ['ออร์บิกซ์']) },
  { code: 'MAXBIT', rx: alias(['maxbit'], ['แม็กซ์บิท']) },
  { code: 'COINBASE', rx: alias(['coinbase'], ['คอยน์เบส']) },
  { code: 'LEDGER', rx: alias(['ledger'], ['เลดเจอร์']) },
  { code: 'BTC', rx: alias(['btc', 'bitcoin'], ['บิตคอยน์']) },
  { code: 'ETH', rx: alias(['eth', 'ethereum'], ['อีเธอเรียม']) },
  { code: 'SOL', rx: alias(['sol', 'solana'], ['โซลานา']) },
  { code: 'USDC', rx: alias(['usdc']) },
  { code: 'USDT', rx: alias(['usdt', 'tether'], ['คริปโต']) },
  { code: 'CASH', rx: alias(['cash'], ['เงินสด']) },
];

// Payment-method words say how the user paid, not what they bought, so keep
// them out of the saved note when descriptive words remain.
const PAYMENT_TOKEN_RX = [
  alias(['promptpay'], ['พร้อมเพย์']),
  alias(['visa'], ['วีซ่า']),
  alias(['mastercard'], []),
];

// Ids must exist in categories.js: an unknown id used to fall back to the first category (ค่าข้าว).
// First match wins, so specific rules come before broad ones.
export const EXPENSE_CAT_RULES = [
  { id: 'exp-ads', rx: /โฆษณา|ยิงแอด|บูสต์โพสต์|\bads\b/i },
  { id: 'exp-tax', rx: /ภาษี|สรรพากร|ประกันสังคม/i },
  { id: 'exp-food', rx: /กาแฟ|ข้าว|อาหาร|ชาไข่มุก|ชานม|ขนม|มื้อ|ก๋วยเตี๋ยว|หมูกระทะ|ชาบู|บุฟเฟต์|น้ำดื่ม|เซเว่น|7-11|cafe|coffee|food|lunch|dinner|lineman/i },
  { id: 'exp-travel', rx: /น้ำมัน|ปตท|บางจาก|เชลล์|ทางด่วน|รถไฟฟ้า|\bbts\b|\bmrt\b|แท็กซี่|วิน(?!เทจ|โดว)|เดินทาง|จอดรถ|\bgrab\b|\bbolt\b|ค่ารถ|โรงแรม|ตั๋วเครื่องบิน|ตั๋วรถ/i },
  { id: 'exp-utility', rx: /ค่าไฟ|ค่าน้ำ|ค่าเน็ต|โทรศัพท์|บิล|ส่วนกลาง|\bpea\b|\bmea\b|\bais\b|\btrue\b|\bdtac\b|\b3bb\b/i },
  { id: 'exp-tools', rx: /เซิร์ฟเวอร์|โดเมน|ซอฟต์แวร์|chatgpt|vercel|notion|icloud|\bapple\b/i },
  { id: 'exp-labor', rx: /ลูกน้อง|จ้างงาน/i },
  { id: 'exp-health', rx: /(?:^|\s|ซื้อ|ค่า|ร้าน)ยา(?=$|\s|แก้|ลด|คุม)|หาหมอ|คลินิก|โรงพยาบาล|ฟิตเนส|วิตามิน|ทำฟัน|สุขภาพ|ประกันชีวิต/i },
  { id: 'exp-fun', rx: /ดูหนัง|เกม|ปาร์ตี้|เที่ยว|ตั๋ว|netflix|youtube|spotify|บันเทิง/i },
  { id: 'exp-shopping', rx: /ช้อป|เสื้อผ้า|รองเท้า|ของใช้|shopee|lazada|tiktok|\bcentral\b|\bikea\b|uniqlo|ซื้อของ/i },
];

export const INCOME_CAT_RULES = [
  { id: 'inc-salary', rx: /เงินเดือน|โบนัส|salary|bonus/i },
  { id: 'inc-interest', rx: /ปันผล|ดอกเบี้ย|dividend/i },
  { id: 'inc-fx', rx: /กำไรหุ้น|คริปโต|เทรด|profit/i },
  { id: 'inc-sales', rx: /ขายของ|ลูกค้า|ค่าจ้าง|ฟรีแลนซ์|คอมมิชชั่น|รับงาน|ยอดขาย/i },
];

export function parseQuickCommandLine(rawInput, { wallets = [], categories = [] } = {}) {
  const raw = String(rawInput || '').trim();
  if (!raw || raw.startsWith('/')) return null;

  // Must contain a standalone positive number (amount) and NOT look like a date/time only
  let working = raw;

  // Detect explicit income / expense prefix or keywords
  // (`\b` can't guard Thai words, so exclude "รับประทาน" explicitly instead of using รับ\b)
  const INCOME_PREFIX = /^(?:\+|รับ(?!ประทาน)|รายรับ|เข้า(?!ใจ)|in\b)/i;
  const EXPENSE_PREFIX = /^(?:-|จ่าย|รายจ่าย|ซื้อ|out\b)/i;
  // Strip only symbols/English prefixes or a stand-alone Thai prefix word so verbs like "รับงาน" stay in the note
  const STRIP_INCOME = /^(?:\+|in\b|(?:รับ|รายรับ|เข้า)(?=\s|$))\s*/i;
  const STRIP_EXPENSE = /^(?:-|out\b|(?:จ่าย|รายจ่าย|ซื้อ)(?=\s|$))\s*/i;
  let isIncome = false;
  let hadPrefix = false;
  if (INCOME_PREFIX.test(working)) {
    isIncome = true;
    hadPrefix = true;
    working = working.replace(STRIP_INCOME, '').trim();
  } else if (EXPENSE_PREFIX.test(working)) {
    isIncome = false;
    hadPrefix = true;
    working = working.replace(STRIP_EXPENSE, '').trim();
  } else if (/เงินเดือน|โบนัส|ปันผล|ลูกค้าโอน|รับเงิน|ขายได้|ได้เงิน/.test(working)) {
    isIncome = true;
  }

  // Detect currency (USDT vs THB)
  let currency = /\busdt\b/i.test(working) ? 'USDT' : 'THB';

  // Extract wallet alias if present
  let providerHint = null;
  for (const wa of WALLET_ALIASES) {
    if (wa.rx.test(working)) {
      providerHint = wa.code;
      // Only strip English/short wallet code tokens from note if there are other descriptive words
      const stripped = working.replace(wa.rx, ' ').replace(/\s+/g, ' ').trim();
      if (stripped.replace(/[\d,.\s฿]/g, '').length >= 2) {
        working = stripped;
      }
      break;
    }
  }

  for (const rx of PAYMENT_TOKEN_RX) {
    if (!rx.test(working)) continue;
    const stripped = working.replace(rx, ' ').replace(/\s+/g, ' ').trim();
    if (stripped.replace(/[\d,.\s฿]/g, '').length >= 2) working = stripped;
    break;
  }

  // Extract amount token (supports 65, 1,250.50, ฿120, 120บาท, 50usdt)
  const amtRx = /(?:^|\s)(?:฿\s*)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,4}))?\s*(?:บาท|บ\.|thb|usdt)?(?=\s|$)/i;
  const m = working.match(amtRx);
  if (!m) return null;

  const numStr = `${m[1].replace(/,/g, '')}${m[2] ? `.${m[2]}` : ''}`;
  const amount = parseFloat(numStr);
  if (!(amount > 0) || amount > 1_000_000_000) return null;

  // Clean note by removing the matched amount phrase
  let note = working
    .replace(m[0], ' ')
    .replace(/\b(บาท|บ\.|thb|usdt)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Require at least some descriptive text OR an explicit +/-/provider so random bare numbers aren't misfired in chat
  const hadExplicitSignOrWallet =
    Boolean(providerHint) || hadPrefix || /^[+-]/.test(raw) || /\b(บาท|บ\.|thb|usdt)\b/i.test(raw);
  if (!note && !hadExplicitSignOrWallet) return null;

  const type = isIncome ? 'income' : 'expense';
  const merchantCode = type === 'expense' ? detectMerchantCode(note) || null : null;

  // Match category
  let categoryId = type === 'income' ? 'inc-other' : 'exp-other';
  const rules = type === 'income' ? INCOME_CAT_RULES : EXPENSE_CAT_RULES;
  // Only the cleaned note: the wallet name in the raw line (truemoney) is not what was bought.
  for (const r of rules) {
    if (r.rx.test(note || raw)) {
      categoryId = r.id;
      break;
    }
  }
  if (categories.length > 0) {
    const activeCats = categories.filter((c) => !c.deletedAt && c.type === type);
    const exactNameCat = activeCats.find((c) => c.name && note.toLowerCase().includes(c.name.toLowerCase()));
    if (exactNameCat) categoryId = exactNameCat.id;
    else if (!activeCats.some((c) => c.id === categoryId) && activeCats[0]) {
      // The person removed that category: "other" is honest, the first one in the list is a wrong guess.
      const other = type === 'income' ? 'inc-other' : 'exp-other';
      categoryId = (activeCats.find((c) => c.id === other) || activeCats[0]).id;
    }
  }

  // Match wallet
  const activeWallets = wallets.filter((w) => !w.deletedAt);
  let matchedWallet = null;
  if (providerHint) {
    matchedWallet = activeWallets.find((w) => w.providerCode === providerHint) || null;
  }
  if (!matchedWallet && note) {
    matchedWallet = activeWallets.find((w) => w.name && raw.toLowerCase().includes(w.name.toLowerCase())) || null;
  }
  if (!matchedWallet && currency === 'USDT') {
    matchedWallet = activeWallets.find((w) => w.currency === 'USDT') || null;
  }
  if (!matchedWallet && activeWallets.length > 0) {
    matchedWallet = activeWallets[0];
  }
  if (matchedWallet?.currency === 'USDT') currency = 'USDT';

  return {
    type,
    amount,
    currency,
    categoryId,
    merchantCode,
    providerHint,
    walletId: matchedWallet?.id || null,
    walletName: matchedWallet?.name || providerHint || 'กระเป๋าหลัก',
    note: note || (type === 'income' ? 'รายรับด่วน' : 'รายจ่ายด่วน'),
  };
}
