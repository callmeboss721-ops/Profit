import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from './store';
import { IS_STORE_APP, WEB_ORIGIN } from './storeApp';
import { cloudAvailable, claimDevice, createSupabaseRemote, forgetAccount, getCloudClient, hasStoredCloudSession, setSlipRemote, syncOnce, takeLinkError } from './cloudSync';

const CloudCtx = createContext({ enabled: false });
export const useCloud = () => useContext(CloudCtx);

const SAVE_DELAY_MS = 1500;
const PULL_EVERY_MS = 60_000;

function thaiError(err) {
  const code = err?.code;
  if (code === 'OTHER_ACCOUNT' || code === 'STORAGE_FULL') return err.message;
  if (code === 'invalid_credentials') return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if (code === 'email_not_confirmed') return 'กรุณากดลิงก์ยืนยันในอีเมลก่อน แล้วล็อกอินอีกครั้ง';
  if (code === 'user_already_exists' || code === 'email_exists') return 'อีเมลนี้สมัครไว้แล้ว ให้กดล็อกอินแทน';
  if (code === 'weak_password') return 'รหัสผ่านง่ายเกินไป ใช้อย่างน้อย 8 ตัว';
  if (code === 'same_password') return 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'รูปแบบอีเมลไม่ถูกต้อง';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') return 'ขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'ออฟไลน์อยู่ จะซิงก์ให้เมื่อต่ออินเทอร์เน็ต';
  return 'เชื่อมต่อคลาวด์ไม่สำเร็จ กรุณาลองใหม่';
}

export function CloudProvider({ children }) {
  const { ready, serverUser, reload } = useStore();
  // Inside Telegram the server keeps the data; cloud accounts are for data that lives in this browser.
  const enabled = cloudAvailable && ready && ['local', 'telegram_local'].includes(serverUser?.authMode);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | syncing | synced | error
  const [error, setError] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [recovery, setRecovery] = useState(false);
  const [linkError] = useState(takeLinkError);
  const [connected, setConnected] = useState(false);
  const remoteRef = useRef(null);
  const userId = user?.id || null;

  const running = useRef(null);
  const again = useRef(false);
  const deleting = useRef(false);
  const syncNow = useCallback(() => {
    if (!userId || !remoteRef.current || deleting.current) return Promise.resolve(false);
    if (running.current) {
      again.current = true;
      return running.current;
    }
    const run = async () => {
      setStatus('syncing');
      try {
        do {
          again.current = false;
          const { changed } = await syncOnce(remoteRef.current, userId);
          if (changed) await reload();
        } while (again.current);
        setError('');
        setLastSyncAt(new Date());
        setStatus('synced');
        return true;
      } catch (err) {
        setError(thaiError(err));
        setStatus('error');
        return false;
      } finally {
        running.current = null;
      }
    };
    running.current = run();
    return running.current;
  }, [userId, reload]);

  const connect = useCallback(() => {
    setConnected(true);
    return getCloudClient();
  }, []);

  useEffect(() => {
    if (enabled && hasStoredCloudSession()) setConnected(true);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !connected) return undefined;
    let stop = null;
    let gone = false;
    getCloudClient()
      .then((client) => {
        if (gone) return;
        const { data } = client.auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY') setRecovery(true);
          const next = session?.user || null;
          remoteRef.current = next ? createSupabaseRemote(client, next.id) : null;
          setSlipRemote(remoteRef.current);
          setUser((prev) => (prev?.id === next?.id ? prev : next));
        });
        stop = () => data.subscription.unsubscribe();
      })
      .catch((err) => setError(thaiError(err)));
    return () => {
      gone = true;
      stop?.();
    };
  }, [enabled, connected]);

  useEffect(() => {
    if (!userId) {
      setStatus('idle');
      return undefined;
    }
    syncNow();
    let timer = null;
    const onSaved = () => {
      clearTimeout(timer);
      timer = setTimeout(syncNow, SAVE_DELAY_MS);
    };
    const onVisible = () => {
      // Also runs when the app is being hidden, so a fresh entry is uploaded before the phone suspends it.
      syncNow();
    };
    const poll = setInterval(() => document.visibilityState === 'visible' && syncNow(), PULL_EVERY_MS);
    window.addEventListener('ce:local-saved', onSaved);
    window.addEventListener('online', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener('ce:local-saved', onSaved);
      window.removeEventListener('online', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, syncNow]);

  const value = useMemo(() => {
    const call = async (fn) => {
      const client = await connect();
      const { data, error: err } = await fn(client.auth);
      if (err) throw new Error(thaiError(err));
      return data;
    };
    const redirect = () => (IS_STORE_APP ? `${WEB_ORIGIN}/` : window.location.origin + window.location.pathname);
    return {
      enabled,
      user,
      status,
      error,
      lastSyncAt,
      recovery,
      linkError,
      syncNow,
      async signIn(email, password) {
        const data = await call((auth) => auth.signInWithPassword({ email, password }));
        try {
          claimDevice(data.user.id);
        } catch (err) {
          await call((auth) => auth.signOut({ scope: 'local' }));
          throw err;
        }
      },
      /** Resolves to true when the person still has to confirm by email. */
      async signUp(email, password) {
        const data = await call((auth) => auth.signUp({ email, password, options: { emailRedirectTo: redirect() } }));
        return !data.session;
      },
      sendReset: (email) => call((auth) => auth.resetPasswordForEmail(email, { redirectTo: redirect() })),
      async setPassword(password) {
        await call((auth) => auth.updateUser({ password }));
        setRecovery(false);
      },
      /** Uploads anything pending first; the copy on this device stays. */
      async signOut() {
        await syncNow();
        await call((auth) => auth.signOut({ scope: 'local' }));
      },
      /** Deletes the cloud account for good. Asks for the password again so a borrowed phone cannot do it. */
      async deleteAccount(password, { eraseDevice }) {
        const { user: me } = await call((auth) => auth.signInWithPassword({ email: user.email, password }));
        deleting.current = true;
        try {
          await running.current;
          await remoteRef.current.deleteAccount();
        } catch {
          deleting.current = false;
          throw new Error('ลบบัญชีไม่สำเร็จ บัญชีของคุณยังอยู่ กรุณาลองใหม่');
        }
        forgetAccount(me.id, { eraseDevice });
        window.location.reload();
      },
    };
  }, [enabled, user, status, error, lastSyncAt, recovery, linkError, syncNow, connect]);

  return <CloudCtx.Provider value={value}>{children}</CloudCtx.Provider>;
}
