import { useEffect, useMemo, useRef, useState } from 'react';
import { formatAccountNo, formatCardNo, walletNumberLabel } from '../lib/walletNumbers';
import { WalletLogo, CategoryIcon, Menu26Icon } from './ui';
import { fmtCurrency, fmtTHB, shortDate } from '../lib/format';
import { haptic } from '../lib/telegram';

/* Interactive v22 widgets: odometer, balance scrubber, spend bars, category ring,
   month forecast, streak, swipeable wallet deck and the hologram stage. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const whole = (v) => fmtTHB(Math.round(v)).replace(/\.\d+$/, '');
const daysAgo = (n) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Rolls each digit like a mechanical counter. Screen readers get the plain text. */
export function Odometer({ text }) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const chars = [...text];
  return (
    <span className="v22-odo-wrap">
      <span className="sr-only">{text}</span>
      <span className="v22-odo" aria-hidden="true">
        {chars.map((c, i) => {
          const place = chars.length - i;
          return /\d/.test(c) ? (
            <span key={`d${place}`} className="v22-odo-d">
              <span style={{ transform: `translateY(${live ? -Number(c) * 10 : 0}%)`, transitionDelay: `${Math.min(i, 8) * 28}ms` }}>
                {DIGITS.map((d) => <i key={d}>{d}</i>)}
              </span>
            </span>
          ) : (
            <span key={`s${place}`}>{c === ' ' ? '\u00a0' : c}</span>
          );
        })}
      </span>
    </span>
  );
}

/** Balance curve you can drag a light beam across to read any day. */
export function BalanceScrubber({ points, hide, yearFormat }) {
  const last = points.length - 1;
  const [at, setAt] = useState(null);
  const boxRef = useRef(null);
  const idx = at ?? last;
  const w = 320;
  const h = 92;
  const pad = 10;
  const xy = useMemo(() => {
    const min = Math.min(...points);
    const span = Math.max(...points) - min;
    return points.map((v, i) => [
      (i / last) * (w - pad * 2) + pad,
      span > 0 ? h - pad - ((v - min) / span) * (h - pad * 2) : h / 2,
    ]);
  }, [points, last]);
  const line = xy.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = xy[i - 1];
    const mid = (px + x) / 2;
    return `${d} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, '');
  const pick = (next) => {
    const v = clamp(next, 0, last);
    if (v !== idx) haptic('light');
    setAt(v);
  };
  const fromPointer = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * w;
    pick(Math.round(((x - pad) / (w - pad * 2)) * last));
  };
  const net = points[idx] - points[0];
  const when = idx === last ? 'วันนี้' : shortDate(daysAgo(last - idx), yearFormat);
  const amount = `${points[idx] < 0 ? '−' : ''}${fmtTHB(points[idx])}`;
  const [cx, cy] = xy[idx];

  return (
    <>
      <div className="v22-scrub-head">
        <span>
          <span className="v17-note">ยอดเงิน · {when}</span>
          <b className="v22-stat">{hide ? '••••' : amount}</b>
        </span>
        <span className={`v22-delta ${net < 0 ? 'is-down' : ''}`}>
          {hide ? '••••' : `${net < 0 ? '−' : net > 0 ? '+' : ''}${whole(Math.abs(net))}`}
          <em>ใน {idx} วัน</em>
        </span>
      </div>
      <div
        ref={boxRef}
        className={`v22-scrub ${at !== null ? 'is-live' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label="เลื่อนดูยอดเงินย้อนหลัง 14 วัน"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={idx}
        aria-valuetext={hide ? when : `${when} ${amount}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => (e.buttons > 0 || e.pointerType === 'mouse') && fromPointer(e)}
        onPointerUp={() => setAt(null)}
        onPointerCancel={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
          if (!step) return;
          e.preventDefault();
          pick(idx + step);
        }}
      >
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            <linearGradient id="v22-scrub-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.42" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {xy.map(([x], i) => <line key={i} className="v22-scrub-grid" x1={x} x2={x} y1={h - 5} y2={h} />)}
          <path d={`${line} L${xy[last][0]},${h} L${xy[0][0]},${h} Z`} fill="url(#v22-scrub-fill)" />
          <path className="v22-scrub-line" d={line} pathLength="1" />
          <g className="v22-scrub-beam" style={{ transform: `translateX(${cx}px)` }}>
            <line x1="0" x2="0" y1="0" y2={h} />
          </g>
          <g className="v22-scrub-dot" style={{ transform: `translate(${cx}px, ${cy}px)` }}>
            <circle r="5" fill="currentColor" />
            <circle r="2" fill="#fff" />
          </g>
        </svg>
        <i className="v22-ping" style={{ left: `${(cx / w) * 100}%`, top: `${(cy / h) * 100}%` }} aria-hidden="true" />
      </div>
    </>
  );
}

const DAY_LETTER = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

/** Seven glowing bars; tap one to read that day. `days` is oldest first. */
export function SpendBars({ days, hide }) {
  const last = days.length - 1;
  const [sel, setSel] = useState(last);
  const max = Math.max(1, ...days);
  return (
    <section className="v17-card v22-w" aria-label="รายจ่าย 7 วัน">
      <span className="v17-note">จ่าย · {sel === last ? 'วันนี้' : sel === last - 1 ? 'เมื่อวาน' : `${last - sel} วันก่อน`}</span>
      <b className="v22-stat">{hide ? '••••' : whole(days[sel])}</b>
      <div className="v22-eq">
        {days.map((v, i) => {
          const label = DAY_LETTER[daysAgo(last - i).getDay()];
          return (
            <button
              key={i}
              type="button"
              aria-pressed={sel === i}
              aria-label={hide ? label : `${label} ${whole(v)}`}
              onClick={() => {
                haptic('light');
                setSel(i);
              }}
            >
              <span><i style={{ transform: `scaleY(${hide ? 0.5 : Math.max(0.05, v / max)})`, '--i': i }} /></span>
              <em aria-hidden="true">{label}</em>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const SLICE_TONES = ['cyan', 'gold', 'violet', 'ruby'];

/** Segmented ring of this month's spending; each tap spotlights the next category. */
export function CategoryRing({ byCat, hide }) {
  const [sel, setSel] = useState(0);
  const top = byCat.rows.slice(0, 4);
  const n = top.length;
  const cur = top[n ? sel % n : 0];
  const r = 40;
  const len = 2 * Math.PI * r;
  let offset = 0;
  return (
    <button
      type="button"
      className="v17-card v22-w v22-w--tap"
      aria-label={cur ? `หมวดที่ใช้มาก ${cur.cat?.name || 'อื่น ๆ'} ${Math.round(cur.share * 100)}% แตะเพื่อดูหมวดถัดไป` : 'ยังไม่มีรายจ่ายเดือนนี้'}
      onClick={() => {
        if (n < 2) return;
        haptic('light');
        setSel((s) => (s + 1) % n);
      }}
    >
      <span className="v22-donut">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="v22-gauge-track" cx="50" cy="50" r={r} fill="none" strokeWidth="9" />
          {top.map((row, i) => {
            const size = row.share * len;
            const at = offset;
            offset += size;
            return (
              <circle
                key={row.categoryId}
                className={`v22-slice v22-tone--${SLICE_TONES[i]} ${row === cur ? 'is-on' : ''}`}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                strokeDasharray={`${Math.max(1, size - (n > 1 ? 3 : 0))} ${len}`}
                strokeDashoffset={-at}
              />
            );
          })}
        </svg>
        <span key={cur?.categoryId || 'none'} className="v22-donut-core">
          {cur ? <CategoryIcon cat={cur.cat} size={40} /> : <Menu26Icon name="stat-budget-ring" size={36} />}
        </span>
      </span>
      <span className="v22-w-foot">
        <span className="truncate">{cur ? cur.cat?.name || 'อื่น ๆ' : 'ยังไม่มีรายจ่าย'}</span>
        <b>{cur ? (hide ? '••••' : `${Math.round(cur.share * 100)}%`) : '–'}</b>
      </span>
    </button>
  );
}

/** Where this month's spending lands if the daily pace holds. */
export function ForecastArc({ spent, budget, hide, onOpen }) {
  const now = new Date();
  const day = now.getDate();
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const ready = spent > 0;
  const projected = (spent / day) * total;
  const pct = budget > 0 ? (projected / budget) * 100 : (day / total) * 100;
  const over = budget > 0 && projected > budget;
  const len = Math.PI * 42;
  return (
    <button type="button" className="v17-card v22-w v22-w--tap" onClick={onOpen}>
      <span className="v17-note">คาดจ่ายทั้งเดือน</span>
      <b className="v22-stat">{!ready ? 'รอรายจ่าย' : hide ? '••••' : whole(projected)}</b>
      <span className="v22-arc" aria-hidden="true">
        <svg viewBox="0 0 100 54">
          <path className="v22-gauge-track" d="M8,50 A42,42 0 0 1 92,50" />
          {ready && !hide && (
            <path
              className={`v22-gauge-arc v22-tone--${over ? 'ruby' : 'emerald'}`}
              d="M8,50 A42,42 0 0 1 92,50"
              strokeDasharray={`${(len * clamp(pct, 2, 100)) / 100} ${len * 2}`}
              style={{ '--len': len * 2 }}
            />
          )}
        </svg>
      </span>
      <span className="v17-note">
        {budget <= 0 ? 'แตะเพื่อตั้งงบ' : !ready ? 'ยังไม่มีข้อมูลเดือนนี้' : hide ? 'เทียบกับงบ' : over ? `เกินงบ ${whole(projected - budget)}` : `ต่ำกว่างบ ${whole(budget - projected)}`}
      </span>
    </button>
  );
}

/** Logging streak with the last seven days as lit cells. */
export function StreakWidget({ streak, logged, onOpen }) {
  return (
    <button type="button" className="v17-card v22-w v22-w--tap" onClick={onOpen}>
      <span className="v22-flame"><Menu26Icon name="badge-streak-flame" size={62} /></span>
      <b className="v22-stat">{streak} วัน</b>
      <span className="v17-note">{streak > 0 ? 'บันทึกต่อเนื่อง' : 'เริ่มนับจากวันนี้'}</span>
      <span className="v22-cells" aria-hidden="true">
        {logged.map((on, i) => <i key={i} className={on ? 'is-on' : ''} />)}
      </span>
    </button>
  );
}

const SKINS = ['obsidian', 'gold', 'emerald', 'ruby'];

/** Metal cards that tilt under the finger. Swipe the front card away, or tap one behind to raise it. */
export function WalletDeck({ rows, hide, onOpen }) {
  const cards = rows.slice(0, SKINS.length);
  const n = cards.length;
  const [front, setFront] = useState(0);
  const drag = useRef(null);
  const moved = useRef(false);
  const head = n ? front % n : 0;

  const settle = (el) => {
    drag.current = null;
    el.classList.remove('is-held');
    ['--dx', '--rx', '--ry', '--gx'].forEach((k) => el.style.removeProperty(k));
  };
  const turn = (step) => {
    haptic('light');
    setFront((head + step + n) % n);
  };

  return (
    <div className="v22-deck-wrap">
      <div className="v22-deck" style={{ '--n': n }}>
        {cards.map(({ wallet: w, native }, i) => {
          const slot = (i - head + n) % n;
          const isFront = slot === 0;
          return (
            <button
              key={w.id}
              type="button"
              className={`v22-metal v22-metal--${SKINS[i]}`}
              style={{ '--slot': slot, zIndex: n - slot }}
              aria-label={`${w.name} ${isFront ? 'เปิดรายละเอียด' : 'เลื่อนขึ้นหน้า'}`}
              onPointerDown={(e) => {
                moved.current = false;
                if (!isFront) return;
                drag.current = { x: e.clientX };
                e.currentTarget.classList.add('is-held');
              }}
              onPointerMove={(e) => {
                if (!isFront || (!drag.current && e.pointerType !== 'mouse')) return;
                const el = e.currentTarget;
                const box = el.parentElement.getBoundingClientRect();
                const px = clamp((e.clientX - box.left) / box.width, 0, 1);
                const py = clamp((e.clientY - (box.bottom - 170)) / 170, 0, 1);
                el.style.setProperty('--ry', `${(px - 0.5) * 22}deg`);
                el.style.setProperty('--rx', `${(0.5 - py) * 16}deg`);
                el.style.setProperty('--gx', `${px * 100}%`);
                if (drag.current && n > 1) {
                  const dx = e.clientX - drag.current.x;
                  if (Math.abs(dx) > 8 && !moved.current) {
                    moved.current = true;
                    el.setPointerCapture?.(e.pointerId);
                  }
                  el.style.setProperty('--dx', `${dx}px`);
                }
              }}
              onPointerUp={(e) => {
                const dx = drag.current ? e.clientX - drag.current.x : 0;
                settle(e.currentTarget);
                if (n > 1 && Math.abs(dx) > 64) turn(dx < 0 ? 1 : -1);
              }}
              onPointerCancel={(e) => settle(e.currentTarget)}
              onPointerLeave={(e) => settle(e.currentTarget)}
              onClick={() => {
                if (moved.current) {
                  moved.current = false;
                  return;
                }
                if (isFront) onOpen(w);
                else turn(slot);
              }}
            >
              <span className="v22-metal-row">
                <WalletLogo code={w.providerCode} size={28} />
                <span className="v22-metal-name">{w.name}</span>
                <b className={`v22-metal-amt ${native < 0 && !hide ? 'is-neg' : ''}`}>
                  {hide ? '••••' : `${native < 0 ? '−' : ''}${fmtCurrency(native, w.currency || 'THB')}`}
                </b>
              </span>
              {(w.accountNo || w.cardNo) && (
                <span className="v22-metal-nums">
                  {w.accountNo && <span><small>{w.group === 'crypto' ? 'ที่อยู่' : 'บัญชี'}</small>{formatAccountNo(w.accountNo, w.group)}</span>}
                  {w.cardNo && <span><small>บัตร</small>{formatCardNo(w.cardNo)}</span>}
                </span>
              )}
              <span className="v22-metal-foot">
                <i className="v22-chip" aria-hidden="true" />
                {w.holderName && <span className="v22-metal-holder">{w.holderName}</span>}
                <span>{w.cardExp ? `EXP ${w.cardExp}` : (!w.accountNo && !w.cardNo && walletNumberLabel(w)) || (w.currency || 'THB').toUpperCase()}</span>
              </span>
              <span className="v22-holo" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {n > 1 && (
        <div className="v22-dots" aria-hidden="true">
          {cards.map((c, i) => <i key={c.wallet.id} className={i === head ? 'is-on' : ''} />)}
        </div>
      )}
    </div>
  );
}

/** Levitating 3D icon inside orbit rings; leans toward the finger. */
export function HoloStage({ icon, size = 132, busy = false }) {
  const lean = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 44}deg`);
    e.currentTarget.style.setProperty('--rx', `${clamp(0.5 - (e.clientY - r.top) / r.height, -0.5, 0.5) * 34}deg`);
  };
  const rest = (e) => {
    e.currentTarget.style.removeProperty('--ry');
    e.currentTarget.style.removeProperty('--rx');
  };
  return (
    <div
      className={`v22-holo-stage ${busy ? 'is-busy' : ''}`}
      style={{ '--s': `${size}px` }}
      onPointerDown={lean}
      onPointerMove={lean}
      onPointerUp={rest}
      onPointerCancel={rest}
      onPointerLeave={rest}
    >
      <span className="v22-orbit" aria-hidden="true"><i /></span>
      <span className="v22-orbit v22-orbit--b" aria-hidden="true"><i /></span>
      <span className="v22-holo-icon"><Menu26Icon name={icon} size={size} className="v22-float" /></span>
    </div>
  );
}

/** Gold coins and emerald sparks for a saved income. Draws for about 1.4s, then stops. */
export function CoinBurst() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!ctx || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);
    const bits = Array.from({ length: 46 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.3;
      const v = 420 + Math.random() * 520;
      return { coin: i < 20, vx: Math.cos(a) * v * 0.62, vy: Math.sin(a) * v, r: i < 20 ? 7 + Math.random() * 6 : 1.4 + Math.random() * 2, spin: 6 + Math.random() * 9, p: Math.random() * 6 };
    });
    let raf = 0;
    const t0 = performance.now();
    const draw = (now) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      if (t > 1.4) return;
      ctx.globalAlpha = t > 1 ? Math.max(0, 1 - (t - 1) / 0.4) : 1;
      for (const b of bits) {
        const x = W / 2 + b.vx * t;
        const y = H * 0.56 + b.vy * t + 720 * t * t;
        if (b.coin) {
          const face = Math.abs(Math.cos(b.p + b.spin * t));
          ctx.fillStyle = '#9c701a';
          ctx.beginPath();
          ctx.ellipse(x + 1.5, y + 1.5, Math.max(1.5, b.r * face), b.r, 0, 0, 7);
          ctx.fill();
          ctx.fillStyle = face > 0.6 ? '#ffe9a3' : '#e0b544';
          ctx.beginPath();
          ctx.ellipse(x, y, Math.max(1.2, b.r * face), b.r, 0, 0, 7);
          ctx.fill();
          ctx.strokeStyle = '#b8892a';
          ctx.beginPath();
          ctx.ellipse(x, y, Math.max(0.8, b.r * face * 0.66), b.r * 0.66, 0, 0, 7);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#5df0ae';
          ctx.fillRect(x, y, b.r, b.r * 3);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="v22-coins" aria-hidden="true" />;
}

/** Laser sweep over a receipt while slips are being read. */
export function LaserScan({ done, total }) {
  return (
    <div className="v22-laser" role="status">
      <span className="v22-laser-paper" aria-hidden="true">
        {[72, 46, 88, 60, 34].map((w) => <i key={w} style={{ width: `${w}%` }} />)}
        <b />
      </span>
      <span>
        <b className="v22-stat">{done}/{total}</b>
        <span className="v17-note">กำลังอ่านสลิป</span>
      </span>
    </div>
  );
}
