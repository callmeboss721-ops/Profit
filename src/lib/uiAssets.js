const BASE = import.meta.env.BASE_URL || './';

/**
 * Resolve precision UI SVG & 3D PNG assets (`public/assets/ui/...`).
 * Supports offline standalone HTML (`window.__CE_UI_ASSETS__`) seamlessly.
 */
export function uiAssetUrl(relPath) {
  if (!relPath) return null;
  if (typeof window !== 'undefined' && window.__CE_UI_ASSETS__?.[relPath]) {
    return window.__CE_UI_ASSETS__[relPath];
  }
  if (typeof window !== 'undefined' && window.__CE_STANDALONE__) return null;
  return `${BASE}assets/ui/${relPath}`;
}

const GLYPH_ALIASES = {
  home: 'house',
  'trash-2': 'trash',
  'refresh-cw': 'refresh',
  'check-circle-2': 'check-circle',
  'alert-triangle': 'alert',
  'octagon-alert': 'alert-danger',
  'link-2': 'link',
  'clipboard-paste': 'paste',
  'maximize-2': 'maximize',
  bitcoin: 'coins',
  'loader-2': 'loader',
  delete: 'delete-key',
};

export function pngBadgeUrl(name) {
  if (!name) return null;
  return uiAssetUrl(`png/badge/${name}.png`);
}

export function pngMenu26Url(name) {
  if (!name) return null;
  return uiAssetUrl(`png/menu26/${name}.png`);
}

export function pngGlyphUrl(name) {
  if (!name) return null;
  const clean = GLYPH_ALIASES[name] || name;
  return uiAssetUrl(`png/glyph/${clean}.png`);
}

export function pngSpaceUrl(name) {
  if (!name) return null;
  return uiAssetUrl(`png/space/${name}.png`);
}

/** Optical Icon Set v4.1 group folders, keyed by the icon id prefix. */
const OPTICAL_V41_GROUPS = {
  act: 'actions',
  badge: 'badges',
  cat: 'categories',
  nav: 'nav',
  wallet: 'wallets',
};

/** `opticalIconUrl('cat-coffee-cup')` → assets/ui/optical-v41/categories/cat-coffee-cup.webp */
export function opticalIconUrl(id, format = 'webp') {
  if (!id) return null;
  const group = OPTICAL_V41_GROUPS[String(id).split('-')[0]];
  if (!group) return null;
  return uiAssetUrl(`optical-v41/${group}/${id}.${format}`);
}

/**
 * De-matted (transparent) copy of an official brand mark, used on Dark Glass tiles.
 * `opticalLogoUrl('merchants/seven.png')` → assets/ui/brand-optical/merchants/seven.webp
 * The source logos in `public/assets/logos/**` are never modified.
 */
export function opticalLogoUrl(relPath) {
  if (!relPath) return null;
  return uiAssetUrl(`brand-optical/${String(relPath).replace(/\.png$/i, '.webp')}`);
}

export const UI_ASSETS = {
  emvChip: 'svg/emv-chip.svg',
  contactless: 'svg/contactless-nfc.svg',
  guilloche: 'svg/guilloche-pattern.svg',
  noiseFilm: 'svg/noise-film.svg',
  specularArc: 'svg/specular-arc.svg',
  titaniumBadge: 'svg/titanium-badge.svg',
};
