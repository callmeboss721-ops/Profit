/**
 * Thai spoken transaction confirmations using the browser SpeechSynthesis API.
 * Zero audio assets: the app announces every saved transaction in Thai (th-TH).
 * Respects the shared soundPrefs (enabled / voice / volume) and fails silently
 * when speech synthesis or a Thai voice is unavailable.
 */

const voiceState = { enabled: true, voice: true, volume: 0.65 };

export function configureVoiceFx(prefs = {}) {
  if (typeof prefs.enabled === 'boolean') voiceState.enabled = prefs.enabled;
  if (typeof prefs.voice === 'boolean') voiceState.voice = prefs.voice;
  if (typeof prefs.volume === 'number' && !Number.isNaN(prefs.volume)) {
    voiceState.volume = Math.max(0.1, Math.min(1, prefs.volume));
  }
}

export function isVoiceSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

const TH_DIGITS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const TH_POSITIONS = [
  { value: 100000, word: 'แสน' },
  { value: 10000, word: 'หมื่น' },
  { value: 1000, word: 'พัน' },
  { value: 100, word: 'ร้อย' },
];

function readBelowMillion(n, whole) {
  let out = '';
  let rest = n;
  for (const pos of TH_POSITIONS) {
    const d = Math.floor(rest / pos.value);
    if (!d) continue;
    rest -= d * pos.value;
    out += TH_DIGITS[d] + pos.word;
  }
  const tens = Math.floor(rest / 10);
  const unit = rest % 10;
  if (tens === 1) out += 'สิบ';
  else if (tens === 2) out += 'ยี่สิบ';
  else if (tens > 2) out += TH_DIGITS[tens] + 'สิบ';
  if (unit === 1 && whole > 1) out += 'เอ็ด';
  else if (unit > 0) out += TH_DIGITS[unit];
  return out;
}

/** 1250 → "หนึ่งพันสองร้อยห้าสิบ" */
export function thaiNumberText(value) {
  const n = Math.round(Math.abs(Number(value) || 0));
  if (n === 0) return TH_DIGITS[0];
  let out = '';
  const millions = Math.floor(n / 1_000_000);
  if (millions > 0) out += `${readBelowMillion(millions, millions)}ล้าน`;
  const remainder = n % 1_000_000;
  if (remainder > 0) out += readBelowMillion(remainder, n);
  return out;
}

export function thaiBahtText(amount) {
  return `${thaiNumberText(amount)}บาท`;
}

export function buildTransactionPhrase(tx = {}) {
  const amount = Math.abs(Number(tx.amount) || 0);
  if (!amount) return '';
  const isTHB = !tx.currency || String(tx.currency).toUpperCase() === 'THB';
  const money = isTHB ? thaiBahtText(amount) : `${thaiNumberText(amount)} ${tx.currency}`;
  if (tx.type === 'income') return `บันทึกรายรับ ${money} แล้ว`;
  if (tx.type === 'transfer') return `โอนเงิน ${money} เรียบร้อย`;
  return `บันทึกรายจ่าย ${money} แล้ว`;
}

function pickThaiVoice() {
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    const lang = (v) => String(v.lang || '').toLowerCase();
    return voices.find((v) => lang(v) === 'th-th') || voices.find((v) => lang(v).startsWith('th')) || null;
  } catch {
    return null;
  }
}

function speak(text) {
  if (!text || !isVoiceSupported()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    utterance.rate = 1.04;
    utterance.pitch = 1;
    utterance.volume = voiceState.volume;
    const voice = pickThaiVoice();
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/** Speaks a Thai confirmation for a saved transaction. */
export function announceTransaction(tx = {}, { force = false } = {}) {
  if (!force && (!voiceState.enabled || !voiceState.voice)) return false;
  return speak(buildTransactionPhrase(tx));
}

export function announceBatchSaved(count = 0, { force = false } = {}) {
  if (!(count > 0)) return false;
  if (!force && (!voiceState.enabled || !voiceState.voice)) return false;
  return speak(`บันทึก ${thaiNumberText(count)} รายการ แล้ว`);
}

export function announceText(text, { force = true } = {}) {
  if (!force && (!voiceState.enabled || !voiceState.voice)) return false;
  return speak(text);
}
