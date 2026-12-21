import {
  EMPTY_PROGRESS,
  migrateLegacyProgress,
  parseProgress,
  recordAnswer,
  type Progress,
} from './progress';
import { today } from './dates';
import type { Rating } from './srs';

export const STORAGE_KEY = 'vocabify:progress';
const LEGACY_KEY = 'fv4_srs';

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function load(): Progress {
  return (
    parseProgress(readJson(STORAGE_KEY)) ??
    migrateLegacyProgress(readJson(LEGACY_KEY)) ??
    EMPTY_PROGRESS
  );
}

/** Progress lives outside React so every tab and component reads the same copy. */
export function createProgressStore() {
  let current = load();
  const listeners = new Set<() => void>();

  const set = (next: Progress) => {
    current = next;
    listeners.forEach((listener) => listener());
  };

  const save = (next: Progress) => {
    set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private browsing or a full disk: keep going in memory.
    }
  };

  // Without this, a second open tab would overwrite the first one's answers.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) set(load());
  };

  return {
    get: () => current,
    subscribe: (listener: () => void) => {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', onStorage);
      };
    },
    answer: (wordId: string, rating: Rating) =>
      save(recordAnswer(current, wordId, rating, today())),
    replace: save,
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;
