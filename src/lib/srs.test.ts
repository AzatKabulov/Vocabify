import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { MASTERED_INTERVAL, review, statusOf, type Card, type Rating } from './srs';

const DAY = '2026-03-10';

/** Reviews a word on each day it falls due. */
function answer(ratings: Rating[]): Card {
  let card: Card | undefined;
  for (const rating of ratings) card = review(card, rating, card?.due ?? DAY);
  return card!;
}

describe('review', () => {
  it('schedules a new word by how well it was known', () => {
    expect(review(undefined, 'hard', DAY).due).toBe(addDays(DAY, 1));
    expect(review(undefined, 'medium', DAY).due).toBe(addDays(DAY, 3));
    expect(review(undefined, 'easy', DAY).due).toBe(addDays(DAY, 7));
  });

  it('spaces reviews further apart each time a word is remembered', () => {
    const intervals = [1, 2, 3, 4].map((n) => answer(Array<Rating>(n).fill('medium')).interval);
    expect(intervals).toEqual([3, 8, 20, 50]);
  });

  it('starts over when a word is forgotten, and grows more slowly afterwards', () => {
    const lapsed = answer(['medium', 'medium', 'medium', 'hard']);
    expect(lapsed).toMatchObject({ interval: 1, reps: 0 });
    expect(answer(['hard', 'medium', 'medium']).interval).toBeLessThan(
      answer(['medium', 'medium']).interval,
    );
  });

  it('does not reward cramming', () => {
    const card = review(undefined, 'medium', DAY);
    expect(review(card, 'easy', DAY)).toBe(card);
    expect(review(card, 'medium', addDays(DAY, 2))).toBe(card);
    expect(review(card, 'medium', addDays(DAY, 3))).not.toBe(card);
  });

  it('resets a word forgotten before it was due, but only once', () => {
    const known = answer(['medium', 'medium']);
    const lapsed = review(known, 'hard', DAY);
    expect(lapsed.reps).toBe(0);
    expect(review(lapsed, 'hard', DAY)).toBe(lapsed);
  });

  it('keeps ease and interval within bounds', () => {
    expect(answer(Array<Rating>(30).fill('hard')).ease).toBe(1.3);
    const easy = answer(Array<Rating>(30).fill('easy'));
    expect(easy.ease).toBe(3);
    expect(easy.interval).toBe(365);
  });
});

describe('statusOf', () => {
  it('follows a word from new to mastered', () => {
    expect(statusOf(undefined)).toBe('new');
    expect(statusOf(answer(['hard']))).toBe('learning');
    expect(statusOf(answer(['medium']))).toBe('reviewing');
    expect(statusOf(answer(['medium', 'medium', 'medium', 'medium']))).toBe('mastered');
  });

  it('never calls a word mastered after a single answer', () => {
    expect(answer(['easy']).interval).toBeLessThan(MASTERED_INTERVAL);
  });
});
