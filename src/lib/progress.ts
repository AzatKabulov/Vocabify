import { addDays, isDayKey, toDayKey, type DayKey } from './dates';
import { isDue, review, statusOf, type Card, type Rating, type Status } from './srs';

export interface Progress {
  version: 1;
  /** Word id to schedule. Words that were never studied have no entry. */
  cards: Record<string, Card>;
  /** Number of answers given per day. */
  activity: Record<DayKey, number>;
}

export const EMPTY_PROGRESS: Progress = { version: 1, cards: {}, activity: {} };

export function recordAnswer(
  progress: Progress,
  wordId: string,
  rating: Rating,
  on: DayKey,
): Progress {
  return {
    ...progress,
    cards: { ...progress.cards, [wordId]: review(progress.cards[wordId], rating, on) },
    activity: { ...progress.activity, [on]: (progress.activity[on] ?? 0) + 1 },
  };
}

export function countByStatus(
  words: readonly { id: string }[],
  progress: Progress,
): Record<Status, number> {
  const counts: Record<Status, number> = { new: 0, learning: 0, reviewing: 0, mastered: 0 };
  for (const word of words) counts[statusOf(progress.cards[word.id])]++;
  return counts;
}

/** Words ready for review, longest overdue first. */
export function dueWords<T extends { id: string }>(
  words: readonly T[],
  progress: Progress,
  on: DayKey,
): T[] {
  const dueDate = (word: T) => progress.cards[word.id]?.due ?? '';
  return words
    .filter((word) => {
      const card = progress.cards[word.id];
      return card !== undefined && isDue(card, on);
    })
    .sort((a, b) => dueDate(a).localeCompare(dueDate(b)));
}

/** The day the next word comes back, if anything is scheduled after today. */
export function nextDue(
  words: readonly { id: string }[],
  progress: Progress,
  on: DayKey,
): DayKey | undefined {
  return words
    .map((word) => progress.cards[word.id]?.due)
    .filter((due) => due !== undefined && due > on)
    .sort()[0];
}

/** Days in a row with at least one answer. Today only counts once you've studied. */
export function currentStreak(activity: Progress['activity'], on: DayKey): number {
  let day = activity[on] ? on : addDays(on, -1);
  let streak = 0;
  while (activity[day]) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** Reviews falling due on each of the next `days` days. Overdue words count towards today. */
export function forecast(
  words: readonly { id: string }[],
  progress: Progress,
  on: DayKey,
  days: number,
): { day: DayKey; count: number }[] {
  const result = Array.from({ length: days }, (_, i) => ({ day: addDays(on, i), count: 0 }));
  for (const word of words) {
    const card = progress.cards[word.id];
    if (!card) continue;
    const slot = isDue(card, on) ? result[0] : result.find((entry) => entry.day === card.due);
    if (slot) slot.count++;
  }
  return result;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0;

function parseCard(value: unknown): Card | null {
  if (!isRecord(value)) return null;
  const { interval, ease, reps, due } = value;
  if (!isCount(interval) || !isCount(reps) || !isDayKey(due)) return null;
  if (typeof ease !== 'number' || !(ease >= 1.3 && ease <= 3)) return null;
  return { interval, ease, reps, due };
}

/**
 * Validates progress from storage or an imported file. Returns null if it isn't
 * progress at all; single damaged entries are dropped so the rest survives.
 */
export function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.cards)) return null;

  const cards: Progress['cards'] = {};
  for (const [id, entry] of Object.entries(value.cards)) {
    const card = parseCard(entry);
    if (card) cards[id] = card;
  }

  const activity: Progress['activity'] = {};
  if (isRecord(value.activity)) {
    for (const [day, count] of Object.entries(value.activity)) {
      if (isDayKey(day) && isCount(count)) activity[day] = count;
    }
  }

  return { version: 1, cards, activity };
}

/** Reads the format used by the first version of the app (`fv4_srs`), so nobody loses their words. */
export function migrateLegacyProgress(value: unknown): Progress | null {
  if (!isRecord(value)) return null;

  const cards: Progress['cards'] = {};
  for (const [id, entry] of Object.entries(value)) {
    if (!isRecord(entry) || typeof entry.dueDate !== 'string') continue;
    const due = new Date(entry.dueDate);
    if (Number.isNaN(due.getTime())) continue;
    const card = parseCard({
      interval: entry.interval,
      ease: entry.easeFactor,
      reps: entry.reps,
      due: toDayKey(due),
    });
    if (card) cards[id] = card;
  }

  return { version: 1, cards, activity: {} };
}
