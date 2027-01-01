import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useStore } from '../lib/store';
import { parseQuickCommandLine } from '../lib/quickCommand';
import { inferChannelFromWallet } from '../lib/channels';
import { fmtTHB } from '../lib/format';
import { PngIcon, useUi } from './ui';
import { CePaymentBadge, PAYMENT_METHOD_LABELS } from './CePaymentMethodBadges';
import { CeIcon3D } from './ui/icon-3d';
import CeButton from './CeButton';

const METHODS = [
  { id: 'truemoney', label: 'TrueMoney', token: 'ทรูมันนี่' },
  { id: 'promptpay', label: 'PromptPay QR', token: 'promptpay' },
  { id: 'visa', label: 'VISA', token: 'visa' },
  { id: 'mastercard', label: 'Mastercard', token: 'mastercard' },
  { id: 'kbank', label: 'KBank', token: 'กสิกร' },
  { id: 'cash', label: 'เงินสด', token: 'cash' },
];

const METHOD_RX = {
  truemoney: /truemoney|tmn|ทรูมันนี่/i,
  promptpay: /promptpay|พร้อมเพย์|qr/i,
  visa: /visa|วีซ่า/i,
  mastercard: /master/i,
  kbank: /kbank|กสิกร/i,
  cash: /cash|เงินสด/i,
};

const SAMPLES = [
  { text: 'กาแฟอเมริกาโน่ 120 ทรูมันนี่', icon: 'cat-coffee-cup' },
  { text: 'ข้าวเที่ยง 185 promptpay', icon: 'cat-food-meal' },
  { text: 'เติมน้ำมัน 1200 visa', icon: 'cat-fuel-pump' },
  { text: 'ค่าไฟเดือนนี้ 2450 กสิกร', icon: 'cat-bills-utility' },
  { text: 'รับงาน CE Vault 45000 กสิกร', icon: 'act-income-in' },
];

const detectMethod = (text) => METHODS.find((m) => METHOD_RX[m.id].test(text))?.id ?? null;

const iconFor = (note, type) => {
  if (type === 'income') return 'act-income-in';
  if (/กาแฟ|ชา|มัทฉะ|ลาเต้|coffee/i.test(note)) return 'cat-coffee-cup';
  if (/ข้าว|อาหาร|ก๋วยเตี๋ยว|มื้อ|food/i.test(note)) return 'cat-food-meal';
  if (/น้ำมัน|ปั๊ม|fuel/i.test(note)) return 'cat-fuel-pump';
  if (/ทางด่วน|รถ|แท็กซี่|bts|mrt|แกร็บ/i.test(note)) return 'cat-transport-cyan';
  if (/ค่าไฟ|ค่าน้ำ|ค่าเน็ต|บิล/i.test(note)) return 'cat-bills-utility';
  if (/รายเดือน|netflix|icloud|chatgpt|youtube/i.test(note)) return 'cat-subscription-repeat';
  if (/ช้อป|เสื้อ|รองเท้า/i.test(note)) return 'cat-shopping-magenta';
  return 'cat-misc-box';
};

const GROW = { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 };

/** Floating voice entry: a round mic above the dock that stretches into a small panel, and shrinks back. */
export default function VoicePop({ openBatchSlips }) {
  const { activeWallets, categories, fxMap, saveTransaction } = useStore();
  const { toast } = useUi();
  const still = useReducedMotion();
  const inputRef = useRef(null);
  const micRef = useRef(null);
  const recRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [line, setLine] = useState('');
  const [method, setMethod] = useState(null);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState('');

  const effective =
    line.trim() && method && !detectMethod(line) ? `${line} ${METHODS.find((m) => m.id === method).token}` : line;

  const parsed = useMemo(
    () => parseQuickCommandLine(effective, { wallets: activeWallets, categories }),
    [effective, activeWallets, categories],
  );
  const parsedMethod = detectMethod(effective) ?? method;

  const hush = () => {
    const rec = recRef.current;
    recRef.current = null;
    setListening(false);
    rec?.abort();
  };

  const collapse = () => {
    hush();
    setOpen(false);
    requestAnimationFrame(() => micRef.current?.focus({ preventScroll: true }));
  };

  useEffect(() => () => recRef.current?.abort(), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') collapse();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const type = () => requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    if (!SR) {
      type();
      setHint('พิมพ์ หรือกดไมค์บนคีย์บอร์ดแล้วพูด');
      return;
    }
    try {
      const rec = new SR();
      const mine = (fn) => (e) => recRef.current === rec && fn(e);
      rec.lang = 'th-TH';
      rec.interimResults = true;
      rec.onresult = mine((e) => setLine(Array.from(e.results, (r) => r[0].transcript).join('')));
      rec.onend = mine(() => {
        recRef.current = null;
        setListening(false);
      });
      rec.onerror = mine((e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setHint('แอปใช้ไมค์ไม่ได้ พิมพ์แทนได้เลย');
        else if (e.error !== 'aborted') setHint('ไม่ได้ยินเสียง แตะไมค์แล้วพูดอีกครั้ง');
      });
      setHint('');
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
      setListening(false);
      type();
    }
  };

  const expand = () => {
    setOpen(true);
    listen();
  };

  const save = async () => {
    if (!parsed || busy) return;
    setBusy(true);
    try {
      const wal = activeWallets.find((w) => w.id === parsed.walletId) || activeWallets[0];
      const fx = parsed.currency === 'THB' ? 1 : Number(fxMap[parsed.currency] || 34.5);
      await saveTransaction({
        type: parsed.type,
        amount: parsed.amount,
        currency: parsed.currency,
        fxRate: fx,
        amountTHB: Math.round(parsed.amount * fx * 100) / 100,
        categoryId: parsed.categoryId,
        walletId: wal?.id,
        channel: inferChannelFromWallet(wal),
        merchantCode: parsed.merchantCode || null,
        date: new Date().toISOString(),
        reference: '',
        note: parsed.note,
        tags: ['สั่งด่วน', ...(parsedMethod ? [parsedMethod] : [])],
      });
      setLine('');
      setMethod(null);
      collapse();
      toast(`บันทึก ${parsed.note} ${fmtTHB(parsed.amount)} แล้ว`);
    } catch (e) {
      toast(e?.message || 'บันทึกไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const scan = (source) => {
    collapse();
    openBatchSlips?.(source);
  };

  return (
    <>
      {open && <button type="button" className="vp-shade" aria-label="ปิดช่องลงรายการด้วยเสียง" tabIndex={-1} onClick={collapse} />}
      <div className={`vp ${open ? 'vp--open' : ''}`}>
        <m.div
          className="vp-box"
          initial={false}
          animate={open ? { width: '100%', height: 'auto', borderRadius: 24 } : { width: 56, height: 56, borderRadius: 28 }}
          transition={still ? { duration: 0 } : GROW}
        >
          <AnimatePresence initial={false}>
            {open ? (
              <m.section
                key="panel"
                className="vp-panel"
                aria-label="ลงรายการด้วยเสียง"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: still ? 0 : 0.08, duration: 0.16 } }}
              >
                <div className="vp-head">
                  <h2 className="v17-h" role="status">{listening ? 'กำลังฟัง พูดได้เลย' : hint || 'พูดหรือพิมพ์ แล้วบันทึก'}</h2>
                  <button type="button" className="vp-x" onClick={collapse} aria-label="หดกลับ">
                    <PngIcon name="x" size={18} />
                  </button>
                </div>

                <form
                  className="v17-cmd-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <input
                    ref={inputRef}
                    className="v17-cmd-input"
                    value={line}
                    onChange={(e) => {
                      if (listening) hush();
                      setLine(e.target.value);
                    }}
                    aria-label="พูดหรือพิมพ์รายการ เช่น กาแฟ 120 ทรูมันนี่"
                    placeholder="เช่น กาแฟ 120 ทรูมันนี่"
                  />
                  <button
                    type="button"
                    className={`v17-mic ${listening ? 'vp-live' : ''}`}
                    onClick={listening ? hush : listen}
                    aria-label={listening ? 'หยุดฟัง' : 'พูดรายการ'}
                    aria-pressed={listening}
                  >
                    <CeIcon3D name="act-voice-mic" alt="" />
                  </button>
                </form>

                {parsed ? (
                  <div className="v17-parsed" role="status">
                    <CeIcon3D name={iconFor(parsed.note, parsed.type)} alt="" />
                    <div className="v17-tx-body">
                      <span className="v17-tx-title">{parsed.note || 'รายการใหม่'}</span>
                      <span className="v17-tx-sub">
                        {parsedMethod && (
                          <>
                            <CePaymentBadge method={parsedMethod} size={20} />
                            <span className="sr-only">ช่องทาง {PAYMENT_METHOD_LABELS[parsedMethod]}</span>
                          </>
                        )}
                        <b className={parsed.type === 'income' ? 'v17-amt--inc' : 'v17-amt--exp'}>
                          {parsed.type === 'income' ? '+' : '−'}
                          {fmtTHB(parsed.amount)}
                        </b>
                      </span>
                    </div>
                    <CeButton variant="gold" size="sm" onClick={save} disabled={busy}>
                      {busy ? 'กำลังบันทึก…' : 'บันทึก'}
                    </CeButton>
                  </div>
                ) : (
                  <div className="v17-scroll-x">
                    <button type="button" className="v17-chip" onClick={() => scan('album')}>
                      <CeIcon3D name="act-scan-slip" alt="" />
                      <span>อัลบั้มรูป</span>
                    </button>
                    <button type="button" className="v17-chip" onClick={() => scan('files')}>
                      <CeIcon3D name="cat-bills-utility" alt="" />
                      <span>ไฟล์ Statement</span>
                    </button>
                    {SAMPLES.map((s) => (
                      <button key={s.text} type="button" className="v17-chip" onClick={() => {
                            hush();
                            setLine(s.text);
                          }}>
                        <CeIcon3D name={s.icon} alt="" />
                        <span>{s.text}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="v17-scroll-x" role="group" aria-label="ช่องทางชำระเงิน">
                  {METHODS.map((mt) => (
                    <button
                      key={mt.id}
                      type="button"
                      className="v17-pay"
                      aria-pressed={parsedMethod === mt.id}
                      onClick={() => setMethod((cur) => (cur === mt.id ? null : mt.id))}
                    >
                      <CePaymentBadge method={mt.id} size={26} />
                      <span>{mt.label}</span>
                    </button>
                  ))}
                </div>
              </m.section>
            ) : (
              <m.button
                key="mic"
                ref={micRef}
                type="button"
                className="vp-fab"
                aria-label="ลงรายการด้วยเสียง"
                aria-expanded={false}
                onClick={expand}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <CeIcon3D name="act-voice-mic" alt="" />
              </m.button>
            )}
          </AnimatePresence>
        </m.div>
      </div>
    </>
  );
}
