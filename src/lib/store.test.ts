import { describe, expect, it, vi } from 'vitest';
import { createProgressStore, STORAGE_KEY } from './store';

describe('progress store', () => {
  it('saves answers and reads them back', () => {
    createProgressStore().answer('a', 'medium');
    expect(createProgressStore().get().cards.a?.interval).toBe(3);
  });

  it('starts empty when saved data is unreadable', () => {
    localStorage.setItem(STORAGE_KEY, '{oops');
    expect(createProgressStore().get().cards).toEqual({});
  });

  it('picks up progress from the first version of the app', () => {
    localStorage.setItem(
      'fv4_srs',
      JSON.stringify({
        'S1E1::Mess': { interval: 3, easeFactor: 2.55, reps: 1, dueDate: '2026-03-10T12:00:00Z' },
      }),
    );
    expect(createProgressStore().get().cards['S1E1::Mess']?.interval).toBe(3);
  });

  it('follows changes made in another tab', () => {
    const store = createProgressStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    createProgressStore().answer('b', 'easy');
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));

    expect(listener).toHaveBeenCalledOnce();
    expect(store.get().cards.b).toBeDefined();
    unsubscribe();
  });

  it('keeps working when storage is full', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const store = createProgressStore();
    store.answer('a', 'medium');
    expect(store.get().cards.a).toBeDefined();
    setItem.mockRestore();
  });
});
