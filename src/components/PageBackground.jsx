import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { skinFor } from '../lib/skins';
import './PageBackground.css';

const version = typeof __PAGE_BACKGROUND_ASSET_VERSION__ === 'string' ? __PAGE_BACKGROUND_ASSET_VERSION__ : '';

export const PAGE_BACKGROUND_KEYS = new Set([
  'overview', 'wallets', 'goals', 'ai',
  'account', 'transactions', 'appointments', 'vault', 'budgets', 'categories', 'recurring',
  'reports', 'reportsTab', 'life', 'goalsFull', 'bot', 'security', 'trash',
]);

const assetUrl = (page, theme, size) =>
  `/assets/ui/page-backgrounds/${page}-bg-${theme}@${size}.webp?v=${version}`;

/** Fixed day/night artwork behind one screen. Only the requested screen and theme are loaded. */
export default function PageBackground({ page, paused = false }) {
  const { settings } = useStore();
  const theme = skinFor(settings).theme === 'daylight' ? 'day' : 'night';
  const requested = PAGE_BACKGROUND_KEYS.has(page) ? `${page}-${theme}` : null;
  const [layers, setLayers] = useState(() => (requested ? [{ id: requested, page, theme, loaded: false }] : []));

  useEffect(() => {
    if (paused) return;
    setLayers((prev) => {
      if (!requested) return prev.length ? [] : prev;
      const top = prev[prev.length - 1];
      if (top?.id === requested) return prev;
      const visible = [...prev].reverse().find((l) => l.loaded);
      const existing = prev.find((l) => l.id === requested);
      const next = existing || { id: requested, page, theme, loaded: false };
      return visible && visible.id !== requested ? [visible, next] : [next];
    });
  }, [requested, page, theme, paused]);

  const top = layers[layers.length - 1];
  useEffect(() => {
    if (!top?.loaded || layers.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      setLayers((prev) => (prev[prev.length - 1]?.id === top.id ? [prev[prev.length - 1]] : prev));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [top?.id, top?.loaded, layers.length]);

  if (!layers.length) return null;
  return (
    <div className="page-bg" aria-hidden="true" data-page-bg={page} data-bg-theme={theme}>
      {layers.map((layer) => (
        <img
          key={layer.id}
          className={`page-bg__image${layer.loaded ? ' is-loaded' : ''}`}
          src={assetUrl(layer.page, layer.theme, '2x')}
          srcSet={`${assetUrl(layer.page, layer.theme, '1x')} 1x, ${assetUrl(layer.page, layer.theme, '2x')} 2x`}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          onLoad={() => setLayers((prev) => prev.map((l) => (l.id === layer.id ? { ...l, loaded: true } : l)))}
        />
      ))}
    </div>
  );
}
