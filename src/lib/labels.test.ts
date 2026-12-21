import { describe, expect, it } from 'vitest';
import { describeDay, plural } from './labels';

describe('describeDay', () => {
  it.each([
    ['2026-03-08', 'today'],
    ['2026-03-10', 'today'],
    ['2026-03-11', 'tomorrow'],
    ['2026-03-13', 'on Friday'],
    ['2026-03-17', 'in 7 days'],
    ['2026-04-09', 'in 30 days'],
  ])('%s is %s', (day, text) => {
    expect(describeDay(day, '2026-03-10')).toBe(text);
  });
});

describe('plural', () => {
  it('matches the count', () => {
    expect(plural(1, 'word')).toBe('1 word');
    expect(plural(0, 'word')).toBe('0 words');
  });
});
