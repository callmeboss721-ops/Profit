/**
 * Pure two-way merge between the on-device state and cloud rows (`{ kind, id, data, deleted }`).
 * `known` maps "kind/id" to a hash of the version both sides last agreed on, so a record
 * whose hash differs was changed on this device since the last sync.
 */
const LISTS = ['wallets', 'categories', 'transactions', 'budgets', 'recurring', 'notifications', 'history', 'lifeTasks', 'lifeHabits', 'lifeGoals', 'counterpartyRules'];
// Never leaves the device.
export const PRIVATE_SETTING = /key|token|secret|password/i;

const idOf = (kind, row) => (kind === 'counterpartyRules' ? row.key : row.id);
export const stampOf = (row) => row?.updatedAt || row?.changedAt || row?.createdAt || '';
// Built-in wallets and categories get a fresh timestamp on every new device; they must not beat real edits.
export const isUntouched = (row) => Boolean(row?.createdAt) && row.createdAt === row.updatedAt;

function canonical(v) {
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

export function hashRecord(data) {
  const s = canonical(data);
  let a = 2166136261;
  let b = 5381;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 16777619);
    b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

function collect(state) {
  const map = new Map();
  for (const kind of LISTS) {
    for (const row of state[kind] || []) {
      const id = idOf(kind, row);
      if (id) map.set(`${kind}/${id}`, { kind, id: String(id), data: row });
    }
  }
  for (const [id, value] of Object.entries(state.settings || {})) {
    if (!PRIVATE_SETTING.test(id) && value !== undefined) map.set(`settings/${id}`, { kind: 'settings', id, data: { value } });
  }
  return map;
}

function put(state, { kind, id, data, deleted }) {
  if (kind === 'settings') {
    if (PRIVATE_SETTING.test(id)) return;
    state.settings = { ...state.settings };
    if (deleted) delete state.settings[id];
    else state.settings[id] = data.value;
    if (id === 'fxRates' && data?.value?.USDT > 0) state.usdtRate = Number(data.value.USDT);
    return;
  }
  if (!LISTS.includes(kind)) return;
  const list = [...(state[kind] || [])];
  const i = list.findIndex((x) => String(idOf(kind, x)) === id);
  if (deleted) {
    if (i >= 0) list.splice(i, 1);
  } else if (i >= 0) list[i] = data;
  else list.push(data);
  state[kind] = list;
}

/** Applies cloud rows to `state` (mutated) and `known` (mutated). Returns how many records changed. */
export function applyRemote(state, rows, known) {
  const local = collect(state);
  let changed = 0;
  for (const row of rows) {
    const key = `${row.kind}/${row.id}`;
    const mine = local.get(key);
    const remoteHash = row.deleted ? 'x' : hashRecord(row.data);
    const mineHash = mine ? hashRecord(mine.data) : null;
    const firstMeeting = known[key] === undefined;
    const locallyChanged = mine ? mineHash !== known[key] : known[key] !== undefined && known[key] !== 'x';

    if (mineHash === remoteHash) {
      known[key] = remoteHash;
      continue;
    }
    if (known[key] === remoteHash) continue; // Cloud did not change; a local edit, if any, gets pushed.
    if (mine && locallyChanged && !row.deleted) {
      const keepMine =
        row.kind === 'settings' ? !firstMeeting : !(firstMeeting && isUntouched(mine.data)) && stampOf(mine.data) > stampOf(row.data);
      if (keepMine) {
        known[key] = remoteHash;
        continue;
      }
    }
    put(state, row);
    known[key] = remoteHash;
    changed += 1;
  }
  return changed;
}

/**
 * Rows this device still has to upload. Only counterparty rules and settings are truly removed
 * locally (the rest use a deletedAt mark), so only those create deletions in the cloud. Any other
 * record missing here means local data was lost: `needsFullPull` asks for it back instead.
 */
export function pendingPush(state, known) {
  const local = collect(state);
  const rows = [];
  let needsFullPull = false;
  for (const [key, rec] of local) {
    const hash = hashRecord(rec.data);
    if (known[key] !== hash) rows.push({ ...rec, deleted: false, hash });
  }
  for (const key of Object.keys(known)) {
    if (known[key] === 'x' || local.has(key)) continue;
    const slash = key.indexOf('/');
    const kind = key.slice(0, slash);
    if (kind === 'counterpartyRules' || kind === 'settings') rows.push({ kind, id: key.slice(slash + 1), data: null, deleted: true, hash: 'x' });
    else needsFullPull = true;
  }
  return { rows, needsFullPull };
}

export function sortAfterMerge(state) {
  const desc = (f) => (a, b) => String(b[f] || '').localeCompare(String(a[f] || ''));
  state.transactions = [...state.transactions].sort(desc('date'));
  state.history = [...state.history].sort(desc('changedAt'));
  state.notifications = [...state.notifications].sort(desc('createdAt'));
}
