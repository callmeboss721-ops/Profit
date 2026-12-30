import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { findSlipDuplicate } from '../lib/slipIntelligence';
import { fmtTHB, round2 } from '../lib/format';
import { findMerchant } from '../lib/merchants';
import { inferChannelFromWallet } from '../lib/channels';
import { haptic } from '../lib/telegram';
import {
  analyzeStatementFile,
  classifyIntakeFile,
  normalizeImageFile,
} from '../lib/fileIntake';
import { suggestCategoryId } from '../lib/autoRules';
import { detectMerchantCode } from '../lib/merchantRules';
import { Sheet, WalletLogo, MerchantLogo, CategoryIcon, PngBadge, PngIcon, Steps, useUi } from './ui';
import { SlipScanStage, SlipSummary } from './SlipWidgets';
import { computeSlipHash } from '../lib/slipReader';
import { fitSlipImages, isSlipResult, loadNonSlips, rememberNonSlips } from '../lib/slipAlbum';
import { getAuthHeaders } from '../lib/api';

export default function BatchSlipSheet({ onClose, initialPick = null }) {
  const {
    activeWallets,
    categories,
    activeTx,
    settings,
    usdtRate,
    analyzeSlipFile,
    saveBatchTransactions,
  } = useStore();
  const { toast, openSlip } = useUi();

  const [rows, setRows] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [saving, setSaving] = useState(false);
  const [others, setOthers] = useState([]);
  const [showOthers, setShowOthers] = useState(false);
  const cancelRef = useRef(false);
  const urlsRef = useRef(new Set());
  const albumRef = useRef(null);
  const filesRef = useRef(null);

  const fxMap = useMemo(() => ({ USDT: usdtRate || 34.5, ...(settings?.fxRates || {}) }), [usdtRate, settings]);

  // Shortcut from Quick Capture: open the phone album / file chooser right away.
  useEffect(() => {
    if (!initialPick) return undefined;
    const timer = window.setTimeout(() => {
      if (initialPick === 'album') albumRef.current?.click();
      else if (initialPick === 'files') filesRef.current?.click();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [initialPick]);

  const resolveDocCategory = (draft, type) => {
    if (type === 'transfer') return 'transfer';
    const active = categories.filter((c) => !c.deletedAt && c.type === type);
    if (draft.categoryName) {
      const hit = active.find((c) => c.id === draft.categoryName || c.name === draft.categoryName);
      if (hit) return hit.id;
    }
    const suggested = suggestCategoryId({
      text: `${draft.note || ''} ${draft.categoryName || ''}`,
      type,
      categories,
      rules: settings?.autoRules,
    });
    return suggested || (type === 'income' ? 'inc-sales' : 'exp-other');
  };

  // Closing the sheet stops the scan and frees every preview
  useEffect(() => {
    const urls = urlsRef.current;
    cancelRef.current = false;
    return () => {
      cancelRef.current = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // Keep the screen on while a long album is being read
  useEffect(() => {
    if (!scanning || !navigator.wakeLock) return undefined;
    let lock = null;
    let done = false;
    navigator.wakeLock.request('screen').then((l) => { if (done) l.release(); else lock = l; }).catch(() => {});
    return () => { done = true; lock?.release().catch(() => {}); };
  }, [scanning]);

  const handleFiles = async (e) => {
    const input = e.target;
    const fileList = Array.from(input.files || []);
    input.value = '';
    if (!fileList.length) return;

    const imageFiles = [];
    const docFiles = [];
    const skipped = [];
    for (const f of fileList) {
      const kind = classifyIntakeFile(f);
      if (kind === 'image') imageFiles.push(f);
      else if (kind === 'pdf' || kind === 'table' || kind === 'text' || kind === 'json') docFiles.push(f);
      else skipped.push(`${f.name || 'ไฟล์'}: ยังไม่รองรับชนิดไฟล์นี้`);
    }

    const total = imageFiles.length + docFiles.length;
    if (!total) {
      toast('ยังไม่รองรับไฟล์ชนิดนี้ — รองรับรูปภาพ (รวม HEIC), PDF, CSV, TXT และ JSON');
      return;
    }

    setScanning(true);
    cancelRef.current = false;
    setProgress({ done: 0, total });
    const knownNonSlips = loadNonSlips();
    const newNonSlips = [];
    let nonSlipCount = 0;

    // Track intra-batch duplicates (e.g., selecting the exact same screenshot twice in one batch)
    const seenHashes = new Set(rows.map((r) => r.slipHash).filter(Boolean));
    const seenRefs = new Set(rows.map((r) => (r.reference || '').trim().toLowerCase()).filter((x) => x.length >= 6));
    const seenKeys = new Set(rows.map((r) => r.dedupeKey).filter(Boolean));
    const existingKeys = new Set(
      activeTx.map(
        (t) => `${String(t.date || '').slice(0, 10)}|${Math.round(Number(t.amountTHB ?? t.amount ?? 0) * 100)}|${t.type}`,
      ),
    );

    const scannedRows = [];
    const byDate = (list) => list.sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')));
    const addRow = (row) => {
      scannedRows.push(row);
      setRows((prev) => byDate([...prev, row]));
    };
    let completed = 0;
    const bumpProgress = () => {
      completed += 1;
      setProgress({ done: completed, total });
    };

    // Scan in controlled concurrency of 3 for fast parallel throughput without freezing mobile UI
    const queue = [...imageFiles];
    const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
      while (queue.length > 0 && !cancelRef.current) {
        const original = queue.shift();
        if (!original) break;
        let prepared = null;
        let previewUrl = null;
        try {
          prepared = await normalizeImageFile(original);
          previewUrl = URL.createObjectURL(prepared);
          urlsRef.current.add(previewUrl);
          // The same photo saved or rejected before needs no second reading
          const hash = await computeSlipHash(prepared);
          const other = { uid: `o-${hash}-${Math.random().toString(36).slice(2, 8)}`, file: prepared, previewUrl, sourceName: original.name || 'รูปภาพ', slipHash: hash };
          if (knownNonSlips.has(hash.slice(0, 16))) {
            nonSlipCount += 1;
            setOthers((prev) => [...prev, other]);
            continue;
          }
          const known = findSlipDuplicate({ slipHash: hash }, activeTx, seenRefs, seenHashes);
          const saved = known.matchedTx;
          const res = known.duplicate
            ? { slipHash: hash, amount: saved?.amount, currency: saved?.currency, type: saved?.type, categoryId: saved?.categoryId, walletId: saved?.walletId, toWalletId: saved?.toWalletId, date: saved?.date, note: saved?.note, duplicate: true, duplicateReason: known.reason }
            : await analyzeSlipFile(prepared);
          if (cancelRef.current && !urlsRef.current.has(previewUrl)) return;
          if (!known.duplicate && !isSlipResult(res)) {
            nonSlipCount += 1;
            if (res.visionSource && res.visionSource !== 'none') newNonSlips.push(hash.slice(0, 16));
            setOthers((prev) => [...prev, other]);
            continue;
          }
          const dupCheck = findSlipDuplicate(res, activeTx, seenRefs, seenHashes);
          const isDup = Boolean(res.duplicate || dupCheck.duplicate);
          const dupReason = res.duplicateReason || dupCheck.reason || null;

          if (res.slipHash) seenHashes.add(res.slipHash);
          if (res.reference && res.reference.trim().length >= 6) {
            seenRefs.add(res.reference.trim().toLowerCase());
          }

          const hasAmt = Number(res.amount) > 0;
          addRow({
            uid: 'b-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
            file: prepared,
            previewUrl,
            sourceName: original.name || 'รูปภาพ',
            sourceKind: 'image',
            dedupeKey: null,
            selected: !isDup && hasAmt,
            duplicate: isDup,
            duplicateReason: dupReason,
            type: res.type || 'expense',
            amount: hasAmt ? String(res.amount) : '',
            currency: res.currency || 'THB',
            fee: res.fee || 0,
            categoryId: res.categoryId || (res.type === 'income' ? 'inc-sales' : 'exp-other'),
            merchantCode: res.merchantCode || null,
            walletId: res.walletId || activeWallets[0]?.id || null,
            toWalletId: res.toWalletId || activeWallets.find((w) => w.id !== res.walletId)?.id || null,
            date: res.date || new Date().toISOString(),
            reference: res.reference || '',
            note: res.note || '',
            tags: res.tags || [],
            counterpartyName: res.counterpartyName || null,
            matchedMemory: Boolean(res.matchedMemory),
            qrDetected: Boolean(res.qrDetected),
            slipHash: res.slipHash || null,
          });
        } catch {
          if (!previewUrl) {
            skipped.push(`${original.name || 'รูปภาพ'}: เปิดรูปไม่สำเร็จ — ลองบันทึกเป็น JPG ก่อน`);
            continue;
          }
          addRow({
            uid: 'b-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
            file: prepared,
            previewUrl,
            sourceName: original.name || 'รูปภาพ',
            sourceKind: 'image',
            dedupeKey: null,
            selected: false,
            duplicate: false,
            duplicateReason: null,
            type: 'expense',
            amount: '',
            currency: 'THB',
            fee: 0,
            categoryId: 'exp-other',
            merchantCode: null,
            walletId: activeWallets[0]?.id || null,
            toWalletId: activeWallets[1]?.id || null,
            date: new Date().toISOString(),
            reference: '',
            note: '',
            tags: [],
            counterpartyName: null,
            matchedMemory: false,
            qrDetected: false,
            slipHash: null,
          });
        } finally {
          bumpProgress();
        }
      }
    });

    await Promise.all(workers);

    rememberNonSlips(newNonSlips);
    if (cancelRef.current && !urlsRef.current.size && imageFiles.length) return;

    for (const f of docFiles) {
      if (cancelRef.current) break;
      try {
        const { drafts } = await analyzeStatementFile(f);
        if (!drafts.length) skipped.push(`${f.name || 'ไฟล์'}: ไม่พบรายการเงินในไฟล์`);
        for (const d of drafts.slice(0, 400)) {
          const amt = Math.abs(Number(d.amount) || 0);
          if (!(amt > 0)) continue;
          const type = d.type === 'transfer' ? 'transfer' : d.type === 'income' ? 'income' : 'expense';
          const dateIso = d.date || new Date().toISOString();
          const reference = String(d.reference || '').trim().slice(0, 60);
          const dedupeKey = `${String(dateIso).slice(0, 10)}|${Math.round(amt * 100)}|${type}`;
          const refKey = reference.toLowerCase();
          const dup =
            existingKeys.has(dedupeKey) || seenKeys.has(dedupeKey) || (refKey.length >= 6 && seenRefs.has(refKey));
          if (refKey.length >= 6) seenRefs.add(refKey);
          seenKeys.add(dedupeKey);
          const note = String(d.note || f.name || '').slice(0, 100);
          addRow({
            uid: 'b-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
            file: null,
            previewUrl: null,
            sourceName: f.name || 'ไฟล์',
            sourceKind: 'doc',
            dedupeKey,
            selected: !dup,
            duplicate: dup,
            duplicateReason: dup ? 'ซ้ำกับรายการที่มีอยู่ (วันที่และยอดเดียวกัน)' : null,
            type,
            amount: String(amt),
            currency: d.currency || 'THB',
            fee: 0,
            categoryId: resolveDocCategory(d, type),
            merchantCode: type !== 'transfer' ? d.merchantCode || detectMerchantCode(note) : null,
            walletId: activeWallets[0]?.id || null,
            toWalletId: activeWallets[1]?.id || null,
            date: dateIso,
            reference,
            note,
            tags: ['นำเข้าไฟล์'],
            counterpartyName: null,
            matchedMemory: false,
            qrDetected: false,
            slipHash: null,
          });
        }
      } catch (err) {
        skipped.push(`${f.name || 'ไฟล์'}: ${err?.message || 'อ่านไฟล์ไม่สำเร็จ'}`);
      } finally {
        bumpProgress();
      }
    }

    setScanning(false);
    const readyNew = scannedRows.filter((r) => r.selected).length;
    if (readyNew > 0) haptic('success');
    if (skipped.length) {
      toast(
        `${readyNew > 0 ? `จัดระเบียบได้ ${readyNew} รายการ · ` : ''}ข้าม ${skipped.length} ไฟล์ — ${skipped[0].slice(0, 70)}`,
      );
    } else if (readyNew > 0) {
      toast(`พบสลิปใหม่ ${readyNew} ใบ จาก ${completed} รูป`);
    } else if (scannedRows.some((r) => r.duplicate)) {
      toast('สลิปที่เลือกบันทึกไว้หมดแล้ว');
    } else {
      toast(nonSlipCount ? 'ไม่พบสลิปในรูปที่เลือก' : 'อ่านไฟล์แล้วแต่ไม่พบรายการเงิน');
    }
  };

  /** A photo the reader passed over can still be entered by hand. */
  const promoteOther = (o) => {
    setOthers((prev) => prev.filter((x) => x.uid !== o.uid));
    setRows((prev) => [
      {
        uid: `b-${o.uid}`, file: o.file, previewUrl: o.previewUrl, sourceName: o.sourceName, sourceKind: 'image', dedupeKey: null,
        selected: false, duplicate: false, duplicateReason: null, type: 'expense', amount: '', currency: 'THB', fee: 0,
        categoryId: 'exp-other', merchantCode: null, walletId: activeWallets[0]?.id || null, toWalletId: activeWallets[1]?.id || null,
        date: new Date().toISOString(), reference: '', note: '', tags: [], counterpartyName: null, matchedMemory: false, qrDetected: false,
        slipHash: o.slipHash,
      },
      ...prev,
    ]);
  };

  const updateRow = (uid, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.uid !== uid) return r;
        const next = { ...r, ...patch };
        if (patch.amount !== undefined) {
          const num = parseFloat(String(patch.amount).replace(/,/g, '')) || 0;
          if (num > 0 && !r.duplicate && !r.selected) next.selected = true;
        }
        if (patch.type && patch.type !== r.type && patch.type !== 'transfer') {
          const curCat = categories.find((c) => c.id === next.categoryId);
          if (!curCat || curCat.type !== patch.type) {
            next.categoryId = patch.type === 'income' ? 'inc-sales' : 'exp-other';
          }
        }
        return next;
      }),
    );
  };

  const removeRow = (uid) => {
    setRows((prev) => {
      const target = prev.find((r) => r.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((r) => r.uid !== uid);
    });
  };

  const readyItems = useMemo(
    () =>
      rows.filter((r) => {
        const num = parseFloat(String(r.amount).replace(/,/g, '')) || 0;
        return r.selected && num > 0 && r.walletId;
      }),
    [rows],
  );

  const dupCount = rows.filter((r) => r.duplicate).length;
  const missingAmtCount = rows.filter((r) => !r.duplicate && !(parseFloat(String(r.amount).replace(/,/g, '')) > 0)).length;

  const readyTotalThb = useMemo(() => {
    return readyItems.reduce((sum, r) => {
      const amt = parseFloat(String(r.amount).replace(/,/g, '')) || 0;
      const rate = r.currency === 'THB' ? 1 : Number(fxMap[r.currency] || 34.5);
      return sum + round2(amt * rate);
    }, 0);
  }, [readyItems, fxMap]);

  const readySummary = useMemo(() => {
    const acc = { income: 0, expense: 0, transfer: 0, incomeCount: 0, expenseCount: 0, transferCount: 0 };
    for (const r of readyItems) {
      const amt = parseFloat(String(r.amount).replace(/,/g, '')) || 0;
      const rate = r.currency === 'THB' ? 1 : Number(fxMap[r.currency] || 34.5);
      const thb = round2(amt * rate);
      if (r.type === 'income') {
        acc.income += thb;
        acc.incomeCount += 1;
      } else if (r.type === 'transfer') {
        acc.transfer += thb;
        acc.transferCount += 1;
      } else {
        acc.expense += thb;
        acc.expenseCount += 1;
      }
    }
    return acc;
  }, [readyItems, fxMap]);

  const handleSaveAll = async () => {
    if (!readyItems.length || saving) return;
    setSaving(true);
    try {
      const batchPayload = readyItems.map((r) => {
        const amt = parseFloat(String(r.amount).replace(/,/g, '')) || 0;
        const cur = r.currency || 'THB';
        const fx = cur === 'THB' ? 1 : Number(fxMap[cur] || 34.5);
        const w = activeWallets.find((x) => x.id === r.walletId);
        return {
          file: r.file,
          draft: {
            type: r.type,
            amount: amt,
            currency: cur,
            fxRate: fx,
            amountTHB: cur === 'THB' ? round2(amt) : round2(amt * fx),
            categoryId: r.type === 'transfer' ? 'transfer' : r.categoryId || 'exp-other',
            walletId: r.walletId,
            toWalletId: r.type === 'transfer' ? r.toWalletId : null,
            toAmount: r.type === 'transfer' ? amt : null,
            fee: r.type === 'transfer' ? Number(r.fee || 0) : 0,
            channel: inferChannelFromWallet(w),
            merchantCode: r.type === 'transfer' ? null : r.merchantCode,
            date: r.date,
            reference: r.reference.trim(),
            note: r.note.trim(),
            tags: r.tags || [],
            slipHash: r.slipHash,
            counterpartyName: r.counterpartyName,
          },
        };
      });

      // Outside Telegram the photos live in this browser's small storage; a big album must not block the entries
      const onDevice = !getAuthHeaders()['X-Telegram-Init-Data'];
      const { items, dropped } = onDevice ? await fitSlipImages(batchPayload) : { items: batchPayload, dropped: 0 };
      const saved = await saveBatchTransactions(items);
      haptic('success');
      toast(
        dropped > 0
          ? `บันทึก ${saved} รายการแล้ว แต่ที่เก็บในเครื่องเหลือน้อย จึงไม่ได้เก็บรูป ${dropped} ใบ`
          : dupCount > 0
          ? `บันทึกสำเร็จ ${saved} รายการ (ข้ามสลิปซ้ำอัตโนมัติ ${dupCount} ใบ)`
          : `บันทึกสลิปทั้งหมด ${saved} รายการเรียบร้อยแล้ว`,
      );
      onClose();
    } catch (err) {
      toast(err.message || 'บันทึกแบบกลุ่มไม่สำเร็จ');
      setSaving(false);
    }
  };

  const activeWizardStep = saving ? 2 : rows.length > 0 ? 1 : 0;

  return (
    <Sheet title="นำเข้าสลิป & ไฟล์ในมือถือ" hero="batch" onClose={onClose} full>
      <div className="stack" style={{ gap: 14 }}>
        <Steps
          steps={['เลือกไฟล์หรือรูป', 'ตรวจสอบรายการ', 'บันทึกเข้าบัญชี']}
          activeStep={activeWizardStep}
        />

        {/* Mobile album & file intake */}
        <section
          className="card stack v27-intake"
          style={{
            gap: 10,
            padding: '16px',
            border: '1px solid var(--line)',
          }}
        >
          <div className="row" style={{ gap: 11 }}>
            <PngBadge name="act-ai-scan" size={44} />
            <div className="col grow" style={{ gap: 2 }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>รวมสลิปจากอัลบั้ม</span>
              <span className="label-xs" style={{ lineHeight: 1.45 }}>
                เลือกรูปทีเดียวได้ทั้งอัลบั้ม แอปจะคัดเฉพาะสลิป ข้ามใบที่เคยบันทึก แล้วรวมยอดให้ รูปถูกอ่านในเครื่องนี้
              </span>
            </div>
          </div>

          <input ref={albumRef} id="batch-slip-input" type="file" accept="image/*" multiple hidden onChange={handleFiles} />
          <input
            ref={filesRef}
            id="batch-file-input"
            type="file"
            accept="image/*,application/pdf,.pdf,text/csv,.csv,text/tab-separated-values,.tsv,text/plain,.txt,application/json,.json"
            multiple
            hidden
            onChange={handleFiles}
          />

          <button
            type="button"
            id="btn-pick-batch-files"
            className="btn-gold"
            disabled={scanning || saving}
            onClick={() => albumRef.current?.click()}
          >
            {scanning ? (
              <>
                <PngIcon name="loader-dark" size={18} className="spin" />
                กำลังวิเคราะห์ {progress.done}/{progress.total} ไฟล์…
              </>
            ) : (
              <>
                <PngIcon name="images-dark" size={19} />
                {rows.length > 0 ? 'เพิ่มรูปจากอัลบั้มในมือถือ' : 'เลือกรูปจากอัลบั้มในมือถือ'}
              </>
            )}
          </button>
          <button
            type="button"
            id="btn-pick-statement-files"
            className="btn-ghost"
            style={{ width: '100%' }}
            disabled={scanning || saving}
            onClick={() => filesRef.current?.click()}
          >
            <PngIcon name="file-text" size={17} />
            เลือกไฟล์ในเครื่อง (PDF · CSV · TXT · JSON)
          </button>

          {scanning && progress.total > 0 && (
            <SlipScanStage
              done={progress.done}
              total={progress.total}
              found={rows.length}
              shots={[...rows, ...others].slice(-5).map((r) => r.previewUrl).filter(Boolean)}
              onStop={() => { cancelRef.current = true; }}
            />
          )}
          {scanning && progress.total > 0 && (
            <div className="progress" style={{ height: 6 }}>
              <i
                style={{
                  width: `${Math.round((progress.done / progress.total) * 100)}%`,
                  background: 'var(--gold)',
                  transition: 'width 180ms ease',
                }}
              />
            </div>
          )}
        </section>

        {readyItems.length > 0 && <SlipSummary items={readyItems} totals={readySummary} fxMap={fxMap} yearFormat={settings?.yearFormat} />}

        {/* Summary Status Pills */}
        {rows.length > 0 && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span
              className="pct-badge"
              style={{
                padding: '4px 11px',
                background: 'rgba(39,209,142,0.12)',
                borderColor: 'rgba(39,209,142,0.35)',
                color: 'var(--ok)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <PngIcon name="check-circle" size={14} /> พร้อมบันทึก {readyItems.length} ใบ
            </span>
            {dupCount > 0 && (
              <span
                id="batch-dup-badge"
                className="pct-badge"
                style={{
                  padding: '4px 11px',
                  background: 'rgba(255,176,32,0.13)',
                  borderColor: 'rgba(255,176,32,0.4)',
                  color: 'var(--warn)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <PngIcon name="alert" size={14} /> ข้ามสลิปซ้ำอัตโนมัติ {dupCount} ใบ
              </span>
            )}
            {missingAmtCount > 0 && (
              <span className="pct-badge" style={{ padding: '4px 11px', color: '#ff8a95' }}>
                ระบุยอดเพิ่ม {missingAmtCount} ใบ
              </span>
            )}
          </div>
        )}

        {/* Scanned Slip Cards */}
        <div className="stack" style={{ gap: 10 }}>
          {rows.map((r, idx) => {
            const w = activeWallets.find((x) => x.id === r.walletId);
            const toW = activeWallets.find((x) => x.id === r.toWalletId);
            const cat = categories.find((c) => c.id === r.categoryId);
            const merch = r.merchantCode ? findMerchant(r.merchantCode) : null;
            const expCats = categories.filter((c) => !c.deletedAt && c.type === (r.type === 'income' ? 'income' : 'expense'));

            return (
              <div
                key={r.uid}
                className="card stack"
                data-testid={`batch-row-${idx}`}
                style={{
                  gap: 10,
                  padding: '12px',
                  opacity: r.duplicate && !r.selected ? 0.62 : 1,
                  borderColor: r.duplicate
                    ? 'rgba(255,176,32,0.4)'
                    : r.selected
                      ? 'var(--line)'
                      : 'rgba(255,255,255,0.06)',
                }}
              >
                <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
                  {/* Select Checkbox */}
                  <button
                    type="button"
                    aria-label={r.selected ? 'ยกเลิกเลือกรายการนี้' : 'เลือกรายการนี้'}
                    className="v27-tick"
                    onClick={() => updateRow(r.uid, { selected: !r.selected })}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      marginTop: 4,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      background: r.selected ? 'var(--gold)' : 'rgba(255,255,255,0.05)',
                      border: `1px solid ${r.selected ? 'var(--gold)' : 'var(--line)'}`,
                      color: r.selected ? '#090B10' : 'transparent',
                    }}
                  >
                    {r.selected && <PngIcon name="check-dark" size={16} />}
                  </button>

                  {/* Slip preview (image rows) or file badge (statement rows) */}
                  {r.previewUrl ? (
                    <button
                      type="button"
                      onClick={() => openSlip({ src: r.previewUrl, caption: r.note || r.sourceName || 'สลิป' })}
                      title="แตะขยายดูรูปสลิปจริง"
                      style={{
                        position: 'relative',
                        width: 56,
                        height: 70,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid var(--line)',
                        flexShrink: 0,
                        padding: 0,
                      }}
                    >
                      <img
                        src={r.previewUrl}
                        alt="สลิปจริง"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          right: 3,
                          bottom: 3,
                          width: 18,
                          height: 18,
                          borderRadius: 5,
                          background: 'rgba(8,9,13,0.78)',
                          display: 'grid',
                          placeItems: 'center',
                          color: '#fff',
                        }}
                      >
                        <PngIcon name="maximize" size={11} />
                      </span>
                    </button>
                  ) : (
                    <div
                      aria-hidden="true"
                      title={r.sourceName || 'ไฟล์ statement'}
                      style={{
                        width: 56,
                        height: 70,
                        borderRadius: 10,
                        border: '1px dashed var(--line-2)',
                        background: 'rgba(63,224,255,0.06)',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                        color: 'var(--cyan)',
                      }}
                    >
                      <PngIcon name="file-text" size={24} />
                    </div>
                  )}

                  {/* Editable Fields */}
                  <div className="col grow" style={{ gap: 7, minWidth: 0 }}>
                    {r.duplicate && (
                      <div
                        className="row"
                        style={{
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--warn)',
                          background: 'rgba(255,176,32,0.12)',
                          padding: '3px 8px',
                          borderRadius: 7,
                        }}
                      >
                        <PngIcon name="alert" size={13} />
                        <span>ข้ามอัตโนมัติ: {r.duplicateReason || 'สลิปซ้ำในระบบ'}</span>
                      </div>
                    )}

                    {/* Type switcher + Delete row */}
                    <div className="between" style={{ gap: 6 }}>
                      <div className="seg" style={{ padding: 2, minHeight: 30, flex: 1 }}>
                        <button
                          type="button"
                          style={{ minHeight: 26, fontSize: 12.5, padding: '0 6px' }}
                          className={r.type === 'expense' ? 'on t-expense' : ''}
                          onClick={() => updateRow(r.uid, { type: 'expense' })}
                        >
                          รายจ่าย
                        </button>
                        <button
                          type="button"
                          style={{ minHeight: 26, fontSize: 12.5, padding: '0 6px' }}
                          className={r.type === 'income' ? 'on t-income' : ''}
                          onClick={() => updateRow(r.uid, { type: 'income' })}
                        >
                          รายรับ
                        </button>
                        <button
                          type="button"
                          style={{ minHeight: 26, fontSize: 12.5, padding: '0 6px' }}
                          className={r.type === 'transfer' ? 'on t-transfer' : ''}
                          onClick={() => updateRow(r.uid, { type: 'transfer' })}
                        >
                          โอนเอง
                        </button>
                      </div>
                      <button
                        type="button"
                        className="icon-btn plain"
                        style={{ width: 30, height: 30, color: 'var(--text-3)' }}
                        onClick={() => removeRow(r.uid)}
                        aria-label="เอาออกจากรายการนำเข้า"
                      >
                        <PngIcon name="trash" size={15} />
                      </button>
                    </div>

                    {/* Amount + Note */}
                    <div className="row" style={{ gap: 6 }}>
                      <input
                        inputMode="decimal"
                        className={`num ${r.type}`}
                        placeholder="ยอดเงิน"
                        value={r.amount}
                        onChange={(e) => updateRow(r.uid, { amount: e.target.value.replace(/[^\d.,]/g, '') })}
                        style={{ width: 112, minHeight: 38, padding: '0 10px', fontWeight: 700 }}
                      />
                      <input
                        placeholder="ชื่อรายการ / ผู้รับโอน"
                        value={r.note}
                        onChange={(e) => updateRow(r.uid, { note: e.target.value })}
                        style={{ flex: 1, minWidth: 0, minHeight: 38, padding: '0 10px', fontSize: 14, fontFamily: 'inherit' }}
                      />
                    </div>

                    {/* Wallet + Category / Destination Wallet */}
                    <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                      <div className="row" style={{ gap: 5, flex: 1, minWidth: 125 }}>
                        {w && <WalletLogo code={w.providerCode} size={22} />}
                        <select
                          aria-label="เลือกวอลเล็ท"
                          value={r.walletId || ''}
                          onChange={(e) => updateRow(r.uid, { walletId: e.target.value })}
                          style={{
                            flex: 1,
                            minHeight: 34,
                            borderRadius: 9,
                            background: 'var(--bg-2)',
                            color: 'var(--text)',
                            border: '1px solid var(--line-2)',
                            padding: '0 6px',
                            fontSize: 12.5,
                            fontFamily: 'inherit',
                          }}
                        >
                          {activeWallets.map((aw) => (
                            <option key={aw.id} value={aw.id}>
                              {aw.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {r.type === 'transfer' ? (
                        <div className="row" style={{ gap: 5, flex: 1, minWidth: 125 }}>
                          <PngIcon name="arrow-right-gold" size={13} />
                          {toW && <WalletLogo code={toW.providerCode} size={22} />}
                          <select
                            aria-label="วอลเล็ทปลายทาง"
                            value={r.toWalletId || ''}
                            onChange={(e) => updateRow(r.uid, { toWalletId: e.target.value })}
                            style={{
                              flex: 1,
                              minHeight: 34,
                              borderRadius: 9,
                              background: 'var(--bg-2)',
                              color: 'var(--text)',
                              border: '1px solid var(--line-2)',
                              padding: '0 6px',
                              fontSize: 12.5,
                              fontFamily: 'inherit',
                            }}
                          >
                            {activeWallets
                              .filter((aw) => aw.id !== r.walletId)
                              .map((aw) => (
                                <option key={aw.id} value={aw.id}>
                                  {aw.name}
                                </option>
                              ))}
                          </select>
                        </div>
                      ) : (
                        <div className="row" style={{ gap: 5, flex: 1, minWidth: 135 }}>
                          {merch ? (
                            <MerchantLogo code={merch.code} size={22} rounded={6} />
                          ) : (
                            cat && <CategoryIcon cat={cat} size={22} />
                          )}
                          <select
                            aria-label="เลือกหมวดหมู่"
                            value={r.categoryId || ''}
                            onChange={(e) => updateRow(r.uid, { categoryId: e.target.value })}
                            style={{
                              flex: 1,
                              minHeight: 34,
                              borderRadius: 9,
                              background: 'var(--bg-2)',
                              color: 'var(--text)',
                              border: '1px solid var(--line-2)',
                              padding: '0 6px',
                              fontSize: 12.5,
                              fontFamily: 'inherit',
                            }}
                          >
                            {expCats.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Source file + metadata badges */}
                    {r.sourceName && (
                      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                        <span className="label-xs truncate" style={{ fontSize: 11, maxWidth: '100%' }}>
                          ที่มา: {r.sourceName}
                        </span>
                        {r.sourceKind === 'doc' && (
                          <span
                            className="label-xs"
                            style={{
                              fontSize: 11,
                              color: 'var(--cyan)',
                              background: 'rgba(63,224,255,0.1)',
                              padding: '1px 6px',
                              borderRadius: 5,
                            }}
                          >
                            นำเข้าจากไฟล์
                          </span>
                        )}
                      </div>
                    )}
                    {(r.reference || r.matchedMemory) && (
                      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                        {r.reference && (
                          <span className="label-xs num row" style={{ fontSize: 11, gap: 4 }}>
                            {r.qrDetected && <PngIcon name="check" size={12} />}
                            {r.qrDetected ? 'Mini-QR ' : ''}#{r.reference.slice(0, 22)}
                          </span>
                        )}
                        {r.matchedMemory && (
                          <span
                            className="label-xs"
                            style={{
                              fontSize: 11,
                              color: 'var(--gold)',
                              background: 'rgba(228,201,139,0.1)',
                              padding: '1px 6px',
                              borderRadius: 5,
                            }}
                          >
                            จำหมวดผู้รับประจำอัตโนมัติ
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {others.length > 0 && (
          <section className="v27-others">
            <button type="button" className="v27-others-head" aria-expanded={showOthers} onClick={() => setShowOthers((v) => !v)}>
              <span>รูปที่ไม่ใช่สลิป {others.length} รูป</span>
              <span>{showOthers ? 'ซ่อน' : 'ดู'}</span>
            </button>
            {showOthers && (
              <>
                <p className="label-xs">ถ้ามีสลิปหลุดมาอยู่ตรงนี้ แตะรูปเพื่อใส่ยอดเอง</p>
                <div className="v27-others-grid">
                  {others.map((o) => (
                    <button key={o.uid} type="button" onClick={() => promoteOther(o)} aria-label={`ใส่ยอดเองจาก ${o.sourceName}`}>
                      <img src={o.previewUrl} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* Sticky Confirm Save All Button */}
        {rows.length > 0 && (
          <div style={{ position: 'sticky', bottom: 0, paddingTop: 8, background: 'linear-gradient(180deg, transparent, var(--bg-1) 24%)' }}>
            <button
              type="button"
              id="btn-save-batch"
              className="btn-gold"
              disabled={readyItems.length === 0 || saving || scanning}
              onClick={handleSaveAll}
            >
              <PngIcon name="plus-dark" size={19} />
              {saving
                ? `กำลังบันทึก ${readyItems.length} รายการ…`
                : `บันทึกทั้งหมด ${readyItems.length} รายการ (${fmtTHB(readyTotalThb)})`}
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
