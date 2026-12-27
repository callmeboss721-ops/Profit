import { useCallback, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { parseQuickCommandLine } from '../lib/quickCommand';
import { inferChannelFromWallet } from '../lib/channels';
import { fmtTHB } from '../lib/format';
import { useUi } from './ui';
import { CePaymentBadge, PAYMENT_METHOD_LABELS } from './CePaymentMethodBadges';
import { CeLoadingCircle } from './CeLoadingCircles';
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

export default function V17QuickCapture({ openBatchSlips, onOpenAi }) {
  const { activeWallets, categories, fxMap, settings, saveTransaction } = useStore();
  const { toast } = useUi();
  const inputRef = useRef(null);

  const [line, setLine] = useState('');
  const [method, setMethod] = useState(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [listening, setListening] = useState(false);

  const effective =
    line.trim() && method && !detectMethod(line) ? `${line} ${METHODS.find((m) => m.id === method).token}` : line;

  const parsed = useMemo(
    () => parseQuickCommandLine(effective, { wallets: activeWallets, categories }),
    [effective, activeWallets, categories],
  );
  const parsedMethod = detectMethod(effective) ?? method;

  const pick = (id) => {
    setMethod((cur) => (cur === id ? null : id));
    inputRef.current?.focus();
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
      toast(`บันทึก ${parsed.note} ${fmtTHB(parsed.amount)} แล้ว`);
    } catch (e) {
      toast(e?.message || 'บันทึกไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const scan = (source = 'album') => {
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      openBatchSlips?.(source);
    }, 900);
  };

  const voice = useCallback(() => {
    inputRef.current?.focus();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast('โฟกัสช่องคำสั่งด่วนแล้ว — พิมพ์หรือใช้ไมค์คีย์บอร์ดมือถือได้เลย');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'th-TH';
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.onresult = (e) => {
        const transcript = e?.results?.[0]?.[0]?.transcript;
        if (transcript) setLine(transcript);
      };
      rec.start();
    } catch {
      setListening(false);
    }
  }, [toast]);

  return (
    <>
      <section data-layer="section/payment-methods" aria-label="ช่องทางชำระเงิน">
        <div className="v17-scroll-x">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="v17-pay"
              aria-pressed={method === m.id}
              onClick={() => pick(m.id)}
            >
              <CePaymentBadge method={m.id} size={26} />
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section data-layer="section/ai-command-bar" aria-label="คำสั่งบันทึกบรรทัดเดียว" className="v17-card">
        <div className="v17-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <CeIcon3D name="act-bolt-fast" style={{ width: 21, height: 21 }} alt="" />
            <h2 className="v17-h">พิมพ์บรรทัดเดียว บันทึกทันที</h2>
          </div>
          {onOpenAi ? (
            <button type="button" className="v17-link" onClick={onOpenAi}>
              <CeIcon3D name="nav-ai-robot" style={{ width: 18, height: 18 }} alt="" />
              AI CFO
            </button>
          ) : (
            <span className="v17-note">AI NLP</span>
          )}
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
            onChange={(e) => setLine(e.target.value)}
            aria-label="พิมพ์รายการ เช่น กาแฟ 120 ทรูมันนี่"
            placeholder="เช่น กาแฟ 120 ทรูมันนี่, เติมน้ำมัน 1200 visa"
          />
          <button type="button" className="v17-mic" onClick={voice} aria-label="สั่งด้วยเสียง" aria-pressed={listening}>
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
          <div className="v17-scroll-x" style={{ paddingTop: 9 }}>
            <button type="button" className="v17-chip" onClick={() => scan('album')}>
              <CeIcon3D name="act-scan-slip" alt="" />
              <span>อัลบั้มรูป</span>
            </button>
            <button type="button" className="v17-chip" onClick={() => scan('files')}>
              <CeIcon3D name="cat-bills-utility" alt="" />
              <span>ไฟล์ Statement</span>
            </button>
            {SAMPLES.map((s) => (
              <button key={s.text} type="button" className="v17-chip" onClick={() => setLine(s.text)}>
                <CeIcon3D name={s.icon} alt="" />
                <span>{s.text}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {scanning && (
        <div className="v17-busy" role="status" aria-live="polite">
          <CeLoadingCircle tier="hard" size={68} label="AI กำลังอ่านสลิป…" />
        </div>
      )}
    </>
  );
}
