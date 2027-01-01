import { m } from 'framer-motion';
import { PAGE_IN } from '../lib/motion';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { logoUrl, ceBrandUrl, findProvider } from '../lib/logos';
import { findMerchant, resolveTxMerchant } from '../lib/merchants';
import {
  pngBadgeUrl,
  pngGlyphUrl,
  pngSpaceUrl,
  opticalIconUrl,
  opticalLogoUrl,
} from '../lib/uiAssets';
import { fmtCurrency, fmtTHB, HIDDEN } from '../lib/format';
import { walletNumberLabel } from '../lib/walletNumbers';
import { ICON_MAP } from '../lib/iconSet';
import { useStore } from '../lib/store';
import { X } from 'lucide-react';
import { resolveCeAsset } from '../lib/asset-map';
import PageHero from './PageHero';
import PageBackground from './PageBackground';
import { categoryArt } from '../lib/categoryArt';

const ICON_SIZE = 20;
const STROKE = 1.75;

/** Precision PNG Glyph (`public/assets/ui/png/glyph/*.png`) with automatic Daylight/Slate contrast. */
export function PngIcon({ name, size = ICON_SIZE, className = '', style, alt = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [name]);
  const key = name || 'ellipsis';
  const src = pngGlyphUrl(key);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        aria-hidden={alt ? undefined : 'true'}
        draggable={false}
        onError={() => setFailed(true)}
        className={`png-ic ${className}`.replace(/\s+/g, ' ').trim()}
        style={{ width: size, height: size, ...style }}
      />
    );
  }
  const FallbackCmp = ICON_MAP[name] || ICON_MAP.ellipsis;
  return <FallbackCmp size={size} strokeWidth={STROKE} aria-hidden="true" className={className} style={style} />;
}

/** 2026 Glass-Jewel & Duotone Menu PNG (`resolveCeAsset`). */
export function Menu26Icon({ name, size = 42, className = '', style, alt = '' }) {
  const src = resolveCeAsset(name);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      aria-hidden={alt ? undefined : 'true'}
      draggable={false}
      decoding="sync"
      className={`menu26-ic ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
    />
  );
}

/**
 * Optical Icon Set v4.1 — one of the 32 transparent marks registered in
 * `public/assets/ui/icons-manifest.json` (`actions` · `badges` · `categories` ·
 * `nav` · `wallets`). Sits inside `.jv41-tile` for the Dark Glass tile look.
 */
export function OpticalIcon({ id, size = 28, className = '', style, alt = '' }) {
  const src = opticalIconUrl(id);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      aria-hidden={alt ? undefined : 'true'}
      draggable={false}
      className={`jv41-ic ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
    />
  );
}

/** Squircle PNG Medallion (`public/assets/ui/png/badge/*.png`). */
export function PngBadge({ name, size = 40, className = '', style, alt = '' }) {
  const src = pngBadgeUrl(name);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      aria-hidden={alt ? undefined : 'true'}
      draggable={false}
      className={`png-badge ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
    />
  );
}

export function BrandMark({ size = 40, rounded = 12 }) {
  const [failed, setFailed] = useState(false);
  const src = ceBrandUrl();
  if (!src || failed) {
    return (
      <span
        style={{
          width: size,
          height: size,
          borderRadius: rounded,
          display: 'grid',
          placeItems: 'center',
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
          fontWeight: 800,
          fontSize: Math.round(size * 0.38),
          flexShrink: 0,
        }}
      >
        OS
      </span>
    );
  }
  return (
    <img
      src={src}
      alt="OS EMPIRE"
      width={size}
      height={size}
      draggable={false}
      onError={() => setFailed(true)}
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        objectFit: 'cover',
        flexShrink: 0,
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.14)',
      }}
    />
  );
}

/** CE EMPIRE 3D Nocturne Isometric Diorama (`public/assets/ui/png/space/*.png`). */
export function SpaceDiorama({ name, size = 108, className = '', style, alt = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [name]);
  const src = pngSpaceUrl(name);
  if (!src || failed) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      aria-hidden={alt ? undefined : 'true'}
      draggable={false}
      onError={() => setFailed(true)}
      className={`ce-diorama-img ${className}`.trim()}
      style={{ width: size, height: size, objectFit: 'contain', ...style }}
    />
  );
}

/** CE EMPIRE Nocturne Diorama Empty State — tactile 3D architectural dioramas with 28px directional breathing room. */
const V9_EMPTY = { transactions: 1, goals: 1, debts: 1, wallets: 1, budgets: 1, tasks: 1 };

export function EmptyVisual({ kind = 'ledger', title, subtitle, compact = false, children }) {
  if (V9_EMPTY[kind]) {
    const sz = compact ? 76 : 124;
    return (
      <div className={`empty-3d ${compact ? 'compact' : ''}`} data-empty-kind={kind}>
        <img
          src={`/assets/ui/png/v9/empty/empty-${kind}.webp`}
          alt=""
          aria-hidden="true"
          width={sz}
          height={sz}
          draggable={false}
          className="ce-space-diorama float-idle"
          style={{ width: sz, height: sz, objectFit: 'contain', background: 'transparent', border: 0 }}
        />
        {title && <span style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--text)' }}>{title}</span>}
        {subtitle && <span className="label-xs" style={{ maxWidth: 300, lineHeight: 1.5 }}>{subtitle}</span>}
        {children}
      </div>
    );
  }
  const spaceName = kind === 'shield' ? 'space-vault-monolith' : 'space-treasury-citadel';
  const glyphName = kind === 'shield' ? 'shield-check' : 'receipt';
  const spaceSrc = pngSpaceUrl(spaceName);
  return (
    <div className={`empty-3d ${compact ? 'compact' : ''}`}>
      {spaceSrc ? (
        <SpaceDiorama name={spaceName} size={compact ? 68 : 110} className="ce-space-diorama" />
      ) : (
        <span
          style={{
            width: compact ? 42 : 48,
            height: compact ? 42 : 48,
            borderRadius: 15,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--accent-soft)',
          }}
        >
          <PngIcon name={glyphName} size={compact ? 20 : 23} />
        </span>
      )}
      {title && <span style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--text)' }}>{title}</span>}
      {subtitle && <span className="label-xs" style={{ maxWidth: 300, lineHeight: 1.5 }}>{subtitle}</span>}
      {children}
    </div>
  );
}

const PROVIDER_ACCENTS = {
  KBANK: '#00A950',
  MAKE: '#00B894',
  SCB: '#6C3BAA',
  KTB: '#00AEEF',
  BBL: '#1E4598',
  BAY: '#F5A623',
  KEPT: '#B3282D',
  TTB: '#0050F0',
  KKP: '#635BFF',
  DIME: '#00D66C',
  INNOVESTX: '#7C3AED',
  GSB: '#EC008C',
  UOB: '#0033A1',
  CIMBT: '#EC1C24',
  TISCO: '#005BAC',
  LHBANK: '#6D6E71',
  ICBCT: '#C8102E',
  SCBT: '#0072CE',
  TRUEMONEY: '#FF6A00',
  PAOTANG: '#00AEEF',
  LINEPAY: '#06C755',
  SHOPEEPAY: '#EE4D2D',
  YOUTRIP: '#6B2D90',
  PAYPAL: '#003087',
  WISE: '#9FE870',
  REVOLUT: '#0075EB',
  USDT: '#26A17B',
  USDC: '#2775CA',
  BINANCE: '#F0B90B',
  BINANCE_TH: '#F0B90B',
  PHANTOM: '#AB9FF2',
  BITGET_WALLET: '#00D0E0',
  BITGET: '#00D0E0',
  OKX: '#334155',
  OKX_WALLET: '#84CC16',
  BYBIT: '#F7A600',
  METAMASK: '#F6851B',
  TRUST: '#3375BB',
  BITKUB: '#00C853',
  ORBIX: '#00C4B4',
  MAXBIT: '#10B981',
  COINBASE: '#0052FF',
  BASE_WALLET: '#0052FF',
  CRYPTOCOM: '#1199FA',
  KRAKEN: '#7132F5',
  LEDGER: '#1E293B',
  BTC: '#F7931A',
  ETH: '#627EEA',
  SOL: '#14F195',
  BNB: '#F3BA2F',
  XRP: '#334155',
  TRX: '#FF0013',
  CASH: '#64748B',
};

/** Clean 2026 Fintech Account Card (Wise × Apple Wallet × Toss). */
export function ExecutiveWalletCard({ wallet, balance, balanceThb, hide, onClick }) {
  const cur = wallet.currency || 'THB';
  const accentColor = PROVIDER_ACCENTS[wallet.providerCode] || 'var(--accent)';
  return (
    <button type="button" className="wallet-card-modern" onClick={onClick}>
      <span className="wallet-accent-bar" style={{ background: accentColor }} aria-hidden="true" />
      <div className="between" style={{ width: '100%', alignItems: 'center' }}>
        <div className="row" style={{ gap: 9, minWidth: 0 }}>
          <WalletLogo code={wallet.providerCode} size={34} />
          <div className="col" style={{ gap: 0, minWidth: 0 }}>
            <span className="truncate" style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{wallet.name}</span>
            <span className="label-xs num" style={{ fontSize: 11.5 }}>
              {[cur, walletNumberLabel(wallet)].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
      </div>

      <div className="col" style={{ gap: 1, marginTop: 14, width: '100%' }}>
        <span className="label-xs" style={{ fontSize: 11 }}>ยอดคงเหลือ</span>
        <span className="num-lg" style={{ fontSize: 18.5, fontWeight: 800, color: balance < 0 ? 'var(--expense)' : 'var(--text)' }}>
          {hide ? HIDDEN : fmtCurrency(balance, cur)}
        </span>
        {cur !== 'THB' && !hide && (
          <span className="label-xs num" style={{ fontSize: 11 }}>≈ {fmtTHB(balanceThb)}</span>
        )}
      </div>
    </button>
  );
}

const GROUP_GLYPH = { bank: 'landmark', ewallet: 'smartphone', crypto: 'coins', cash: 'wallet' };
const PAD_MARK_BG = {
  BITKUB: '#ffffff',
  BITTAZA: '#0c121b',
  TRUST: '#ffffff',
  SCBT: '#ffffff',
  SHOPEEPAY: '#ffffff',
  LINEPAY: '#ffffff',
};

export function WalletLogo({ code, mini = false, size, className = '' }) {
  const p = findProvider(code);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [code]);
  const url = p?.file ? logoUrl(p.file) : null;
  const dimStyle = size ? { width: size, height: size } : undefined;
  const padBg = PAD_MARK_BG[code];

  let inner;
  if (url && !failed) {
    inner = (
      <div
        className={`logo-box ${padBg ? 'pad-mark' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
        style={dimStyle || padBg ? { ...dimStyle, ...(padBg ? { background: padBg } : null) } : undefined}
      >
        <img src={url} alt={p.en} decoding="sync" onError={() => setFailed(true)} />
      </div>
    );
  } else if (mini || size || (p && !p.file)) {
    const icName = p?.icon || GROUP_GLYPH[p?.group] || 'wallet';
    const icSz = mini ? 12 : size ? Math.round(size * 0.58) : 22;
    inner = (
      <div className={`logo-fallback ${className}`.trim()} aria-label={p?.th || code} style={dimStyle}>
        <PngIcon name={icName} size={icSz} />
      </div>
    );
  } else {
    inner = (
      <div className="logo-fallback" aria-label={p?.th || code} style={{ ...dimStyle, fontSize: (code || '').length > 6 ? 8.5 : 10.5 }}>
        {code}
      </div>
    );
  }
  return mini ? <span className="mini-logo">{inner}</span> : inner;
}

/**
 * 100% Genuine Official Merchant / Brand Logo (`public/assets/logos/merchants/*` or provider).
 * `optical` swaps in the de-matted transparent copy from `public/assets/ui/brand-optical/`
 * so the mark can sit on a Dark Glass Tile without a solid white plate (the original
 * logo files are never modified; if no de-matted copy exists we fall back to them).
 */
export function MerchantLogo({ code, size = 42, rounded = 12, optical = false }) {
  const m = findMerchant(code);
  const [failed, setFailed] = useState(false);
  const [markFailed, setMarkFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    setMarkFailed(false);
  }, [code]);
  if (!m?.url || failed) return null;
  const padBg = optical ? null : PAD_MARK_BG[m.code];
  const src = optical && !markFailed ? opticalLogoUrl(m.file) || m.url : m.url;
  return (
    <span
      className={`merchant-box ${padBg ? 'pad-mark' : ''} ${optical ? 'ce-brand-mark' : ''}`.replace(/\s+/g, ' ').trim()}
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        ...(padBg ? { background: padBg } : null),
      }}
    >
      <img
        src={src}
        alt={m.name}
        decoding="sync"
        onError={() => {
          if (optical && !markFailed) setMarkFailed(true);
          else setFailed(true);
        }}
      />
    </span>
  );
}

export function CategoryIcon({ cat, transfer, size = 40 }) {
  const art = transfer ? null : categoryArt(cat);
  const isOptical = art?.kind === 'optical';
  const isArt = art?.kind === 'art';
  const style = {
    width: size,
    height: size,
    background: transfer || isArt || isOptical ? undefined : cat?.color || '#7A8497',
    '--lux-tone': art?.tone,
  };
  const icSz = Math.round(size * 0.56);
  return (
    <span
      className={`cat-ic ${transfer ? 'repeat' : ''} ${isArt || isOptical ? 'cat-ic-art' : ''} ${isOptical ? 'cat-ic-opt' : ''}`}
      style={style}
    >
      {transfer ? (
        <PngIcon name="repeat" size={icSz} />
      ) : isArt || isOptical ? (
        <img
          className={isOptical ? 'cat-ic-opt-img' : 'cat-ic-3d'}
          src={art.src}
          alt=""
          draggable={false}
          decoding="sync"
        />
      ) : (
        <PngIcon name={cat?.icon || 'ellipsis'} size={icSz} />
      )}
    </span>
  );
}

// Persistent session cache for real transaction photos/slips so scrolling never flickers
const slipThumbCache = new Map();

/**
 * Real Transaction Visual (`TxRealAvatar`) — STRICT "ภาพของจริงของรายการนั้น ห้ามใช้ภาพมั่ว"
 */
export function TxRealAvatar({ tx, size = 44, interactivePhoto = false }) {
  const { categories, wallets, getSlipUrl } = useStore();
  const { openSlip } = useUi();
  const [photoUrl, setPhotoUrl] = useState(() => (tx?.slipId ? slipThumbCache.get(tx.slipId) || null : null));
  const [mFailed, setMFailed] = useState(false);

  useEffect(() => {
    setMFailed(false);
  }, [tx?.merchantCode, tx?.note]);

  useEffect(() => {
    let alive = true;
    if (!tx?.slipId) {
      setPhotoUrl(null);
      return;
    }
    if (slipThumbCache.has(tx.slipId)) {
      setPhotoUrl(slipThumbCache.get(tx.slipId));
      return;
    }
    getSlipUrl(tx.slipId)
      .then((u) => {
        if (!alive || !u) return;
        slipThumbCache.set(tx.slipId, u);
        setPhotoUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [tx?.slipId, getSlipUrl]);

  if (!tx) return null;
  const isTransfer = tx.type === 'transfer';
  const cat = categories.find((c) => c.id === tx.categoryId);
  const wallet = wallets.find((w) => w.id === tx.walletId);
  const toWallet = tx.toWalletId ? wallets.find((w) => w.id === tx.toWalletId) : null;

  // 1. Real attached photo / slip of THIS transaction
  if (tx.slipId && photoUrl) {
    const rounded = Math.round(size * 0.28);
    const inner = (
      <span className="tx-real-wrap" style={{ width: size, height: size }}>
        <img
          src={photoUrl}
          alt={tx.note || cat?.name || 'รูปจริงของรายการ'}
          className="tx-real-photo"
          style={{ width: size, height: size, borderRadius: rounded }}
        />
        {wallet?.providerCode && <WalletLogo code={wallet.providerCode} mini />}
      </span>
    );
    if (interactivePhoto) {
      return (
        <button
          type="button"
          style={{ padding: 0, flexShrink: 0 }}
          onClick={(e) => {
            e.stopPropagation();
            openSlip({
              src: photoUrl,
              slipId: tx.slipId,
              caption: `${tx.note || cat?.name || 'รายการ'} · ${fmtCurrency(tx.amount, tx.currency)}`,
            });
          }}
          aria-label="แตะดูรูปจริงเต็มจอ"
        >
          {inner}
        </button>
      );
    }
    return inner;
  }

  // 2. Real Transfer Pair: From Official Wallet Logo -> To Official Wallet Logo
  if (isTransfer) {
    const subSz = Math.round(size * 0.66);
    return (
      <span className="tx-transfer-pair" style={{ width: size, height: size }} aria-label="โอนระหว่างวอลเล็ท">
        <span className="from-w">
          <WalletLogo code={wallet?.providerCode || 'CASH'} size={subSz} />
        </span>
        <span className="to-w">
          <WalletLogo code={toWallet?.providerCode || 'CASH'} size={subSz} />
        </span>
        <span className="arr-w" aria-hidden="true">
          <PngIcon name="arrow-right" size={10} />
        </span>
      </span>
    );
  }

  // 3. Real Official Merchant / Brand / Biller Logo
  const merchant = resolveTxMerchant(tx);
  if (merchant?.url && !mFailed) {
    const rounded = Math.round(size * 0.28);
    const padBg = PAD_MARK_BG[merchant.code];
    return (
      <span className="tx-real-wrap" style={{ width: size, height: size }}>
        <span
          className={`merchant-box ${padBg ? 'pad-mark' : ''}`}
          style={{ width: size, height: size, borderRadius: rounded, ...(padBg ? { background: padBg } : null) }}
        >
          <img src={merchant.url} alt={merchant.name} decoding="sync" onError={() => setMFailed(true)} />
        </span>
        {wallet?.providerCode && <WalletLogo code={wallet.providerCode} mini />}
      </span>
    );
  }

  // 4. Real Paying Bank / E-Wallet / Crypto Official Logo (with mini category indicator), or CategoryIcon for plain cash
  const prov = findProvider(wallet?.providerCode);
  if (prov?.file) {
    const miniSz = Math.max(17, Math.round(size * 0.41));
    return (
      <span className="tx-real-wrap" style={{ width: size, height: size }}>
        <WalletLogo code={wallet.providerCode} size={size} />
        <span
          className="mini-cat-dot"
          style={{ width: miniSz, height: miniSz, background: cat?.color || '#7A8497' }}
          title={cat?.name || ''}
        >
          <PngIcon name={cat?.icon || 'ellipsis'} size={Math.round(miniSz * 0.62)} />
        </span>
      </span>
    );
  }

  return <CategoryIcon cat={cat} transfer={false} size={size} />;
}

let overlaySeq = 60;

// Sheets accumulate their z-index for the lifetime of the session, so confirm
// dialogs, toasts and lightboxes must draw from the same counter to stay on top
// of whichever sheet opened before them.
function allocOverlayZ(span = 2) {
  overlaySeq += span;
  return overlaySeq;
}

let pageScrollLocks = 0;
let pageScrollPrev = null;

// Bottom sheets are position:fixed, so without this the page behind them keeps
// scrolling when a drag starts on the backdrop, grip or header.
function lockPageScroll() {
  if (pageScrollLocks++ > 0) return;
  const root = document.documentElement;
  const scrollbar = window.innerWidth - root.clientWidth;
  pageScrollPrev = {
    overflow: root.style.overflow,
    paddingRight: document.body.style.paddingRight,
  };
  root.style.overflow = 'hidden';
  if (scrollbar > 0) {
    const current = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
    document.body.style.paddingRight = `${current + scrollbar}px`;
  }
}

function unlockPageScroll() {
  if (--pageScrollLocks > 0) return;
  pageScrollLocks = 0;
  document.documentElement.style.overflow = pageScrollPrev?.overflow ?? '';
  document.body.style.paddingRight = pageScrollPrev?.paddingRight ?? '';
  pageScrollPrev = null;
}

const FULL_PAGE_BACKGROUNDS = new Set(['categories', 'recurring', 'reports', 'security', 'trash', 'bot']);

export function Sheet({ title, onClose, children, full = false, right, hero, background }) {
  const [zBase] = useState(() => allocOverlayZ(2));
  useEffect(() => {
    lockPageScroll();
    return unlockPageScroll;
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const tg = window.Telegram?.WebApp;
    const bb = tg?.BackButton;
    if (bb && tg.initData) {
      bb.show();
      bb.onClick(onClose);
      return () => {
        window.removeEventListener('keydown', onKey);
        bb.offClick(onClose);
        bb.hide();
      };
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <>
      <div className="backdrop" style={{ zIndex: zBase }} onClick={onClose} />
      <m.section {...(full ? PAGE_IN : {})} className={`sheet ce-kit ${full ? 'full' : ''}`} style={{ zIndex: zBase + 1 }} role="dialog" aria-modal="true" aria-label={title}>
        {(background || (full && FULL_PAGE_BACKGROUNDS.has(hero))) && <PageBackground page={background || hero} />}
        {!full && <div className="sheet-grip" />}
        <header className="sheet-head" style={full ? { paddingTop: 12 } : undefined}>
          <button className="icon-btn plain" onClick={onClose} aria-label="ปิด">
            {full ? <PngIcon name="chevron-left" size={22} /> : <X size={20} strokeWidth={2.4} />}
          </button>
          <h2 className="h1">{title}</h2>
          {right || <span style={{ width: 44 }} />}
        </header>
        <div className="sheet-body">
          {hero && <PageHero page={hero} />}
          {children}
        </div>
      </m.section>
    </>,
    document.body,
  );
}

// ---------- confirm dialog, toast & full-screen slip viewer ----------
const UiCtx = createContext(null);
export const useUi = () => useContext(UiCtx);

export function UiProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [slipModal, setSlipModal] = useState(null);

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setDialog({ ...opts, resolve, zBase: allocOverlayZ(2) });
      }),
    [],
  );
  const showToast = useCallback((msg) => {
    const ms = String(msg).length > 60 ? 7000 : 2200;
    setToast({ msg, ms, zBase: allocOverlayZ(2) });
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(() => setToast(null), ms);
  }, []);

  useEffect(() => {
    const onStorageFull = (e) => showToast(e.detail.message);
    window.addEventListener('ce:storage-full', onStorageFull);
    return () => window.removeEventListener('ce:storage-full', onStorageFull);
  }, [showToast]);

  const openSlip = useCallback((opts) => {
    setSlipModal({ ...opts, zBase: allocOverlayZ(2) });
  }, []);

  const close = (v) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <UiCtx.Provider value={{ confirm, toast: showToast, openSlip }}>
      {children}
      {dialog &&
        createPortal(
          <>
            <div className="backdrop dialog-backdrop" style={{ zIndex: dialog.zBase }} onClick={() => close(false)} />
            <div className="dialog" role="alertdialog" aria-modal="true" style={{ zIndex: dialog.zBase + 1 }}>
              <h3 className="h1" style={{ marginBottom: 8 }}>{dialog.title}</h3>
              {dialog.message && <p className="muted" style={{ margin: '0 0 18px', fontWeight: 300 }}>{dialog.message}</p>}
              <div className="row" style={{ gap: 10 }}>
                <button className="btn-ghost grow" style={{ color: 'var(--text-2)', borderColor: 'var(--line-2)', background: 'transparent' }} onClick={() => close(false)}>
                  {dialog.cancelText || 'ยกเลิก'}
                </button>
                {dialog.danger ? (
                  <button className="btn-danger grow" style={{ minHeight: 44 }} onClick={() => close(true)}>
                    {dialog.okText || 'ยืนยัน'}
                  </button>
                ) : (
                  <button className="btn-gold grow" style={{ minHeight: 44 }} onClick={() => close(true)}>
                    {dialog.okText || 'ยืนยัน'}
                  </button>
                )}
              </div>
            </div>
          </>,
          document.body,
        )}
      {slipModal && <SlipLightbox {...slipModal} onClose={() => setSlipModal(null)} />}
      {toast && <div className="toast" role="status" style={{ zIndex: toast.zBase, animationDuration: `${toast.ms}ms` }}>{toast.msg}</div>}
    </UiCtx.Provider>
  );
}

function SlipLightbox({ src: initialSrc, slipId, caption, onClose, zBase }) {
  const { getSlipUrl } = useStore();
  const [src, setSrc] = useState(initialSrc || null);
  const [loading, setLoading] = useState(!initialSrc && Boolean(slipId));
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let revoked = null;
    if (!initialSrc && slipId) {
      setLoading(true);
      getSlipUrl(slipId)
        .then((u) => {
          revoked = u;
          setSrc(u);
        })
        .finally(() => setLoading(false));
    }
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [initialSrc, slipId, getSlipUrl, onClose]);

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="ดูสลิปขยายเต็มจอ" style={{ zIndex: zBase }}>
      <div className="lightbox-bar">
        <div className="col grow" style={{ gap: 0 }}>
          <span style={{ fontWeight: 600 }}>รูปสลิป</span>
          {caption && <span className="label-xs truncate">{caption}</span>}
        </div>
        <div className="row" style={{ gap: 8 }}>
          {src && (
            <>
              <button className="icon-btn" onClick={() => setZoomed((z) => !z)} aria-label={zoomed ? 'ย่อ' : 'ขยาย'}>
                <PngIcon name={zoomed ? 'zoom-out' : 'zoom-in'} size={20} />
              </button>
              <a className="icon-btn" href={src} download="slip.png" aria-label="ดาวน์โหลดสลิป">
                <PngIcon name="download" size={20} />
              </a>
            </>
          )}
          <button id="btn-close-lightbox" className="icon-btn" onClick={onClose} aria-label="ปิดรูปสลิป">
            <PngIcon name="x" size={22} />
          </button>
        </div>
      </div>
      <div className="lightbox-stage" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {loading ? (
          <span className="label">กำลังโหลดสลิปแบบส่วนตัว…</span>
        ) : src ? (
          <img
            src={src}
            alt="สลิปเต็มจอ"
            className={zoomed ? 'zoomed' : ''}
            onClick={() => setZoomed((z) => !z)}
          />
        ) : (
          <span className="label">ไม่พบไฟล์สลิปหรือไม่มีสิทธิ์เข้าถึง</span>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function Switch({ on, onChange, label }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

/**
 * NameThatUI Ordered Steps Indicator (<ol className="nt-steps">)
 * Driven from a single zero-based `activeStep` index:
 * - Completed stages (< activeStep) replace their number with a checkmark and tint their rail
 * - Current stage (=== activeStep) carries `aria-current="step"`
 * - Future stages (> activeStep) stay muted
 */
export function Steps({ steps = [], activeStep = 0, onStepClick }) {
  return (
    <ol className="nt-steps" aria-label="ลำดับขั้นตอน">
      {steps.map((label, idx) => {
        const isDone = idx < activeStep;
        const isCurrent = idx === activeStep;
        const canClick = typeof onStepClick === 'function' && idx <= activeStep;
        return (
          <li
            key={idx}
            className="row"
            style={{
              gap: 6,
              flex: idx < steps.length - 1 ? 1 : '0 1 auto',
              minWidth: 0,
            }}
          >
            <div
              className={`nt-step ${isDone ? 'done' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={canClick ? () => onStepClick(idx) : undefined}
              style={{ cursor: canClick ? 'pointer' : 'default' }}
            >
              <span className="nt-step-ind" aria-hidden="true">
                {isDone ? '✓' : idx + 1}
              </span>
              <span className="nt-step-label">{label}</span>
            </div>
            {idx < steps.length - 1 && (
              <span className={`nt-step-rail ${isDone ? 'done' : ''}`} aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * NameThatUI Numeric Stepper (− / + pair bound to numeric value with min/max/step)
 */
export function NumericStepper({ value, onChange, min = 1, max = 999, step = 1, unit = '', ariaLabel = 'ปรับค่าตัวเลข' }) {
  const num = Number(value) || 0;
  const decDisabled = num - step < min;
  const incDisabled = num + step > max;

  return (
    <div className="nt-stepper" role="group" aria-label={ariaLabel}>
      <button
        type="button"
        className="nt-stepper-btn"
        disabled={decDisabled}
        aria-label="ลดค่า"
        onClick={() => !decDisabled && onChange(Math.max(min, Math.round((num - step) * 100) / 100))}
      >
        −
      </button>
      <span className="nt-stepper-val">
        {num}
        {unit ? ` ${unit}` : ''}
      </span>
      <button
        type="button"
        className="nt-stepper-btn"
        disabled={incDisabled}
        aria-label="เพิ่มค่า"
        onClick={() => !incDisabled && onChange(Math.min(max, Math.round((num + step) * 100) / 100))}
      >
        +
      </button>
    </div>
  );
}

