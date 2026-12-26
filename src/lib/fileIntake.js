import { parseBankNotification } from './bankParser';

/**
 * Mobile album / file intake helpers.
 * Turns photos (incl. HEIC & oversized album shots) and statement files
 * (PDF, CSV/TSV, TXT, JSON) into normalized transaction drafts for the batch importer.
 */

const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'avif', 'gif', 'bmp', 'tif', 'tiff']);
const TABLE_EXT = new Set(['csv', 'tsv']);
const TEXT_EXT = new Set(['txt', 'text', 'log', 'md']);
const SAFE_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function getFileExt(name) {
  const m = String(name || '')
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/);
  return m ? m[1] : '';
}

export function classifyIntakeFile(file) {
  const ext = getFileExt(file?.name);
  const mime = String(file?.type || '').toLowerCase();
  if (mime.startsWith('image/') || IMAGE_EXT.has(ext)) return 'image';
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (ext === 'json' || mime === 'application/json') return 'json';
  if (TABLE_EXT.has(ext) || mime === 'text/csv' || mime === 'text/tab-separated-values') return 'table';
  if (TEXT_EXT.has(ext) || mime.startsWith('text/')) return 'text';
  return 'unsupported';
}

export function fileKindLabel(kind) {
  switch (kind) {
    case 'image':
      return 'รูปภาพ';
    case 'pdf':
      return 'PDF';
    case 'table':
      return 'ตาราง CSV';
    case 'text':
      return 'ข้อความ';
    case 'json':
      return 'JSON';
    default:
      return 'ไฟล์';
  }
}

// ---------------------------------------------------------------------------
// Images: convert HEIC / huge album photos into web-safe JPEG under the 5MB cap
// ---------------------------------------------------------------------------

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* older engines reject the option or the format */
    }
    try {
      return await createImageBitmap(file);
    } catch {
      /* fall through to <img> */
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('decode failed'));
    };
    img.src = url;
  });
}

export async function normalizeImageFile(file, { maxEdge = 1800, quality = 0.86, maxBytes = 4.5 * 1024 * 1024 } = {}) {
  const mime = String(file?.type || '').toLowerCase();
  const ext = getFileExt(file?.name);
  const alreadySafe = SAFE_IMAGE_MIME.has(mime) || (!mime && ['jpg', 'jpeg', 'png', 'webp'].includes(ext));
  if (alreadySafe && file.size <= maxBytes) return file;

  const src = await decodeImage(file).catch(() => null);
  if (!src) throw new Error('เปิดรูปนี้ไม่ได้ — ลองบันทึกเป็น JPG หรือแคปหน้าจอใหม่อีกครั้ง');

  const sw = src.width || src.naturalWidth || 0;
  const sh = src.height || src.naturalHeight || 0;
  if (!sw || !sh) {
    src.close?.();
    throw new Error('รูปนี้ไม่มีข้อมูลภาพ');
  }
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0, w, h);
  src.close?.();

  let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('แปลงรูปไม่สำเร็จ');
  if (blob.size > maxBytes) {
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.7));
  }
  if (!blob) throw new Error('แปลงรูปไม่สำเร็จ');

  const baseName = String(file.name || 'slip').replace(/\.[^.]+$/, '') || 'slip';
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

// ---------------------------------------------------------------------------
// Value helpers
// ---------------------------------------------------------------------------

export function parseStatementNumber(raw) {
  if (raw == null) return NaN;
  let s = String(raw).trim();
  if (!s) return NaN;
  const negative = /^\(.*\)$/.test(s) || s.trim().startsWith('-');
  s = s.replace(/[()]/g, '').replace(/[^\d.,-]/g, '');
  if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
  else if (/,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return NaN;
  return negative ? -Math.abs(n) : Math.abs(n);
}

const THAI_MONTHS = [
  ['ม.ค.', 'มกราคม'],
  ['ก.พ.', 'กุมภาพันธ์'],
  ['มี.ค.', 'มีนาคม'],
  ['เม.ย.', 'เมษายน'],
  ['พ.ค.', 'พฤษภาคม'],
  ['มิ.ย.', 'มิถุนายน'],
  ['ก.ค.', 'กรกฎาคม'],
  ['ส.ค.', 'สิงหาคม'],
  ['ก.ย.', 'กันยายน'],
  ['ต.ค.', 'ตุลาคม'],
  ['พ.ย.', 'พฤศจิกายน'],
  ['ธ.ค.', 'ธันวาคม'],
];

function buildIso(year, monthIndex, day, hour, minute) {
  let y = year;
  if (y < 100) y += y > 50 ? 2500 : 2000;
  if (y > 2400) y -= 543;
  if (y < 1990 || y > 2100) return null;
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const d = new Date(y, monthIndex, day, hour, minute, 0, 0);
  if (Number.isNaN(d.getTime()) || d.getDate() !== day) return null;
  return d.toISOString();
}

export function parseStatementDate(raw) {
  const s = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[\sT,](\d{1,2})[:.](\d{2}))?/);
  if (m) {
    return buildIso(+m[1], +m[2] - 1, +m[3], m[4] != null ? +m[4] : 12, m[5] != null ? +m[5] : 0);
  }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[\sT,](\d{1,2})[:.](\d{2}))?/);
  if (m) {
    return buildIso(+m[3], +m[2] - 1, +m[1], m[4] != null ? +m[4] : 12, m[5] != null ? +m[5] : 0);
  }
  const monthIndex = THAI_MONTHS.findIndex(([abbr, full]) => s.includes(abbr) || s.includes(full));
  if (monthIndex >= 0) {
    const tm = s.match(/^(\d{1,2})[\s/-]*[ก-๙.]+[\s/-]*(\d{2,4})/);
    if (tm) return buildIso(+tm[2], monthIndex, +tm[1], 12, 0);
  }
  return null;
}

function parseTypeToken(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/โอน|transfer|internal/i.test(s)) return 'transfer';
  if (/รายรับ|เงินเข้า|รับเข้า|income|credit|deposit/i.test(s)) return 'income';
  if (/รายจ่าย|เงินออก|จ่ายออก|expense|debit|withdraw/i.test(s)) return 'expense';
  return null;
}

function typeFromNote(text) {
  const s = String(text || '');
  if (/เงินเข้า|รับโอน|รับเงิน|เงินคืน|โอนเข้า|received|refund|cashback|credit/i.test(s)) return 'income';
  if (/เงินออก|ถอน|โอนออก|โอนไปยัง|ชำระ|จ่าย|ซื้อ|withdraw|payment|purchase/i.test(s)) return 'expense';
  return null;
}

function cleanNote(raw) {
  return String(raw || '')
    .replace(/\s*\|\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

// ---------------------------------------------------------------------------
// Delimited files (CSV / TSV / PDF table rows)
// ---------------------------------------------------------------------------

function detectDelimiter(text) {
  const lines = text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(0, 10);
  if (!lines.length) return ',';
  let best = ',';
  let bestScore = 0;
  for (const d of [',', '\t', ';', '|']) {
    const counts = lines.map((l) => l.split(d).length - 1);
    const total = counts.reduce((a, b) => a + b, 0);
    const rowsWithD = counts.filter((c) => c > 0).length;
    const score = total + rowsWithD * 3;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else inQuotes = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === '') {
      inQuotes = true;
      cell = '';
      continue;
    }
    if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
      continue;
    }
    if (ch === '\r') continue;
    if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      continue;
    }
    cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

const COLUMN_RULES = [
  { key: 'date', rx: /^(วันที่|วันที่ทำรายการ|วันที่รายการ|วัน.?ที่|date|transaction.?date|txn.?date|posting.?date|value.?date)/i },
  { key: 'date', rx: /วันที่|\bdate\b/i },
  { key: 'time', rx: /^(เวลา|time)$/i },
  { key: 'debit', rx: /ถอน|รายจ่าย|เงินออก|debit|withdraw|withdrawal|จ่ายออก|expense/i },
  { key: 'credit', rx: /ฝาก|รายรับ|เงินเข้า|credit|deposit|income|รับเข้า/i },
  { key: 'amount', rx: /จำนวนเงิน|ยอดเงิน|ยอดสุทธิ|amount|total|value|มูลค่า|จำนวน|ยอด/i },
  { key: 'type', rx: /^(ประเภท|ประเภทรายการ|type|direction)/i },
  { key: 'category', rx: /หมวดหมู่|หมวด|category/i },
  { key: 'currency', rx: /สกุลเงิน|currency/i },
  { key: 'ref', rx: /อ้างอิง|reference|\bref\b|เลขที่รายการ|transaction.?id|เลขที่ใบ|เลขที่เอกสาร|รหัสอ้างอิง/i },
  {
    key: 'note',
    rx: /รายการ|รายละเอียด|description|memo|detail|particular|ชื่อ|ร้านค้า|merchant|โน้ต|note|บันทึก|ผู้รับ|beneficiary/i,
  },
];

function mapHeader(headerRow) {
  const map = {};
  const noteCols = [];
  headerRow.forEach((raw, idx) => {
    const h = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!h || h.length > 60) return;
    for (const rule of COLUMN_RULES) {
      if (!rule.rx.test(h)) continue;
      if (rule.key === 'note') {
        if (!noteCols.includes(idx)) noteCols.push(idx);
        break;
      }
      if (map[rule.key] != null) continue;
      map[rule.key] = idx;
      break;
    }
  });
  if (noteCols.length) map.note = noteCols;
  const hasWhen = map.date != null;
  const hasHowMuch = map.debit != null || map.credit != null || map.amount != null;
  const strength = Number(hasWhen) + Number(hasHowMuch) + Number(map.type != null) + Number(noteCols.length > 0);
  return strength >= 2 && hasHowMuch ? map : null;
}

function mergeThousandCells(row) {
  const out = [];
  for (let i = 0; i < row.length; i++) {
    const cur = String(row[i] ?? '').trim();
    const next = String(row[i + 1] ?? '').trim();
    if (/^\d{1,3}$/.test(cur) && /^\d{3}(\.\d{1,2})?$/.test(next)) {
      out.push(`${cur},${next}`);
      i += 1;
      continue;
    }
    out.push(row[i]);
  }
  return out;
}

function cellOf(row, idx) {
  return idx == null ? '' : String(row[idx] ?? '').trim();
}

function draftFromMappedRow(row, map) {
  const dateRaw = cellOf(row, map.date);
  const timeRaw = cellOf(row, map.time);
  const typeRaw = cellOf(row, map.type);

  const noteParts = [];
  for (const idx of map.note || []) {
    const v = cellOf(row, idx);
    if (v && v !== dateRaw && !noteParts.includes(v)) noteParts.push(v);
  }
  let note = cleanNote(noteParts.join(' '));

  if (/^(รวม|ยอดรวม|total|สรุป|คงเหลือยกมา|balance)/i.test(note) && !typeRaw) return null;

  const debit = Math.abs(parseStatementNumber(cellOf(row, map.debit)));
  const credit = Math.abs(parseStatementNumber(cellOf(row, map.credit)));
  const amountCell = Math.abs(parseStatementNumber(cellOf(row, map.amount)));

  let amount = 0;
  let impliedType = null;
  if (Number.isFinite(debit) && debit > 0) {
    amount = debit;
    impliedType = 'expense';
  } else if (Number.isFinite(credit) && credit > 0) {
    amount = credit;
    impliedType = 'income';
  } else if (Number.isFinite(amountCell) && amountCell > 0) {
    amount = amountCell;
    if (/^-/.test(cellOf(row, map.amount))) impliedType = 'expense';
  }
  if (!(amount > 0)) return null;

  const type = parseTypeToken(typeRaw) || impliedType || typeFromNote(note) || 'expense';
  const date = parseStatementDate(dateRaw) || (timeRaw ? parseStatementDate(`${dateRaw} ${timeRaw}`) : null);

  if (!date && !note) return null;
  if (!note) note = cellOf(row, map.category) || 'รายการนำเข้า';

  return {
    date: date || new Date().toISOString(),
    type,
    amount,
    currency: (cellOf(row, map.currency) || 'THB').toUpperCase().slice(0, 6),
    note,
    reference: cellOf(row, map.ref),
    categoryName: cellOf(row, map.category),
  };
}

// ---------------------------------------------------------------------------
// Free-text / bank notification lines
// ---------------------------------------------------------------------------

const DATE_TOKEN_RX =
  /(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}(?:[\sT]\d{1,2}:\d{2}(?::\d{2})?)?|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}(?:[\sT]\d{1,2}:\d{2}(?::\d{2})?)?|\d{1,2}\s*[ก-๙.]+\s*\d{2,4})/;
const NUMBER_RX = /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g;

function draftFromFreeLine(rawLine) {
  const line = cleanNote(rawLine);
  if (line.length < 6) return null;

  const notified = parseBankNotification(line);
  if (notified && notified.amount > 0) {
    const dm = line.match(DATE_TOKEN_RX);
    return {
      date: (dm && parseStatementDate(dm[1])) || new Date().toISOString(),
      type: notified.type === 'income' ? 'income' : 'expense',
      amount: notified.amount,
      currency: notified.currency || 'THB',
      note: cleanNote(notified.note || line),
      reference: '',
      merchantCode: notified.merchantCode || null,
    };
  }

  const dateMatch = line.match(DATE_TOKEN_RX);
  const dateRange = dateMatch ? [dateMatch.index, dateMatch.index + dateMatch[0].length] : [-1, -1];
  const balanceAt = (() => {
    const m = line.match(/คงเหลือ|balance/i);
    return m ? m.index : -1;
  })();

  const candidates = [];
  NUMBER_RX.lastIndex = 0;
  let nm;
  while ((nm = NUMBER_RX.exec(line)) !== null) {
    const start = nm.index;
    const end = start + nm[0].length;
    if (dateMatch && start >= dateRange[0] && end <= dateRange[1]) continue;
    if (balanceAt >= 0 && start > balanceAt) continue;
    if (!/[.,]/.test(nm[0]) && nm[0].length < 3) continue;
    candidates.push({ value: parseStatementNumber(nm[0]), token: nm[0], index: start });
  }
  if (!candidates.length) return null;

  const picked = candidates[0];
  const pickedAmount = Math.abs(picked.value);
  if (!(pickedAmount > 0)) return null;

  let noteText = line;
  if (dateMatch) noteText = noteText.replace(dateMatch[0], ' ');
  const balanceMatch = noteText.match(/คงเหลือ|balance/i);
  if (balanceMatch) noteText = noteText.slice(0, balanceMatch.index);
  noteText = noteText.replace(picked.token, ' ');
  const note = cleanNote(noteText);

  const type = typeFromNote(line) || 'expense';
  return {
    date: (dateMatch && parseStatementDate(dateMatch[0])) || new Date().toISOString(),
    type,
    amount: pickedAmount,
    currency: 'THB',
    note: note || cleanNote(line),
    reference: '',
  };
}

function draftsFromLines(lines) {
  const drafts = [];
  let pending = '';
  for (const raw of lines) {
    const line = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line || /^[-=_*•\s|]+$/.test(line)) continue;
    const candidate = pending ? `${pending} ${line}` : line;
    const draft = draftFromFreeLine(candidate);
    if (draft) {
      drafts.push(draft);
      pending = '';
    } else {
      pending = candidate.length < 200 ? candidate : line.slice(0, 200);
    }
  }
  return drafts;
}

export function parseStatementText(text) {
  const clean = String(text || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (!clean) return [];

  const lines = clean.split('\n').filter((l) => l.trim());
  const delimiter = detectDelimiter(clean);
  const linesWithDelimiter = lines.filter((l) => l.includes(delimiter)).length;

  if (lines.length >= 2 && linesWithDelimiter >= Math.max(2, Math.ceil(lines.length * 0.6))) {
    const rows = parseDelimited(clean, delimiter);
    let headerIdx = -1;
    let headerMap = null;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const m = mapHeader(rows[i]);
      if (m) {
        headerIdx = i;
        headerMap = m;
        break;
      }
    }
    if (headerMap) {
      const headerWidth = rows[headerIdx].length;
      const drafts = [];
      for (let i = headerIdx + 1; i < rows.length; i++) {
        const source = rows[i].length > headerWidth ? mergeThousandCells(rows[i]) : rows[i];
        const d = draftFromMappedRow(source, headerMap);
        if (d) drafts.push(d);
      }
      if (drafts.length) return drafts;
    }
    const rowDrafts = [];
    for (const r of rows) {
      const d = draftFromFreeLine(r.join(' '));
      if (d) rowDrafts.push(d);
    }
    if (rowDrafts.length) return rowDrafts;
  }

  return draftsFromLines(lines);
}

// ---------------------------------------------------------------------------
// JSON statements
// ---------------------------------------------------------------------------

function draftsFromJson(data) {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.transactions)
      ? data.transactions
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.items)
          ? data.items
          : [];
  const drafts = [];
  for (const it of list) {
    if (!it || typeof it !== 'object') continue;
    const amount = Math.abs(
      parseStatementNumber(it.amount ?? it.amountTHB ?? it.total ?? it.value ?? it.price ?? it.sum),
    );
    if (!(amount > 0)) continue;
    const type =
      parseTypeToken(it.type) || typeFromNote(`${it.note || ''} ${it.memo || ''}`) || 'expense';
    const when = it.date || it.occurredAt || it.created_at || it.createdAt || it.datetime || it.timestamp;
    const date = parseStatementDate(when);
    const note = cleanNote(it.note || it.memo || it.description || it.detail || it.title || it.name || 'รายการนำเข้า');
    drafts.push({
      date: date || new Date().toISOString(),
      type,
      amount,
      currency: String(it.currency || 'THB').toUpperCase().slice(0, 6),
      note,
      reference: String(it.reference || it.ref || '').slice(0, 80),
      categoryName: String(it.categoryName || it.category || ''),
      merchantCode: it.merchantCode || null,
    });
  }
  return drafts;
}

// ---------------------------------------------------------------------------
// PDF text extraction (pdfjs loaded on demand so the main bundle stays light)
// ---------------------------------------------------------------------------

async function extractPdfText(file) {
  const pdfjs = await import('pdfjs-dist');
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  if (workerMod?.default) pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data, disableFontFace: true, useSystemFonts: true }).promise;
  const out = [];
  const pageCount = Math.min(doc.numPages || 0, 30);
  for (let p = 1; p <= pageCount; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const rows = [];
    for (const item of content.items || []) {
      if (!item?.str || !item.str.trim()) continue;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;
      let row = rows.find((r) => Math.abs(r.y - y) <= 2.5);
      if (!row) {
        row = { y, parts: [] };
        rows.push(row);
      }
      row.parts.push({ x, str: item.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      const text = r.parts
        .sort((a, b) => a.x - b.x)
        .map((p) => p.str.trim())
        .filter(Boolean)
        .join(' | ');
      if (text) out.push(text);
    }
  }
  doc.destroy?.();
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// Public entry point for documents
// ---------------------------------------------------------------------------

export async function analyzeStatementFile(file) {
  const kind = classifyIntakeFile(file);
  if (kind === 'table' || kind === 'text') {
    const text = await file.text();
    return { kind, drafts: parseStatementText(text) };
  }
  if (kind === 'json') {
    const text = await file.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('ไฟล์ JSON อ่านไม่ได้ หรือรูปแบบไม่ถูกต้อง');
    }
    return { kind, drafts: draftsFromJson(data) };
  }
  if (kind === 'pdf') {
    let text = '';
    try {
      text = await extractPdfText(file);
    } catch {
      throw new Error('เปิด PDF ไม่สำเร็จ — ลองบันทึกเป็น CSV หรือแคปหน้าจอเป็นรูปแทน');
    }
    if (text.replace(/\s/g, '').length < 30) {
      throw new Error('PDF นี้เป็นไฟล์สแกน อ่านข้อความไม่ได้ — ใช้ปุ่มอัลบั้มรูปหรือถ่ายรูปแทน');
    }
    return { kind, drafts: parseStatementText(text) };
  }
  throw new Error('ยังไม่รองรับไฟล์ชนิดนี้');
}
