import { useSyncExternalStore } from 'react';
import { createProgressStore } from '../lib/store';

export const progressStore = createProgressStore();

export function useProgress() {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get);
}
