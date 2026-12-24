import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, LayoutGrid, Plus } from 'lucide-react';
import { APP_ROUTES, appHref } from '../../lib/appRoutes';
import { navigate } from '../../lib/router';
import { Sheet } from '../ui';
import OrbIcon from './OrbIcon';

const DOCK_SLUGS = ['summary', 'transactions', 'goals', 'analytics-reports'];

function isModifiedClick(e) {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

function RouteLink({ route, active, className = '', onNavigate, children }) {
  return (
    <a
      href={appHref(route.slug)}
      className={`${className} ${active ? 'is-active' : ''}`.trim()}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onNavigate(route);
      }}
    >
      {children}
    </a>
  );
}

export default function RouteWorkspace({ route, onQuickAdd, children }) {
  const scrollerRef = useRef(null);
  const [allOpen, setAllOpen] = useState(false);
  const activeSlug = route.slug;

  useEffect(() => {
    setAllOpen(false);
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [activeSlug]);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${route.label} · CE Life OS`;
    return () => {
      document.title = prevTitle;
    };
  }, [route.label]);

  const goRoute = (r) => navigate(appHref(r.slug));
  const goHome = (e) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    navigate(appHref(''));
  };

  const dock = DOCK_SLUGS.map((slug) => APP_ROUTES.find((r) => r.slug === slug)).filter(Boolean);

  return createPortal(
    <div className="rtx">
      <aside className="rtx-rail" aria-label="เมนูหน้าทั้งหมด">
        <a className="rtx-brand" href={appHref('')} onClick={goHome}>
          <span className="rtx-brand__mark">CE</span>
          <span className="rtx-brand__txt">
            <b>Money OS</b>
            <small>ศูนย์จัดการการเงิน</small>
          </span>
        </a>
        <nav className="rtx-rail__nav">
          {APP_ROUTES.map((r) => (
            <RouteLink key={r.slug} route={r} active={r.slug === activeSlug} className="rtx-rail__link" onNavigate={goRoute}>
              <OrbIcon icon={r.icon} tone={r.tone} size={32} />
              <span className="truncate">{r.label}</span>
            </RouteLink>
          ))}
        </nav>
        <a className="rtx-rail__home" href={appHref('')} onClick={goHome}>
          <ChevronLeft size={16} aria-hidden="true" />
          กลับหน้าหลัก
        </a>
      </aside>

      <div className="rtx-main" ref={scrollerRef}>
        <header className="rtx-top">
          <a className="rtx-top__home" href={appHref('')} onClick={goHome} aria-label="กลับหน้าหลัก">
            <ChevronLeft size={20} aria-hidden="true" />
          </a>
          <div className="rtx-top__title">
            <h1>{route.label}</h1>
            <p>{route.description}</p>
          </div>
          <button type="button" className="rtx-top__add" onClick={() => onQuickAdd?.('expense')}>
            <Plus size={15} aria-hidden="true" />
            <span>บันทึก</span>
          </button>
        </header>

        <nav className="rtx-chips" aria-label="สลับหน้า">
          {APP_ROUTES.map((r) => (
            <RouteLink key={r.slug} route={r} active={r.slug === activeSlug} className="rtx-chip" onNavigate={goRoute}>
              <OrbIcon icon={r.icon} tone={r.tone} size={22} glow={false} />
              <span>{r.short}</span>
            </RouteLink>
          ))}
        </nav>

        <main className="rtx-body" key={activeSlug}>
          {children}
        </main>
      </div>

      <nav className="rtx-dock" aria-label="ทางลัดหน้า">
        {dock.map((r) => (
          <RouteLink key={r.slug} route={r} active={r.slug === activeSlug} className="rtx-dock__link" onNavigate={goRoute}>
            <OrbIcon icon={r.icon} tone={r.tone} size={26} glow={r.slug === activeSlug} />
            <span>{r.short}</span>
          </RouteLink>
        ))}
        <button type="button" className="rtx-dock__link" onClick={() => setAllOpen(true)}>
          <OrbIcon icon={LayoutGrid} tone="slate" size={26} glow={false} />
          <span>ทั้งหมด</span>
        </button>
      </nav>

      {allOpen && (
        <Sheet title="หน้าทั้งหมด" onClose={() => setAllOpen(false)}>
          <div className="ok-allpages">
            {APP_ROUTES.map((r) => (
              <RouteLink
                key={r.slug}
                route={r}
                active={r.slug === activeSlug}
                className="ok-allpages__row"
                onNavigate={(next) => {
                  setAllOpen(false);
                  goRoute(next);
                }}
              >
                <OrbIcon icon={r.icon} tone={r.tone} size={40} />
                <span className="ok-allpages__txt">
                  <b>{r.label}</b>
                  <small>{r.description}</small>
                </span>
              </RouteLink>
            ))}
          </div>
        </Sheet>
      )}
    </div>,
    document.body,
  );
}
