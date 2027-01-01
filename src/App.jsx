import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { PAGE_IN, PAGE_OUT, TAB_SPRING } from './lib/motion';
import { useStore } from './lib/store';
import { useCloud } from './lib/cloudAccount';
import { fmtCurrency, dateTimeLabel } from './lib/format';
import { channelInfo, inferChannelFromWallet } from './lib/channels';
import { resolveTxMerchant } from './lib/merchants';
import { sfx } from './lib/soundFx';
import { Sheet, PngIcon, Menu26Icon } from './components/ui';
const TxForm = lazy(() => import('./components/forms').then((m) => ({ default: m.TxForm })));
const TxDetail = lazy(() => import('./components/forms').then((m) => ({ default: m.TxDetail })));
const WalletForm = lazy(() => import('./components/forms').then((m) => ({ default: m.WalletForm })));
import CeV17Dock, { V17_TABS } from './components/CeV17Dock';
import VoicePop from './components/VoicePop';
import { IS_STORE_APP } from './lib/storeApp';
import V17Overview from './screens/V17Overview';
import V17Wallets from './screens/V17Wallets';
import V17Goals from './screens/V17Goals';
import V17AiCfo from './screens/V17AiCfo';
import Transactions, { TxRow } from './screens/Transactions';
import QuickAddSheet from './components/QuickAddSheet';
import CeLoader from './components/CeLoader';
import Mascot from './components/Mascot';
import TabBackdrop from './components/TabBackdrop';
import PageHero from './components/PageHero';
import { EmptyScene } from './components/PageScenes';
import TxBurst from './components/TxBurst';
import BudgetSheet from './components/BudgetSheet';
import AutoRulesSheet from './components/AutoRulesSheet';
const BatchSlipSheet = lazy(() => import('./components/BatchSlipSheet'));
const Appointments = lazy(() => import('./screens/Appointments'));
const Vault = lazy(() => import('./screens/Vault'));
const Reports = lazy(() => import('./screens/Reports'));
const ProfileStudioSheet = lazy(() => import('./components/ProfileStudio').then((m) => ({ default: m.ProfileStudioSheet })));
const SoundStudioSheet = lazy(() => import('./components/ProfileStudio').then((m) => ({ default: m.SoundStudioSheet })));
const RunwayRadarSheet = lazy(() => import('./components/ExecutiveSuites').then((m) => ({ default: m.RunwayRadarSheet })));
const ExecutiveBriefSheet = lazy(() => import('./components/ExecutiveSuites').then((m) => ({ default: m.ExecutiveBriefSheet })));
const CloudIntegrationsSheet = lazy(() => import('./components/CloudIntegrationsSheet'));
const CloudAccountSheet = lazy(() => import('./components/CloudAccountSheet'));
const LifeOS = lazy(() => import('./screens/LifeOS'));
const Summary = lazy(() => import('./screens/Summary'));
const Account = lazy(() => import('./screens/Account'));
const WalletsPage = lazy(() => import('./screens/Account').then((m) => ({ default: m.WalletsPage })));
const CategoriesPage = lazy(() => import('./screens/Account').then((m) => ({ default: m.CategoriesPage })));
import {
  PinLockScreen,
  RecurringPage,
  AdvancedReportsPage,
  SecurityPinPage,
  TrashAndHistoryPage,
  BotSettingsPage,
} from './screens/Phase3And4';

/* Unified 4-screen flagship: 5-slot dock = 2 tabs + gold FAB + 2 tabs */
const OVERLAY_PAGES = new Set(['categories', 'recurring', 'reports', 'security', 'trash', 'bot']);

/* Jewel icons painted inside the command menu sheet — warmed on idle to avoid
   a flash of empty tiles the first time the menu opens. */
const MENU_ICON_WARM = [
  '/assets/ui/nav/nav-portfolio-emerald.png',
  '/assets/ui/v22/icons/act-calendar-bills.webp',
  '/assets/ui/v22/icons/act-biometric-lock.webp',
  '/assets/ui/v22/icons/stat-alert-bell.webp',
  '/assets/ui/png/badge/menu-wallets.png',
  '/assets/ui/v22/icons/act-budget-target.webp',
  '/assets/ui/categories/cat-misc-box.png',
  '/assets/ui/actions/act-bolt-fast.png',
  '/assets/ui/png/badge/menu-recurring.png',
  '/assets/ui/png/badge/menu-reports.png',
  '/assets/ui/v22/icons/stat-budget-ring.webp',
  '/assets/ui/v22/icons/act-search.webp',
  '/assets/ui/v45/act-scan-slip.webp',
  '/assets/ui/nav/nav-goals-trophy.png',
  '/assets/ui/v22/icons/badge-goal-diamond.webp',
  '/assets/ui/nav/nav-overview-chart.png',
  '/assets/ui/v22/icons/act-cloud-sync.webp',
  '/assets/ui/png/badge/menu-security.png',
  '/assets/ui/png/badge/menu-trash.png',
  '/assets/ui/nav/nav-ai-robot.png',
  '/assets/ui/optical-v41/badges/badge-sovereign-crest.webp',
  '/assets/ui/optical-v41/actions/act-voice-mic.webp',
  '/assets/ui/png/badge/menu-display.png',
];

const LEGACY_SCREENS = {
  transactions: 'รายการทั้งหมด',
  appointments: 'นัดหมาย & เตือนความจำ',
  vault: 'ตู้เซฟ',
  reportsTab: 'รายงาน',
  life: 'จัดการชีวิต',
  summary: 'บัญชี & เป้าหมาย',
  goalsFull: 'เป้าหมาย & หนี้สิน',
  account: 'เมนูและตั้งค่า',
};

/** A main tab: it slides in from the side of the dock that was tapped. It stays mounted when hidden. */
function TabPane({ active, dir, children }) {
  return (
    <m.div
      className="v17-pane"
      hidden={!active}
      initial={dir === 0 ? false : undefined}
      animate={active && dir !== 0 ? { x: [dir * 40, 0], opacity: [0, 1] } : { x: 0, opacity: 1 }}
      transition={TAB_SPRING}
    >
      {children}
    </m.div>
  );
}

export default function App() {
  const { ready, authError, hasPin, pinUnlocked, reload, notifications, settings, updateSettings } = useStore();
  const [tab, setTab] = useState('overview');
  const [visitedTabs, setVisitedTabs] = useState(() => new Set(['overview']));
  const scrollPosRef = useRef({ overview: 0 });
  const [tabDir, setTabDir] = useState(0);
  const [page, setPage] = useState(null);
  const [legacy, setLegacy] = useState(null);
  const [txForm, setTxForm] = useState(null);
  const [txView, setTxView] = useState(null);
  const [search, setSearch] = useState(false);
  const [notif, setNotif] = useState(false);
  const [walletForm, setWalletForm] = useState(false);
  const [batchSlips, setBatchSlips] = useState(false);
  const [batchPick, setBatchPick] = useState(null);
  const [appMenu, setAppMenu] = useState(false);
  const [profileStudio, setProfileStudio] = useState(false);
  const [soundStudio, setSoundStudio] = useState(false);
  const [runwayOpen, setRunwayOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [cloudHubOpen, setCloudHubOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const { enabled: cloudEnabled, recovery, linkError } = useCloud();
  useEffect(() => {
    if (recovery || (cloudEnabled && linkError)) setCloudOpen(true);
  }, [recovery, cloudEnabled, linkError]);
  const [quickAdd, setQuickAdd] = useState(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const switchTab = (nextTab) => {
    if (nextTab === tab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollPosRef.current[tab] = window.scrollY || 0;
    setVisitedTabs((prev) => {
      if (prev.has(nextTab)) return prev;
      const next = new Set(prev);
      next.add(nextTab);
      return next;
    });
    setTabDir(V17_TABS.findIndex((t) => t.id === nextTab) > V17_TABS.findIndex((t) => t.id === tab) ? 1 : -1);
    setTab(nextTab);
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPosRef.current[nextTab] || 0);
    });
  };

  useEffect(() => {
    const onPointerClick = (e) => {
      const btn = e.target?.closest?.('.v17-dock-tab, .v17-fab, .vp-fab, .v17-quick-btn, .v17-btn-gold, .v17-btn-soft, .v17-chip, .v17-tx, .c-btn, .c-row, .seg button, .inset-row');
      if (btn) sfx.tap();
    };
    document.addEventListener('click', onPointerClick, { passive: true });
    return () => document.removeEventListener('click', onPointerClick);
  }, []);

  // Warm the other tab backdrops and the menu-sheet jewel icons once the first
  // screen is idle so switching tabs or opening the menu paints instantly.
  useEffect(() => {
    const warm = () => {
      MENU_ICON_WARM.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(warm, 800);
    return () => window.clearTimeout(id);
  }, []);

  // The boot splash from index.html covers the app until data is ready, and stays long enough to be seen.
  useEffect(() => {
    const boot = document.getElementById('boot');
    if (!ready || !boot) return undefined;
    const id = window.setTimeout(() => {
      boot.classList.add('boot-done');
      window.setTimeout(() => boot.remove(), 400);
    }, Math.max(0, 900 - performance.now()));
    return () => window.clearTimeout(id);
  }, [ready]);

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 14 }}>
          <CeLoader tier="hard" />
          <span className="en gold" style={{ letterSpacing: '0.16em', fontWeight: 700 }}>OS EMPIRE</span>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="v17-shell" style={{ display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', maxWidth: 360 }}>
          <Menu26Icon name="menu-security" size={56} />
          <h1 className="h1">ต้องเข้าใช้งานผ่าน Telegram</h1>
          <p className="label" style={{ margin: 0 }}>{authError}</p>
          <button className="btn-gold" onClick={() => reload().then(() => window.location.reload())}>ลองใหม่อีกครั้ง</button>
        </div>
      </div>
    );
  }

  if (hasPin && !pinUnlocked) {
    return <PinLockScreen />;
  }

  const go = (where) => {
    if (V17_TABS.some((t) => t.id === where)) switchTab(where);
    else if (OVERLAY_PAGES.has(where)) setPage(where);
    else if (where === 'budgets') setBudgetOpen(true);
    else if (LEGACY_SCREENS[where]) setLegacy(where);
  };

  const openTx = (t) => setTxView(t);
  const openQuickAdd = (defaultType) => {
    sfx.sheetOpen();
    setQuickAdd({ defaultType: defaultType === 'income' ? 'income' : 'expense' });
  };
  const openBatchSlips = (pick = null) => {
    sfx.sheetOpen();
    setBatchPick(typeof pick === 'string' ? pick : null);
    setBatchSlips(true);
  };
  const common = {
    go,
    openTx,
    openQuickAdd,
    openBatchSlips,
    openSearch: () => { sfx.sheetOpen(); setSearch(true); },
    openNotifications: () => { sfx.sheetOpen(); setNotif(true); },
    openAppMenu: () => { sfx.sheetOpen(); setAppMenu(true); },
    openProfileStudio: () => { sfx.sheetOpen(); setProfileStudio(true); },
    openSoundStudio: () => { sfx.sheetOpen(); setSoundStudio(true); },
    openRunway: () => { sfx.sheetOpen(); setRunwayOpen(true); },
    openExecutiveBrief: () => { sfx.sheetOpen(); setBriefOpen(true); },
    openVault: () => setLegacy('vault'),
    openCloudHub: IS_STORE_APP ? undefined : () => { sfx.sheetOpen(); setCloudHubOpen(true); },
    openBudget: () => setBudgetOpen(true),
  };

  const activeTab = V17_TABS.find((t) => t.id === tab) || V17_TABS[0];
  const hideAmounts = Boolean(settings?.hideBalance);
  const unreadNotif = (notifications || []).filter((n) => !n.read).length;

  return (
    <div
      className="v17-shell ce-kit"
      data-tab={tab}
      data-layer="frame/ce-empire-v17-flagship"
    >
      <TabBackdrop tab={tab} paused={Boolean(page || legacy)} />
      <header className="v17-top" data-layer="header/top-bar">
        <div className="v26-brand">
          <Mascot tab={tab} paused={Boolean(page || legacy)} />
          <div>
            <h1 className="v17-title">
              OS EMPIRE
            </h1>
            <p className="v17-sub">{activeTab.subtitle}</p>
          </div>
        </div>
        <div className="v17-top-actions">
          <button
            type="button"
            className={`v17-pill-btn ${hideAmounts ? 'active' : ''}`}
            aria-pressed={hideAmounts}
            data-layer="btn/header/privacy-blur"
            onClick={() => updateSettings({ hideBalance: !hideAmounts })}
          >
            <Menu26Icon name="hdr-eye-aqua" size={18} />
            <span>{hideAmounts ? 'แสดงยอด' : 'ซ่อนยอด'}</span>
          </button>
          <button
            type="button"
            className="v17-pill-btn v17-pill-btn--icon"
            onClick={common.openAppMenu}
            aria-label={unreadNotif > 0 ? `เมนูทั้งหมด (มีการแจ้งเตือน ${unreadNotif} รายการ)` : 'เมนูทั้งหมด'}
          >
            <PngIcon name="sliders" size={18} />
          </button>
        </div>
      </header>

      <TxBurst />

      <main>
        {visitedTabs.has('overview') && (
          <TabPane active={tab === 'overview'} dir={tabDir}>
            <V17Overview {...common} />
          </TabPane>
        )}
        {visitedTabs.has('wallets') && (
          <TabPane active={tab === 'wallets'} dir={tabDir}>
            <V17Wallets openWalletManager={() => setPage('wallets')} />
          </TabPane>
        )}
        {visitedTabs.has('goals') && (
          <TabPane active={tab === 'goals'} dir={tabDir}>
            <V17Goals />
          </TabPane>
        )}
        {visitedTabs.has('ai') && (
          <TabPane active={tab === 'ai'} dir={tabDir}>
            <V17AiCfo openCloudHub={common.openCloudHub} openQuickAdd={openQuickAdd} openBudget={common.openBudget} go={go} />
          </TabPane>
        )}
      </main>

      <VoicePop openBatchSlips={openBatchSlips} />

      <CeV17Dock
        tab={tab}
        onTab={switchTab}
        onQuickAdd={openQuickAdd}
        onScan={openBatchSlips}
        onAskCfo={() => switchTab('ai')}
      />

      <Suspense fallback={null}>
        {page === 'wallets' && <WalletsPage onClose={() => setPage(null)} />}
        {page === 'categories' && <CategoriesPage onClose={() => setPage(null)} />}
        {page === 'recurring' && <RecurringPage onClose={() => setPage(null)} />}
        {page === 'reports' && <AdvancedReportsPage onClose={() => setPage(null)} />}
        {page === 'security' && <SecurityPinPage onClose={() => setPage(null)} />}
        {page === 'trash' && <TrashAndHistoryPage onClose={() => setPage(null)} />}
        {page === 'bot' && <BotSettingsPage onClose={() => setPage(null)} />}

        <AnimatePresence>
        {legacy && (
          <m.div key={legacy} className="legacy-overlay ce-kit" data-page={legacy} {...PAGE_IN} exit={PAGE_OUT}>
            <div className="legacy-bar">
              <button type="button" className="c-icon-btn" onClick={() => setLegacy(null)} aria-label="ย้อนกลับ">
                <PngIcon name="chevron-left" size={18} />
              </button>
              <h1 className="c-row-title">{LEGACY_SCREENS[legacy]}</h1>
            </div>
            <PageHero page={legacy} />
            <div>
              {legacy === 'transactions' && <Transactions {...common} />}
              {legacy === 'appointments' && <Appointments {...common} />}
              {legacy === 'vault' && <Vault {...common} />}
              {legacy === 'reportsTab' && <Reports {...common} />}
              {legacy === 'life' && <LifeOS {...common} />}
              {legacy === 'summary' && <Summary defaultView="summary" {...common} />}
              {legacy === 'goalsFull' && <Summary defaultView="goals" {...common} />}
              {legacy === 'account' && <Account {...common} />}
            </div>
          </m.div>
        )}
        </AnimatePresence>

        {appMenu && (
          <CommandMenuSheet
            onClose={() => setAppMenu(false)}
            go={(dest) => { setAppMenu(false); go(dest); }}
            openQuickAdd={(tp) => { setAppMenu(false); openQuickAdd(tp); }}
            openBatchSlips={() => { setAppMenu(false); setBatchSlips(true); }}
            openProfileStudio={() => { setAppMenu(false); setProfileStudio(true); }}
            openSoundStudio={() => { setAppMenu(false); setSoundStudio(true); }}
            openRunway={() => { setAppMenu(false); setRunwayOpen(true); }}
            openExecutiveBrief={() => { setAppMenu(false); setBriefOpen(true); }}
            openCloudHub={IS_STORE_APP ? undefined : () => { setAppMenu(false); setCloudHubOpen(true); }}
            openCloudAccount={() => { setAppMenu(false); setCloudOpen(true); }}
            openRules={() => { setAppMenu(false); setRulesOpen(true); }}
            openSearch={() => { setAppMenu(false); setSearch(true); }}
            openNotifications={() => { setAppMenu(false); setNotif(true); }}
          />
        )}
        {cloudOpen && <CloudAccountSheet onClose={() => setCloudOpen(false)} />}
        {cloudHubOpen && <CloudIntegrationsSheet onClose={() => setCloudHubOpen(false)} />}
        {profileStudio && <ProfileStudioSheet onClose={() => setProfileStudio(false)} />}
        {soundStudio && <SoundStudioSheet onClose={() => setSoundStudio(false)} />}
        {runwayOpen && <RunwayRadarSheet onClose={() => setRunwayOpen(false)} go={go} />}
        {briefOpen && <ExecutiveBriefSheet onClose={() => setBriefOpen(false)} />}
        {search && <SearchSheet onClose={() => setSearch(false)} openTx={openTx} />}
        {notif && <NotificationsSheet onClose={() => setNotif(false)} />}
        {batchSlips && (
          <BatchSlipSheet
            initialPick={batchPick}
            onClose={() => {
              setBatchSlips(false);
              setBatchPick(null);
            }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {txView && (
          <TxDetail
            tx={txView}
            onClose={() => setTxView(null)}
            onEdit={() => { setTxForm(txView); setTxView(null); }}
          />
        )}
        {txForm && (
          <TxForm
            initial={txForm.id ? txForm : null}
            draft={txForm.draft}
            defaultType={txForm.defaultType}
            onClose={() => setTxForm(null)}
            onAddWallet={() => setWalletForm(true)}
          />
        )}
        {walletForm && <WalletForm onClose={() => setWalletForm(false)} />}
      </Suspense>
      {quickAdd && (
        <QuickAddSheet
          defaultType={quickAdd.defaultType}
          onClose={() => setQuickAdd(null)}
          onOpenRules={() => setRulesOpen(true)}
          onFullForm={({ type, ...draft }) => { setQuickAdd(null); setTxForm({ defaultType: type, draft }); }}
        />
      )}
      {budgetOpen && <BudgetSheet onClose={() => setBudgetOpen(false)} />}
      {rulesOpen && <AutoRulesSheet onClose={() => setRulesOpen(false)} />}
    </div>
  );
}

function SearchSheet({ onClose, openTx }) {
  const { activeTx, categories, wallets } = useStore();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return activeTx
      .filter((t) => {
        const cat = categories.find((c) => c.id === t.categoryId);
        const w = wallets.find((x) => x.id === t.walletId);
        const toW = t.toWalletId ? wallets.find((x) => x.id === t.toWalletId) : null;
        const ch = channelInfo(t.channel || inferChannelFromWallet(w)).label;
        const merch = resolveTxMerchant(t);
        return [
          t.reference,
          t.note,
          merch?.name,
          merch?.code,
          cat?.name,
          w?.name,
          toW?.name,
          w?.providerCode,
          ch,
          ...(t.tags || []),
          String(t.amount),
          fmtCurrency(t.amount, t.currency),
        ].some((x) => x?.toLowerCase().includes(s));
      })
      .slice(0, 100);
  }, [q, activeTx, categories, wallets]);
  return (
    <Sheet title="ค้นหารายการ" onClose={onClose}>
      <div className="stack">
        <div style={{ position: 'relative' }}>
          <PngIcon name="search" size={19} style={{ position: 'absolute', left: 13, top: 14, opacity: 0.78 }} />
          <input id="search-input" autoFocus placeholder="ค้นหาโน้ต หมวด ยอดเงิน" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 42 }} />
        </div>
        {results.length === 0 && (
          <div className="empty">
            <EmptyScene kind="search" />
            <b>{q ? 'ไม่พบรายการ' : 'หาได้จากทุกรายการที่บันทึก'}</b>
            <span>{q ? 'ลองพิมพ์คำที่สั้นลง หรือยอดเงิน' : 'พิมพ์ชื่อร้าน หมวด กระเป๋า หรือยอดเงิน'}</span>
          </div>
        )}
        <div className="list">
          {results.map((t) => <TxRow key={t.id} tx={t} showDate onClick={() => { onClose(); openTx(t); }} />)}
        </div>
      </div>
    </Sheet>
  );
}

function NotificationsSheet({ onClose }) {
  const { notifications, markAllRead, settings } = useStore();
  const close = () => {
    markAllRead();
    onClose();
  };
  return (
    <Sheet title="การแจ้งเตือน" onClose={close}>
      {notifications.length === 0 ? (
        <div className="empty">
          <EmptyScene kind="bell" />
          <b>ยังไม่มีการแจ้งเตือน</b>
          <span>บิลใกล้ครบกำหนดและงบที่ใกล้เต็มจะขึ้นที่นี่</span>
        </div>
      ) : (
        <div className="list">
          {notifications.map((n) => (
            <div key={n.id} className="item" style={{ alignItems: 'flex-start', cursor: 'default' }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 9, background: n.read ? 'transparent' : 'var(--gold)', flexShrink: 0 }} />
              <div className="col grow" style={{ gap: 2 }}>
                <span style={{ fontWeight: 500, color: n.id.endsWith('over') ? '#ff8a95' : 'var(--warn)' }}>{n.title}</span>
                <span className="label">{n.body}</span>
                <span className="label-xs">{dateTimeLabel(n.createdAt, settings.yearFormat)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/** Grouped shortcuts for everything that is not one of the four v17 flagship screens. */
function CommandMenuSheet({
  onClose,
  go,
  openQuickAdd,
  openBatchSlips,
  openProfileStudio,
  openSoundStudio,
  openRunway,
  openExecutiveBrief,
  openCloudHub,
  openCloudAccount,
  openRules,
  openSearch,
  openNotifications,
}) {
  const { activeWallets, activeBudgets, activeLifeTasks, activeLifeHabits, notifications, settings, updateSettings } = useStore();
  const cloud = useCloud();
  const pendingTasks = activeLifeTasks.filter((t) => t.status !== 'done').length;
  const unreadCount = (notifications || []).filter((n) => !n.read).length;
  const isDark = settings.theme !== 'daylight';
  const soundOn = settings?.soundPrefs?.enabled !== false;

  return (
    <Sheet title="เมนู" onClose={onClose}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="c-split">
          <button type="button" className="c-btn c-btn-primary" onClick={() => openQuickAdd('expense')}>
            − รายจ่าย
          </button>
          <button type="button" className="c-btn c-btn-soft" onClick={() => openQuickAdd('income')}>
            + รายรับ
          </button>
        </div>

        <div className="inset-group">
          <button type="button" id="menu-open-account" className="inset-row" onClick={() => go('account')}>
            <Menu26Icon name="menu-profile" size={38} />
            <span className="col grow" style={{ gap: 1, minWidth: 0 }}>
              <span style={{ fontWeight: 600 }}>บัญชี &amp; ตั้งค่า</span>
              <span className="label-xs truncate">โปรไฟล์ · ความปลอดภัย · สำรองข้อมูล · อัตราแลกเปลี่ยน</span>
            </span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          {cloud.enabled && (
            <button type="button" id="menu-cloud-account" className="inset-row" onClick={openCloudAccount}>
              <Menu26Icon name="act-cloud-sync" size={38} />
              <span className="col grow" style={{ gap: 1, minWidth: 0 }}>
                <span style={{ fontWeight: 600 }}>บัญชีคลาวด์</span>
                <span className="label-xs truncate">
                  {!cloud.user ? 'ข้อมูลอยู่ในเครื่องนี้เท่านั้น · ล็อกอินเพื่อเก็บขึ้นคลาวด์' : cloud.status === 'error' ? 'ซิงก์ไม่สำเร็จ · แตะเพื่อดู' : cloud.user.email}
                </span>
              </span>
              <PngIcon name="chevron-right" size={15} />
            </button>
          )}
        </div>

        <div className="inset-group">
          <button type="button" className="inset-row" onClick={() => go('transactions')}>
            <Menu26Icon name="menu-ledger-all" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>รายการทั้งหมด</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={() => go('appointments')}>
            <Menu26Icon name="act-calendar" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>นัดหมาย &amp; เตือนความจำ</span>
            {pendingTasks > 0 ? <span className="c-pill">{pendingTasks}</span> : <PngIcon name="chevron-right" size={15} />}
          </button>
          <button type="button" className="inset-row" onClick={() => go('vault')}>
            <Menu26Icon name="menu-vault" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>ตู้เซฟ</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openNotifications}>
            <Menu26Icon name="stat-alert-bell" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>การแจ้งเตือน</span>
            {unreadCount > 0 ? <span className="c-pill">{unreadCount > 99 ? '99+' : unreadCount}</span> : <PngIcon name="chevron-right" size={15} />}
          </button>
        </div>

        <div className="inset-group">
          <button type="button" className="inset-row" onClick={() => go('wallets')}>
            <Menu26Icon name="menu-wallets" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>บัญชี &amp; วอลเล็ท</span>
            <span className="c-pill">{activeWallets.length}</span>
          </button>
          <button type="button" className="inset-row" onClick={() => go('budgets')}>
            <Menu26Icon name="menu-budgets" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>งบรายเดือน</span>
            <span className="c-pill">{activeBudgets.length}</span>
          </button>
          <button type="button" className="inset-row" onClick={() => go('categories')}>
            <Menu26Icon name="cat-misc-box" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>หมวดหมู่</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openRules}>
            <Menu26Icon name="act-bolt-fast" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>กฎจัดหมวดอัตโนมัติ</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={() => go('recurring')}>
            <Menu26Icon name="menu-subscriptions" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>รายการประจำ / Subscription</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={() => go('reports')}>
            <Menu26Icon name="menu-reports" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>รายงานขั้นสูง (PDF / CSV)</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={() => go('reportsTab')}>
            <Menu26Icon name="stat-budget-ring" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>สรุปรายสัปดาห์ &amp; รายงาน</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openSearch}>
            <Menu26Icon name="hdr-search" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>ค้นหารายการ</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openBatchSlips}>
            <Menu26Icon name="act-scan-slip" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>สแกนสลิป</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
        </div>

        <div className="inset-group">
          <button type="button" className="inset-row" onClick={() => go('life')}>
            <Menu26Icon name="menu-life" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>สิ่งที่ต้องทำ &amp; กิจวัตร</span>
            <span className="c-pill">{pendingTasks}</span>
          </button>
          <button type="button" className="inset-row" onClick={() => go('goalsFull')}>
            <Menu26Icon name="badge-goal-diamond" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>เป้าหมาย &amp; หนี้สิน (มุมมองเต็ม)</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openRunway}>
            <Menu26Icon name="nav-overview-chart" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>พยากรณ์เงินคงเหลือ</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openExecutiveBrief}>
            <Menu26Icon name="stat-cashflow-bars" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>การ์ดสรุปผู้บริหาร</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
        </div>

        <div className="inset-group">
          {!IS_STORE_APP && (
            <button type="button" className="inset-row" onClick={() => go('bot')}>
              <Menu26Icon name="act-cloud-sync" size={34} />
              <span className="grow" style={{ fontWeight: 500 }}>บอท Telegram &amp; สรุปอัตโนมัติ</span>
              <PngIcon name="chevron-right" size={15} />
            </button>
          )}
          <button type="button" className="inset-row" onClick={() => go('security')}>
            <Menu26Icon name="menu-security" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>PIN ล็อกแอป</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={() => go('trash')}>
            <Menu26Icon name="cat-misc-pearl" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>ถังขยะ &amp; ประวัติ</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          {openCloudHub && (
            <button type="button" className="inset-row" onClick={openCloudHub}>
              <Menu26Icon name="menu-ai" size={34} />
              <span className="grow" style={{ fontWeight: 500 }}>AI &amp; Cloud สำรองข้อมูล</span>
              <PngIcon name="chevron-right" size={15} />
            </button>
          )}
          <button type="button" className="inset-row" onClick={openProfileStudio}>
            <Menu26Icon name="menu-profile" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>โปรไฟล์</span>
            <PngIcon name="chevron-right" size={15} />
          </button>
          <button type="button" className="inset-row" onClick={openSoundStudio}>
            <Menu26Icon name={soundOn ? 'menu-sound' : 'menu-sound-off'} size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>เสียง &amp; การสั่น</span>
            <span className="c-pill">{soundOn ? 'เปิด' : 'ปิด'}</span>
          </button>
          <button type="button" className="inset-row" onClick={() => updateSettings({ theme: isDark ? 'daylight' : 'slate' })}>
            <Menu26Icon name="menu-display" size={34} />
            <span className="grow" style={{ fontWeight: 500 }}>ธีม</span>
            <span className="c-pill">{isDark ? 'มืด' : 'สว่าง'}</span>
          </button>
        </div>
      </div>
    </Sheet>
  );
}
