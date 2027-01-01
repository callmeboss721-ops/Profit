import { useEffect } from 'react';

// Replace the base64 files in scripts/island-media/loading/ to swap artwork.
const version = typeof __EMPIRE_LOADING_ASSET_VERSION__ !== 'undefined' ? __EMPIRE_LOADING_ASSET_VERSION__ : '';
const asset = (file) => `/assets/ui/loading/${file}${version ? `?v=${version}` : ''}`;

const MIN_VISIBLE_MS = 600;
const FADE_MS = 350;

/**
 * Full-screen startup loader. The same component is prerendered into index.html
 * by Vite so it appears before the JavaScript bundle has loaded.
 * @param {{ progress?: number, hidden?: boolean, theme?: 'day' | 'night', deferred?: boolean }} props
 */
export default function EmpireLoadingScreen({ progress, hidden = false, theme = 'night', deferred = false }) {
  // Prerendered images wait for the inline theme script, so only one theme is downloaded.
  const themed = (night, day) => deferred
    ? { 'data-night': asset(night), 'data-day': asset(day) }
    : { src: asset(theme === 'day' ? day : night) };
  const determinate = typeof progress === 'number' && Number.isFinite(progress);
  const value = determinate ? Math.min(100, Math.max(0, Math.round(progress))) : undefined;

  return (
    <div className="empire-loading" data-loading-theme={theme} aria-hidden={hidden || undefined}>
      <img className="empire-loading__background" {...themed('background-night.webp', 'background-day.webp')} alt="" draggable={false} width="780" height="1387" />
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
          <img {...themed('island-night.webp', 'island-day.webp')} alt="" draggable={false} width="780" height="768" />
        </div>
        <div className="empire-loading__mascot">
          <div className="empire-loading__mascot-frame">
            <img {...(deferred ? { 'data-night': asset('mascot-lion.webp'), 'data-day': asset('mascot-lion.webp') } : { src: asset('mascot-lion.webp') })} alt="" draggable={false} width="480" height="480" />
          </div>
        </div>
        <div
          className="empire-loading__progress"
          role="progressbar"
          aria-label="กำลังเปิดแอป"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
        >
          <img className="empire-loading__track" {...themed('progress-track.png', 'progress-track-day.png')} alt="" draggable={false} width="660" height="24" />
          <span className="empire-loading__fill" style={determinate ? { width: `${value}%` } : undefined}>
            <img className="empire-loading__fill-image" {...(deferred ? { 'data-night': asset('progress-fill.png'), 'data-day': asset('progress-fill.png') } : { src: asset('progress-fill.png') })} alt="" draggable={false} width="660" height="24" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Connect the prerendered startup screen to the app's data-ready state. */
export function useEmpireLoadingScreen(ready, theme) {
  useEffect(() => {
    const boot = document.getElementById('boot');
    if (!boot) return undefined;
    // Before the store is ready, settings still contain the default theme.
    boot.dispatchEvent(new CustomEvent('empire-loading', { detail: { ready: Boolean(ready), theme: ready ? theme : undefined } }));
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
  }, [ready, theme]);
}
