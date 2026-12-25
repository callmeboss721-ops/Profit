import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CeIcon3D, type CeLiteralIconName } from '@/components/ui/icon-3d';

export type V17TabId = 'overview' | 'wallets' | 'goals' | 'ai';

export const V17_TABS: { id: V17TabId; label: string; icon: CeLiteralIconName; subtitle: string }[] = [
  { id: 'overview', label: 'ภาพรวม', icon: 'nav-overview-chart', subtitle: 'Safe-to-Spend • บันทึกด่วน • รายการล่าสุด' },
  { id: 'wallets', label: 'กระเป๋าเงิน', icon: 'nav-portfolio-emerald', subtitle: 'สินทรัพย์รวม • โอนย้าย 1 แตะ' },
  { id: 'goals', label: 'เป้าหมาย', icon: 'nav-goals-trophy', subtitle: 'วินัยการเงิน • เป้าหมายออม • งบรายหมวด' },
  { id: 'ai', label: 'AI CFO', icon: 'nav-ai-robot', subtitle: 'Runway • จุดรั่วไหล • สรุปผู้บริหาร' },
];

const FAN_ITEMS: {
  icon: CeLiteralIconName;
  label: string;
  tone: 'inc' | 'exp' | 'scan' | 'cfo';
  action: 'income' | 'expense' | 'scan' | 'cfo';
}[] = [
  { icon: 'act-income-in', label: '+ รายรับ', tone: 'inc', action: 'income' },
  { icon: 'act-expense-out', label: '- รายจ่าย', tone: 'exp', action: 'expense' },
  { icon: 'act-scan-slip', label: 'สแกนสลิป', tone: 'scan', action: 'scan' },
  { icon: 'nav-ai-robot', label: 'ถาม CFO', tone: 'cfo', action: 'cfo' },
];

/* Fan offsets (px from the FAB centre) drawn from the v17 spec's 4-arc layout. */
const FAN_OFFSETS = [
  { x: -118, y: -58 },
  { x: -44, y: -118 },
  { x: 44, y: -118 },
  { x: 118, y: -58 },
];

export default function CeV17Dock({
  tab,
  onTab,
  onQuickAdd,
  onScan,
  onAskCfo,
}: {
  tab: V17TabId;
  onTab: (id: V17TabId) => void;
  onQuickAdd: (type: 'income' | 'expense') => void;
  onScan: () => void;
  onAskCfo: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0 });
  const fabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  const measure = () => {
    const rect = fabRef.current?.getBoundingClientRect();
    if (rect) setAnchor({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  useLayoutEffect(() => {
    if (!open) return;
    measure();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', measure);
    };
  }, [open]);

  const runAction = (action: (typeof FAN_ITEMS)[number]['action']) => {
    setOpen(false);
    if (action === 'income') onQuickAdd('income');
    else if (action === 'expense') onQuickAdd('expense');
    else if (action === 'scan') onScan();
    else onAskCfo();
  };

  const renderTab = (t: (typeof V17_TABS)[number]) => {
    const active = tab === t.id;
    return (
      <button
        key={t.id}
        id={`nav-${t.id}`}
        type="button"
        className="v17-dock-tab"
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          setOpen(false);
          onTab(t.id);
        }}
      >
        <CeIcon3D name={t.icon} alt="" />
        <span>{t.label}</span>
      </button>
    );
  };

  const overlay = (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.button
            key="v17-radial-backdrop"
            type="button"
            aria-label="ปิดเมนูลัด"
            className="v17-radial-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <div key="v17-radial-fan" className="v17-radial-anchor" style={{ left: anchor.x, top: anchor.y }}>
            {FAN_ITEMS.map((it, i) => (
              <motion.button
                key={it.label}
                type="button"
                className={`v17-radial-item v17-radial-item--${it.tone}`}
                onClick={() => runAction(it.action)}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
                animate={{ x: FAN_OFFSETS[i].x, y: FAN_OFFSETS[i].y, scale: 1, opacity: 1 }}
                exit={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 430, damping: 25, delay: i * 0.028 }}
              >
                <CeIcon3D name={it.icon} alt="" />
                <span>{it.label}</span>
              </motion.button>
            ))}
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );

  return (
    <>
      <nav data-layer="nav/bottom-dock" className={`v17-dock ${open ? 'v17-dock--open' : ''}`} aria-label="เมนูหลัก">
        {V17_TABS.slice(0, 2).map(renderTab)}
        <div className="v17-dock-fab-slot">
          <button
            ref={fabRef}
            id="nav-plus"
            type="button"
            data-layer="btn/primary/radial-trigger"
            className="v17-fab"
            aria-label="เมนูลัดด่วน"
            aria-haspopup="true"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <CeIcon3D name="act-add-plus" alt="" />
          </button>
        </div>
        {V17_TABS.slice(2).map(renderTab)}
      </nav>
      {mounted && createPortal(overlay, document.body)}
    </>
  );
}
