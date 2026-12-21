import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import {
  countByStatus,
  currentStreak,
  dueWords,
  EMPTY_PROGRESS,
  forecast,
  migrateLegacyProgress,
  nextDue,
  parseProgress,
  recordAnswer,
  type Progress,
} from './progress';
import type { Card } from './srs';

const DAY = '2026-03-10';
const card = (due: string, extra: Partial<Card> = {}): Card => ({
  interval: 3,
  ease: 2.5,
  reps: 1,
  due,
  ...extra,
});
const words = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
const withCards = (cards: Progress['cards']): Progress => ({ ...EMPTY_PROGRESS, cards });

describe('recordAnswer', () => {
  it('schedules the word and counts the answer without touching the original', () => {
    const next = recordAnswer(EMPTY_PROGRESS, 'a', 'medium', DAY);
    expect(next.cards.a?.due).toBe(addDays(DAY, 3));
    expect(next.activity).toEqual({ [DAY]: 1 });
    expect(EMPTY_PROGRESS.cards).toEqual({});
  });

  it('counts early practice as activity', () => {
    const once = recordAnswer(EMPTY_PROGRESS, 'a', 'medium', DAY);
    expect(recordAnswer(once, 'a', 'medium', DAY).activity[DAY]).toBe(2);
  });
});

describe('dueWords', () => {
  it('returns due words, longest overdue first, and skips new ones', () => {
    const progress = withCards({
      a: card(DAY),
      b: card(addDays(DAY, 1)),
      c: card(addDays(DAY, -4)),
    });
    expect(dueWords(words, progress, DAY).map((word) => word.id)).toEqual(['c', 'a']);
  });
});

describe('nextDue', () => {
  it('finds the first day after today with something scheduled', () => {
    const progress = withCards({
      a: card(DAY),
      b: card(addDays(DAY, 6)),
      c: card(addDays(DAY, 2)),
    });
    expect(nextDue(words, progress, DAY)).toBe(addDays(DAY, 2));
    expect(nextDue(words, EMPTY_PROGRESS, DAY)).toBeUndefined();
  });
});

describe('countByStatus', () => {
  it('counts every word once', () => {
    const progress = withCards({
      a: card(DAY, { reps: 0 }),
      b: card(DAY),
      c: card(DAY, { interval: 30 }),
    });
    expect(countByStatus(words, progress)).toEqual({
      new: 1,
      learning: 1,
      reviewing: 1,
      mastered: 1,
    });
  });
});

describe('currentStreak', () => {
  const studied = (...offsets: number[]) =>
    Object.fromEntries(offsets.map((offset) => [addDays(DAY, offset), 5]));

  it('counts consecutive days up to today', () => {
    expect(currentStreak(studied(0, -1, -2, -4), DAY)).toBe(3);
  });

  it('survives until the end of a day without studying', () => {
    expect(currentStreak(studied(-1, -2), DAY)).toBe(2);
    expect(currentStreak(studied(-2, -3), DAY)).toBe(0);
  });
});

describe('forecast', () => {
  it('buckets reviews by day and rolls overdue words into today', () => {
    const progress = withCards({
      a: card(addDays(DAY, -9)),
      b: card(DAY),
      c: card(addDays(DAY, 2)),
      d: card(addDays(DAY, 40)),
    });
    expect(forecast(words, progress, DAY, 3).map((entry) => entry.count)).toEqual([2, 0, 1]);
  });
});

describe('parseProgress', () => {
  it('round-trips through JSON', () => {
    const progress = recordAnswer(EMPTY_PROGRESS, 'a', 'easy', DAY);
    expect(parseProgress(JSON.parse(JSON.stringify(progress)))).toEqual(progress);
  });

  it('rejects things that are not progress', () => {
    for (const value of [null, [], 'hello', {}, { version: 2, cards: {} }]) {
      expect(parseProgress(value)).toBeNull();
    }
  });

  it('drops damaged entries and keeps the rest', () => {
    const parsed = parseProgress({
      version: 1,
      cards: {
        good: card(DAY),
        noDate: card('soon'),
        badEase: card(DAY, { ease: NaN }),
        nil: null,
      },
      activity: { [DAY]: 4, yesterday: 3, '2026-03-09': -1 },
    });
    expect(Object.keys(parsed!.cards)).toEqual(['good']);
    expect(parsed!.activity).toEqual({ [DAY]: 4 });
  });
});

describe('migrateLegacyProgress', () => {
  it('carries over schedules from the first version', () => {
    const due = new Date(2026, 3, 2, 18, 30);
    const migrated = migrateLegacyProgress({
      'S1E1::Buzzer': {
        status: 'mastered',
        interval: 30,
        easeFactor: 2.65,
        dueDate: due.toISOString(),
        reps: 1,
      },
      'S1E1::Mess': { status: 'new', interval: 0, easeFactor: 2.5, dueDate: null, reps: 0 },
    });
    expect(migrated?.cards).toEqual({
      'S1E1::Buzzer': { interval: 30, ease: 2.65, reps: 1, due: '2026-04-02' },
    });
  });
});
