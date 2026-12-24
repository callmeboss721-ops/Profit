import { useSyncExternalStore } from 'react';

const listeners = new Set();

const emit = () => {
  for (const fn of listeners) fn();
};

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', emit);
}

/** Pathname without query, hash or trailing slash. */
export function getPathname() {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export function navigate(to, { replace = false } = {}) {
  if (typeof window === 'undefined') return;
  const next = to || '/';
  if (next === getPathname()) return;
  window.history[replace ? 'replaceState' : 'pushState']({}, '', next);
  emit();
}

export function usePathname() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getPathname,
    () => '/',
  );
}
