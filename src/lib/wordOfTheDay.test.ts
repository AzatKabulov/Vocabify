import { expect, it } from 'vitest';
import { WORDS } from '../data';
import { addDays } from './dates';
import { wordOfTheDay } from './wordOfTheDay';

it('goes through every word before repeating one', () => {
  const days = WORDS.map((_, i) => wordOfTheDay(WORDS, addDays('2026-01-01', i)));
  expect(new Set(days).size).toBe(WORDS.length);
});
