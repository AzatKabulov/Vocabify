import { useSyncExternalStore } from 'react';

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

/** Hash routing keeps the back button and deep links working on any static host. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}
