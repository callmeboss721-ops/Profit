// src/lib/categoryArt.js — category visuals for the luxury icon system (v19.1).
//
// Each category is bound to one 3D glass render from the canonical registry
// (src/lib/asset-map.ts).
// Anything not listed falls through to the category's own line glyph
// (`cat.icon` → public/assets/ui/png/glyph), which is unique per meaning.
import { CE_CANONICAL_ASSETS } from './asset-map';

const ART = {
  // food & drink
  utensils: ['cat-food-meal', '#FF8C42'],
  coffee: ['cat-coffee-cup', '#FFB86B'],
  wine: ['cat-entertainment-violet', '#A855F7'],
  beer: ['cat-entertainment-violet', '#FFB86B'],
  // daily life
  car: ['cat-transport-cyan', '#3FE0FF'],
  fuel: ['cat-fuel-pump', '#F5C542'],
  zap: ['cat-bills-utility', '#F0D77B'],
  'shopping-bag': ['cat-shopping-magenta', '#FF69B4'],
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
  'heart-pulse': ['cat-health-mint', '#44D895'],
  pill: ['cat-health-mint', '#44D895'],
  // fun
  'party-popper': ['cat-entertainment-violet', '#A855F7'],
  film: ['cat-entertainment-violet', '#A855F7'],
  'gamepad-2': ['cat-entertainment-violet', '#A855F7'],
  music: ['cat-entertainment-violet', '#A855F7'],
  // business & money
  percent: ['cat-salary-emerald', '#44D895'],
  'piggy-bank': ['cat-salary-emerald', '#44D895'],
  store: ['cat-business-gold', '#D4AF37'],
  // bills, fees & admin
  receipt: ['cat-bills-utility', '#F0D77B'],
  'rotate-ccw': ['cat-subscription-repeat', '#9AB0CC'],
};

/**
 * Accent glow for categories that show their own line glyph
 * (public/assets/ui/png/glyph/<cat.icon>.png) without a 3D render.
 */
const TONE = {
  dices: '#E879F9',
  boxes: '#19B5FF',
  'hand-coins': '#F5C542',
};

/**
 * Resolve a category's visual: `{ kind, src, tone }` for 3D art,
 * `{ tone }` when the category shows its own line glyph, or `null` when it
 * needs no accent tone at all.
 */
export function categoryArt(cat) {
  const icon = cat?.icon;

  const tone = TONE[icon];
  if (tone) return { tone };

  const entry = ART[icon];
  if (!entry) return null;
  const src = CE_CANONICAL_ASSETS[entry[0]];
  return src ? { kind: 'art', src, tone: entry[1] } : null;
}
