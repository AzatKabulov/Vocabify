import { addDays, type DayKey } from './dates';

/**
 * Spaced repetition, loosely after SM-2.
 *
 * Each word has an interval (days until it comes back) and an ease (how fast that
 * interval grows). Remembering a word multiplies the interval; forgetting it starts
 * the word over and makes it grow more slowly from then on.
 */
export type Rating = 'hard' | 'medium' | 'easy';

export interface Card {
  interval: number;
  ease: number;
  /** Times remembered in a row. Zero means the word was forgotten last time. */
  reps: number;
  due: DayKey;
}

export type Status = 'new' | 'learning' | 'reviewing' | 'mastered';

const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 3;
const EASY_BONUS = 1.3;
const MAX_INTERVAL = 365;
const FIRST_INTERVAL = { medium: 3, easy: 7 };

/** Words you still know after three weeks count as mastered. */
export const MASTERED_INTERVAL = 21;

const clampEase = (ease: number) => Math.min(MAX_EASE, Math.max(MIN_EASE, ease));

export function review(card: Card | undefined, rating: Rating, on: DayKey): Card {
  if (card && !isDue(card, on)) {
    // Practising ahead of schedule says little about long-term memory, so getting a
    // word right early must not push it further away. Forgetting it early still counts,
    // unless it's already back at the start.
    if (rating !== 'hard' || card.reps === 0) return card;
  }

  const { interval, ease, reps } = card ?? { interval: 0, ease: START_EASE, reps: 0 };

  if (rating === 'hard') {
    return { interval: 1, ease: clampEase(ease - 0.2), reps: 0, due: addDays(on, 1) };
  }

  const growth = rating === 'easy' ? ease * EASY_BONUS : ease;
  const next = reps === 0 ? FIRST_INTERVAL[rating] : Math.round(interval * growth);
  const capped = Math.min(MAX_INTERVAL, next);

  return {
    interval: capped,
    ease: rating === 'easy' ? clampEase(ease + 0.15) : ease,
    reps: reps + 1,
    due: addDays(on, capped),
  };
}

export function isDue(card: Card, on: DayKey): boolean {
  return card.due <= on;
}

export function statusOf(card: Card | undefined): Status {
  if (!card) return 'new';
  if (card.reps === 0) return 'learning';
  return card.interval >= MASTERED_INTERVAL ? 'mastered' : 'reviewing';
}
