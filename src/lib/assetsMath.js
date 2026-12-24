import { round2 } from './format';
import { rateToTHB } from './money';

export const ASSET_KINDS = [
  { id: 'stock', label: 'หุ้น', color: '#7aa2ff' },
  { id: 'crypto', label: 'คริปโต', color: '#e9ca7d' },
  { id: 'fund', label: 'กองทุน / ETF', color: '#5fd8ff' },
  { id: 'gold', label: 'ทองคำ', color: '#f0b45c' },
  { id: 'other', label: 'อื่น ๆ', color: '#9fb3cf' },
];

export function assetKind(id) {
  return ASSET_KINDS.find((k) => k.id === id) || ASSET_KINDS[ASSET_KINDS.length - 1];
}

export function normalizePortfolio(list) {
  return Array.isArray(list) ? list.filter((a) => a && (a.symbol || a.name)) : [];
}

function priced(a, priceKey, fxMap) {
  const qty = Number(a.quantity) || 0;
  const price = Number(a[priceKey]) || 0;
  return qty * price * rateToTHB(a.currency || 'THB', fxMap);
}

export function assetValueTHB(asset, fxMap = {}) {
  return round2(priced(asset, 'currentPrice', fxMap));
}

export function assetCostTHB(asset, fxMap = {}) {
  return round2(priced(asset, 'avgPrice', fxMap));
}

export function portfolioSummary(list = [], fxMap = {}) {
  let value = 0;
  let cost = 0;
  for (const a of list) {
    value += assetValueTHB(a, fxMap);
    cost += assetCostTHB(a, fxMap);
  }
  const pnl = round2(value - cost);
  const pnlPct = cost > 0 ? round2((pnl / cost) * 100) : 0;
  return { value: round2(value), cost: round2(cost), pnl, pnlPct };
}

export function portfolioAllocation(list = [], fxMap = {}) {
  const totals = new Map();
  for (const a of list) {
    const v = assetValueTHB(a, fxMap);
    if (v <= 0) continue;
    const kind = assetKind(a.kind).id;
    totals.set(kind, (totals.get(kind) || 0) + v);
  }
  return ASSET_KINDS.map((k) => ({ ...k, value: round2(totals.get(k.id) || 0) })).filter((k) => k.value > 0);
}
