/**
 * Tiny event bus for Empire v4 action effects. UI-only: it never reads or writes app data.
 * Kinds: 'deposit' | 'withdraw' | 'goal' | 'warning' | 'levelup'.
 */
export const EMPIRE_FX_EVENT = 'empire-fx';
export const EMPIRE_FX_KINDS = ['deposit', 'withdraw', 'goal', 'warning', 'levelup'];

const listeners = new Set();

export function emitEmpireFx(kind, detail = {}) {
  if (!EMPIRE_FX_KINDS.includes(kind)) return;
  const payload = { kind, at: Date.now(), ...detail };
  listeners.forEach((fn) => {
    try { fn(payload); } catch { /* a listener must not break the others */ }
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EMPIRE_FX_EVENT, { detail: payload }));
  }
}

export function onEmpireFx(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
