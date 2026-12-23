// src/lib/categoryArt.js — category visuals for the luxury icon system (v19.1).
//
// Two asset families are bound here, each category to ONE meaning-first mark so
// neighbouring categories never repeat the same gold briefcase / violet ticket:
//   art     → public/assets/ui/categories/*.png      (3D glass render)
//   optical → public/assets/ui/optical-v41/categories/*.webp (Optical v4.1 glyph)
// Anything not listed falls through to the category's own line glyph
// (`cat.icon` → public/assets/ui/png/glyph), which is unique per meaning.
import { CE_CANONICAL_ASSETS } from './asset-map';

const OPTICAL_BASE = '/assets/ui/optical-v41/categories';

const ART = {
  // food & drink
  wine: ['cat-entertainment-violet', '#A855F7'],
  beer: ['cat-entertainment-violet', '#FFB86B'],
  // daily life
  bus: ['cat-transport-cyan', '#3FE0FF'],
  plane: ['cat-transport-cyan', '#3FE0FF'],
  wifi: ['cat-bills-utility', '#3FE0FF'],
  smartphone: ['cat-bills-utility', '#3FE0FF'],
  house: ['cat-housing-cobalt', '#4C8DFF'],
  landmark: ['cat-housing-cobalt', '#4C8DFF'],
  'shopping-basket': ['cat-shopping-magenta', '#FF69B4'],
  shirt: ['cat-shopping-magenta', '#FF69B4'],
  gift: ['cat-shopping-magenta', '#FF5C8A'],
  package: ['cat-misc-box', '#C98B4B'],
  // health
  pill: ['cat-health-mint', '#44D895'],
  // fun
  film: ['cat-entertainment-violet', '#A855F7'],
  'gamepad-2': ['cat-entertainment-violet', '#A855F7'],
  music: ['cat-entertainment-violet', '#A855F7'],
  // business & money
  store: ['cat-business-gold', '#D4AF37'],
  // bills, fees & admin
  receipt: ['cat-bills-utility', '#F0D77B'],
  'rotate-ccw': ['cat-subscription-repeat', '#9AB0CC'],
};

/**
 * Meaning-first line glyphs for icons that have no 3D art and no PNG glyph of the
 * same name (avoids a 404 + fallback flicker inside the picker).
 */
const GLYPH = {
  dices: ['sparkles', '#E879F9'],
  boxes: ['package', '#19B5FF'],
  'hand-coins': ['coins', '#F5C542'],
};

/** Category icons rendered with the Optical v4.1 set (public/assets/ui/optical-v41/categories). */
const OPTICAL = {
  utensils: ['cat-food-meal', '#FF8C42'],
  coffee: ['cat-coffee-cup', '#FFB86B'],
  car: ['cat-transport-cyan', '#3FE0FF'],
  fuel: ['cat-fuel-pump', '#F5C542'],
  zap: ['cat-bills-utility', '#F0D77B'],
  'shopping-bag': ['cat-shopping-magenta', '#FF69B4'],
  'heart-pulse': ['cat-health-mint', '#44D895'],
  'piggy-bank': ['cat-salary-emerald', '#44D895'],
};

/**
 * Resolve a category's visual: `{ kind, src, tone }`, or `null` when the
 * category should fall back to its own line glyph.
 */
export function categoryArt(cat) {
  const icon = cat?.icon;

  const optical = OPTICAL[icon];
  if (optical) {
    return { kind: 'optical', src: `${OPTICAL_BASE}/${optical[0]}.webp`, tone: optical[1] };
  }

  const glyph = GLYPH[icon];
  if (glyph) return { kind: 'glyph', glyph: glyph[0], tone: glyph[1] };

  const entry = ART[icon];
  if (!entry) return null;
  const src = CE_CANONICAL_ASSETS[entry[0]];
  return src ? { kind: 'art', src, tone: entry[1] } : null;
}
