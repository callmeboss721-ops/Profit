/*
 * Actions the person just did, on their way to the island on screen. The store tells,
 * the picture plays them once it can really be seen (forms and sheets closed).
 */
const LIFE = 60_000;
let waiting = [];

/** ev: { kind, amount?, currency?, walletId?, toWalletId?, categoryId?, count?, slip?, undo? } */
export function tellIsle(ev) {
  waiting = [...waiting, { ...ev, at: Date.now(), id: `${Date.now()}-${Math.random()}` }].slice(-3);
}

// The goals picture shows savings only: ordinary money must not look like it was saved.
const fits = (scene) => (e) => Date.now() - e.at < LIFE && (scene !== 'goal' || ['goal', 'target'].includes(e.kind));

export const hasIsleEvent = (scene) => waiting.some(fits(scene));

export function nextIsleEvent(scene) {
  const ev = waiting.find(fits(scene)) || null;
  waiting = waiting.filter((e) => e !== ev);
  return ev;
}

/** For a transaction that was added, or removed when `undo`. */
export const txEvent = (tx, rest) => ({
  kind: ['income', 'transfer'].includes(tx.type) ? tx.type : 'expense',
  amount: Number(tx.amount) || 0,
  currency: tx.currency || 'THB',
  walletId: tx.walletId,
  toWalletId: tx.toWalletId,
  categoryId: tx.categoryId || '__none__',
  ...rest,
});

/**
 * Where the light travels in each picture, as spot ids. null is the sky: money that comes
 * from or goes to somewhere the picture does not show.
 */
export function isleRoute(scene, ev, has) {
  const known = (id) => (id && has(id) ? id : 'core');
  let way;
  if (ev.kind === 'goal') way = scene === 'ai' ? ['goals', 'core'] : [null, 'core'];
  else if (ev.kind === 'target') way = [null, scene === 'goal' ? 'target' : known('goals')];
  else if (scene === 'ai') way = ['wallets', 'core'];
  else if (ev.kind === 'slips') way = [null, 'core'];
  else if (ev.kind === 'budget') way = ['core', known(ev.categoryId)];
  else if (scene === 'vault') {
    if (ev.kind === 'income') way = [null, known(ev.walletId)];
    else if (ev.kind === 'expense') way = [known(ev.walletId), null];
    else way = [known(ev.walletId), known(ev.toWalletId)];
  } else if (ev.kind === 'expense') way = ['core', has(ev.categoryId) ? ev.categoryId : null];
  else way = [null, 'core'];
  return ev.undo ? [way[1], way[0]] : way;
}
