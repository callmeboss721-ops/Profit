import { localEngine } from './localEngine';
import { applyRemote, pendingPush, sortAfterMerge } from './cloudMerge';

// Both values are public by design: access is limited by the row level security rules in supabase/migrations.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://gxnxdclkznunblsmttls.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_bdYIjU2KWMlPB3QEQH51ng_b7GHWq7i';
const SESSION_KEY = 'ce_cloud_session';
const OWNER_KEY = 'ce_cloud_owner';
const BUCKET = 'ce-slips';
const PAGE = 500;
// Re-read a little before the last pull so rows committed out of order are not missed.
const OVERLAP_MS = 60_000;

export const cloudAvailable = Boolean(SUPABASE_URL && SUPABASE_KEY);

let clientPromise = null;
export function getCloudClient() {
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: SESSION_KEY } }),
    );
  }
  return clientPromise;
}

/** True when signed in before, or when opened from a confirmation or password-reset email link. */
export function hasStoredCloudSession() {
  try {
    return Boolean(window.localStorage.getItem(SESSION_KEY)) || /access_token=/.test(window.location.hash);
  } catch {
    return false;
  }
}

/** A confirmation or reset link that is used up comes back with an error in the address; read it once. */
export function takeLinkError() {
  try {
    const code = new URLSearchParams(window.location.hash.slice(1)).get('error_code');
    if (!code) return '';
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    return code === 'otp_expired'
      ? 'ลิงก์ในอีเมลหมดอายุหรือถูกใช้ไปแล้ว ถ้ายืนยันอีเมลแล้วให้ล็อกอินได้เลย ถ้าจะตั้งรหัสผ่านใหม่ให้กดลืมรหัสผ่านอีกครั้ง'
      : 'เปิดลิงก์จากอีเมลไม่สำเร็จ กรุณาขอลิงก์ใหม่';
  } catch {
    return '';
  }
}

let slipRemote = null;
export function setSlipRemote(remote) {
  slipRemote = remote;
}

/** Slip images move to the cloud after syncing, so look on the device first and then there. */
export async function loadSlipUrl(id) {
  const local = localEngine.getSlipUrl(id);
  if (local || !slipRemote) return local;
  try {
    return URL.createObjectURL(await slipRemote.downloadSlip(id));
  } catch {
    return null;
  }
}

/** Backup file with cloud-only slip images included. Fails rather than leaving some out silently. */
export async function exportFullBackup() {
  const st = localEngine.peekState();
  const missing = [...new Set(st.transactions.map((t) => t.slipId).filter((id) => id && !st.slips?.[id]))];
  const data = JSON.parse(await localEngine.exportBackupBlob().text());
  if (missing.length && slipRemote) {
    data.slips = { ...data.slips };
    for (const id of missing) data.slips[id] = await blobToDataUrl(await slipRemote.downloadSlip(id));
  }
  return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

function check({ data, error }) {
  if (error) throw error;
  return data;
}

export function createSupabaseRemote(client, userId) {
  const slips = () => client.storage.from(BUCKET);
  return {
    async pull(since) {
      const out = [];
      for (let from = 0; ; from += PAGE) {
        let q = client.from('ce_records').select('kind,id,data,deleted,server_at');
        if (since) q = q.gte('server_at', since);
        const rows = check(await q.order('server_at').order('kind').order('id').range(from, from + PAGE - 1));
        out.push(...rows);
        if (rows.length < PAGE) return out;
      }
    },
    async push(rows) {
      check(
        await client
          .from('ce_records')
          .upsert(rows.map(({ kind, id, data, deleted }) => ({ user_id: userId, kind, id, data, deleted })), { onConflict: 'user_id,kind,id' }),
      );
    },
    async uploadSlip(id, dataUrl) {
      const blob = await (await fetch(dataUrl)).blob();
      check(await slips().upload(`${userId}/${id}`, blob, { contentType: blob.type || 'image/jpeg', upsert: true }));
    },
    async downloadSlip(id) {
      return check(await slips().download(`${userId}/${id}`));
    },
    /** Removes the slip images, then the account itself (its records go with it). */
    async deleteAccount() {
      for (;;) {
        const files = check(await slips().list(userId, { limit: 100 }));
        if (!files.length) break;
        const gone = check(await slips().remove(files.map((f) => `${userId}/${f.name}`)));
        if (!gone.length) throw new Error('slip images were not removed');
      }
      check(await client.rpc('delete_my_account'));
    },
  };
}

const metaKey = (userId) => `ce_cloud_sync_v1_${userId}`;
function loadMeta(userId) {
  try {
    const m = JSON.parse(window.localStorage.getItem(metaKey(userId)) || 'null');
    if (m?.known) return m;
  } catch {
    /* rebuilt by a full pull */
  }
  return { cursor: null, known: {} };
}
function saveMeta(userId, meta) {
  try {
    window.localStorage.setItem(metaKey(userId), JSON.stringify(meta));
  } catch {
    // Storage full: the next sync compares everything again, which is slower but safe.
    window.localStorage.removeItem(metaKey(userId));
  }
}

/** Ties this device's data to one account, so signing in as someone else cannot mix two people's money. */
export function claimDevice(userId) {
  const owner = window.localStorage.getItem(OWNER_KEY);
  if (owner && owner !== userId) {
    const err = new Error('เครื่องนี้มีข้อมูลของอีกบัญชีอยู่ กรุณาล็อกอินด้วยบัญชีเดิม');
    err.code = 'OTHER_ACCOUNT';
    throw err;
  }
  window.localStorage.setItem(OWNER_KEY, userId);
}

/** After the account is deleted: forget it here, and erase this device's data too when asked. */
export function forgetAccount(userId, { eraseDevice }) {
  const mine = [SESSION_KEY, OWNER_KEY, metaKey(userId)];
  for (const k of Object.keys(window.localStorage)) {
    if (mine.includes(k) || (eraseDevice && k.startsWith('ce_'))) window.localStorage.removeItem(k);
  }
}

/** One full sync: pull, merge, push, then move slip images to the cloud to free browser storage. */
export async function syncOnce(remote, userId) {
  claimDevice(userId);
  const meta = loadMeta(userId);

  if (meta.cursor && pendingPush(localEngine.peekState(), meta.known).needsFullPull) {
    meta.cursor = null;
    meta.known = {};
  }

  const since = meta.cursor ? new Date(Date.parse(meta.cursor) - OVERLAP_MS).toISOString() : null;
  const rows = await remote.pull(since);
  const changed = localEngine.mergeState((state) => {
    const n = applyRemote(state, rows, meta.known);
    if (n) sortAfterMerge(state);
    return n;
  });
  if (rows.length) meta.cursor = rows[rows.length - 1].server_at;
  saveMeta(userId, meta);

  const { rows: outgoing } = pendingPush(localEngine.peekState(), meta.known);
  for (let i = 0; i < outgoing.length; i += PAGE) {
    const chunk = outgoing.slice(i, i + PAGE);
    await remote.push(chunk);
    for (const r of chunk) meta.known[`${r.kind}/${r.id}`] = r.hash;
    saveMeta(userId, meta);
  }

  for (const [id, dataUrl] of Object.entries(localEngine.peekState().slips || {})) {
    await remote.uploadSlip(id, dataUrl);
    localEngine.dropLocalSlip(id);
  }
  return { changed, pushed: outgoing.length };
}
