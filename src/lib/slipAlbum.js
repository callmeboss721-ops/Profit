import { normalizeImageFile } from './fileIntake';

const SEEN_KEY = 'ce_nonslip_seen_v1';
const SEEN_MAX = 1500;

/** Anything that shows money or a payment reference counts; a plain photo has neither. */
export function isSlipResult(res) {
  return Boolean(Number(res?.amount) > 0 || String(res?.reference || '').trim() || res?.qrDetected);
}

/** Short hashes of photos already read and found not to be slips, so picking the same album again is quick. */
export function loadNonSlips() {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

export function rememberNonSlips(hashes) {
  if (!hashes.length) return;
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...loadNonSlips(), ...hashes])].slice(-SEEN_MAX)));
  } catch {
    /* only a speed-up */
  }
}

const PROBE_KEY = 'ce_space_probe';
function hasRoomFor(chars) {
  try {
    // A Thai letter forces the wide string form, the same one the saved data uses
    localStorage.setItem(PROBE_KEY, 'ก'.repeat(Math.ceil(chars)));
    return true;
  } catch {
    return false;
  } finally {
    localStorage.removeItem(PROBE_KEY);
  }
}

/**
 * Shrinks slip photos for on-device storage and keeps as many as fit.
 * Entries are never dropped: past the limit only the photo is left out.
 */
export async function fitSlipImages(items) {
  const small = [];
  for (const it of items) {
    const file = it.file
      ? await normalizeImageFile(it.file, { maxEdge: 1200, quality: 0.7, maxBytes: 110 * 1024 }).catch(() => it.file)
      : null;
    small.push({ ...it, file });
  }
  const cost = (n) => {
    let left = n;
    return small.reduce((sum, it) => sum + 1600 + (it.file && left-- > 0 ? it.file.size * 1.4 : 0), 60_000);
  };
  const total = small.filter((it) => it.file).length;
  let lo = 0;
  let hi = total;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (hasRoomFor(cost(mid))) lo = mid;
    else hi = mid - 1;
  }
  let left = lo;
  return { items: small.map((it) => (it.file && left-- <= 0 ? { ...it, file: null } : it)), dropped: total - lo };
}
