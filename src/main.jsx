import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/500.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import '@fontsource/ibm-plex-sans-thai/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/800.css';
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import './index.css';
import './styles/app.css';
import './styles/ce-loaders.css';
import './styles/ce-frameless-3d-glow.css';
import './styles/ce-empire-v10-motion-vfx.css';
import './styles/ce-empire-asset-fx-v18.css';
import './styles/ce-quick-sheet.css';
import './styles/clean.css';
import './styles/ce-luxury-fx.css';
import './styles/ce-ref-2026.css';
import './styles/ce-a11y-pass.css';
import './styles/ce-v20-glass-optics.css';
import './styles/ce-v17-flagship.css';
import './styles/ce-v18-atelier.css';
import './styles/ce-v21-atelier-refine.css';
import './styles/ce-v21-component-fill.css';
import './styles/ce-v22-silk.css';
import './styles/ce-v22-fx.css';
import './styles/ce-v23-secondary.css'
import './styles/ce-v24-kit.css';
import './styles/ce-v25-backdrop.css';
import './styles/ce-v26-motion.css';
import './styles/ce-v29-vault.css';
import './styles/ce-v30-pages.css';
import './styles/ce-v27-slips.css';
import './styles/ce-v32-wall.css';
import './styles/ce-v33-fx.css';
import './styles/ce-v35-empire.css';
import './styles/ce-v36-forms.css';
import './styles/ce-v40-city.css';
import './styles/ce-v46-scenery.css';
import './styles/ce-v50-skins.css';
import './styles/ce-v55-sync.css';
import './styles/ce-v57-voice.css';
import './styles/ce-v58-charts.css';
import { watchKeyboard } from './lib/keyboard';
import App from './App';
import { triggerHapticRipple } from './lib/ce-empire-v10-vfx-engine';
import { StoreProvider } from './lib/store';
import { CloudProvider } from './lib/cloudAccount';
import { UiProvider } from './components/ui';
import { initTelegram } from './lib/telegram';
import { IS_STORE_APP, initStoreApp } from './lib/storeApp';

initTelegram();
if (IS_STORE_APP) initStoreApp();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__ceInstallPrompt = e;
    window.dispatchEvent(new Event('ce-pwa-installable'));
  });
  if (
    'serviceWorker' in navigator &&
    !window.__CE_STANDALONE__ &&
    !IS_STORE_APP &&
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

// Phones: keep the app upright. Android Chrome and installed PWAs honour the lock;
// iOS Safari ignores it, so the layout also stays fluid in landscape.
if (typeof window !== 'undefined' && window.matchMedia('(max-width: 900px) and (pointer: coarse)').matches) {
  const lockPortrait = () => {
    const o = window.screen && window.screen.orientation;
    if (o && typeof o.lock === 'function') o.lock('portrait').catch(() => {});
  };
  lockPortrait();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lockPortrait(); });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <CloudProvider>
        <UiProvider>
          <LazyMotion features={domAnimation}>
            <MotionConfig reducedMotion="user">
              <App />
            </MotionConfig>
          </LazyMotion>
        </UiProvider>
      </CloudProvider>
    </StoreProvider>
  </React.StrictMode>,
);

document.addEventListener('pointerdown', (e) => {
  if (e.target && e.target.closest && e.target.closest('button, .btn-gold')) triggerHapticRipple(e.clientX, e.clientY);
}, { passive: true });

watchKeyboard();
