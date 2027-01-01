import { useEffect } from 'react';

// Temporary artwork; replace the base64 files in scripts/island-media/loading/ to swap it.
const version = typeof __EMPIRE_LOADING_ASSET_VERSION__ !== 'undefined' ? __EMPIRE_LOADING_ASSET_VERSION__ : '';
const asset = (name) => `/assets/ui/loading/${name}.webp${version ? `?v=${version}` : ''}`;

const MIN_VISIBLE_MS = 600;
const FADE_MS = 350;

/**
 * Full-screen startup loader. The same component is prerendered into index.html
 * by Vite so it appears before the JavaScript bundle has loaded.
 * @param {{ progress?: number, hidden?: boolean }} props
 */
export default function EmpireLoadingScreen({ progress, hidden = false }) {
  const determinate = typeof progress === 'number' && Number.isFinite(progress);
  const value = determinate ? Math.min(100, Math.max(0, Math.round(progress))) : undefined;

  return (
    <div className="empire-loading" aria-hidden={hidden || undefined}>
      <img className="empire-loading__background" src={asset('background-night')} alt="" draggable={false} width="780" height="1387" />
      <div className="empire-loading__glow" aria-hidden="true" />
      <div className="empire-loading__content">
        <div className="empire-loading__header">
          <svg className="empire-loading__ornament" viewBox="0 0 104 24" aria-hidden="true">
            <path d="M2 12h31m38 0h31" stroke="#7e652b" strokeWidth="1" />
            <path d="m52 1 9 11-9 11-9-11z" fill="#f5b82e" />
            <path d="m52 7 4.5 5-4.5 5-4.5-5z" fill="#3fe0ff" />
          </svg>
          <p className="empire-loading__title">OS EMPIRE</p>
        </div>
        <div className="empire-loading__island">
          <img src={asset('island-night')} alt="" draggable={false} width="780" height="765" />
        </div>
        <div className="empire-loading__mascot">
          <img src={asset('mascot-lion')} alt="" draggable={false} width="480" height="644" />
        </div>
        <div
          className="empire-loading__progress"
          role="progressbar"
          aria-label="กำลังเปิดแอป"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
        >
          <span className="empire-loading__fill" style={determinate ? { width: `${value}%` } : undefined} />
        </div>
      </div>
    </div>
  );
}

/** Connect the prerendered startup screen to the app's data-ready state. */
export function useEmpireLoadingScreen(ready) {
  useEffect(() => {
    const boot = document.getElementById('boot');
    if (!boot) return undefined;
    boot.dispatchEvent(new CustomEvent('empire-loading', { detail: { ready: Boolean(ready) } }));
    if (!ready) return undefined;

    const started = Number(boot.dataset.startedAt || 0);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fade;
    const timer = window.setTimeout(() => {
      boot.classList.add('boot-done');
      boot.setAttribute('aria-hidden', 'true');
      fade = window.setTimeout(() => boot.remove(), reduced ? 0 : FADE_MS);
    }, Math.max(0, MIN_VISIBLE_MS - (performance.now() - started)));

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fade);
    };
  }, [ready]);
}
