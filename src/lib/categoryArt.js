// src/lib/categoryArt.js: category pictures.
//
// One picture per meaning: a category never borrows the picture of another one.
// Anything not listed shows its own line glyph (public/assets/ui/png/glyph/<cat.icon>.png).
import { CE_CANONICAL_ASSETS } from './asset-map';

const v28 = (name) => `/assets/ui/v28/cat/${name}.webp`;
const v22 = (name) => CE_CANONICAL_ASSETS[name];

const ART = {
  // food & drink
  utensils: [v28('rice'), '#FF8C42'],
  coffee: [v28('burger'), '#FF6B6B'],
  wine: [v28('beer'), '#F5B942'],
  beer: [v28('beer'), '#F5B942'],
  // daily life
  car: [v22('cat-transport-cyan'), '#3FE0FF'],
  fuel: [v22('cat-fuel-pump'), '#F5C542'],
  zap: [v28('utility'), '#FFD166'],
  house: [v22('cat-housing-cobalt'), '#4C8DFF'],
  'shopping-bag': [v22('cat-shopping-magenta'), '#FF69B4'],
  'shopping-basket': [v22('cat-shopping-magenta'), '#FF69B4'],
  package: [v28('household'), '#44D895'],
  'heart-pulse': [v22('cat-health-mint'), '#44D895'],
  pill: [v22('cat-health-mint'), '#44D895'],
  'party-popper': [v28('trip'), '#FFC93C'],
  film: [v22('cat-entertainment-violet'), '#A855F7'],
  dices: [v28('dice'), '#FF5C5C'],
  gift: [v28('gift'), '#FF8FB8'],
  // lending
  'hand-coins': [v28('lend'), '#F5C542'],
  'rotate-ccw': [v28('refund'), '#6FCB4F'],
  // business
  boxes: [v28('boxes'), '#C98B4B'],
  megaphone: [v28('megaphone'), '#4C8DFF'],
  users: [v28('team'), '#16B8A6'],
  server: [v28('software'), '#A78BFA'],
  store: [v28('store'), '#FF6B6B'],
  handshake: [v28('handshake'), '#4C8DFF'],
  laptop: [v28('project'), '#C98B4B'],
  briefcase: [v28('salary'), '#44D895'],
  // fees, tax & money
  receipt: [v28('slipfee'), '#4C8DFF'],
  'arrow-left-right': [v28('shopfee'), '#FF6B6B'],
  'shield-check': [v28('idcard'), '#4C8DFF'],
  'file-text': [v28('tax'), '#8E9AAF'],
  percent: [v28('percent'), '#F5C542'],
  'trending-up': [v28('fx'), '#6FCB4F'],
  'piggy-bank': [v28('piggy'), '#FF8FB8'],
  landmark: [v22('wallet-bank-cobalt'), '#4C8DFF'],
  ellipsis: [v22('cat-misc-box'), '#C98B4B'],
};

// Two default categories share an icon name but mean opposite directions.
const BY_ID = {
  'inc-borrow': [v28('borrow'), '#6FCB4F'],
};

/** `{ kind: 'art', src, tone }`, or `null` when the category shows its own line glyph. */
export function categoryArt(cat) {
  const entry = BY_ID[cat?.id] || ART[cat?.icon];
  return entry?.[0] ? { kind: 'art', src: entry[0], tone: entry[1] } : null;
}
