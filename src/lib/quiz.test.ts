import { describe, expect, it } from 'vitest';
import { WORDS } from '../data';
import { buildOptions, splitIntoRounds } from './quiz';

describe('buildOptions', () => {
  it('offers four different definitions including the right one, for every word', () => {
    for (const word of WORDS) {
      const options = buildOptions(word, WORDS);
      expect(new Set(options).size).toBe(4);
      expect(options).toContain(word.definition);
    }
  });

  it("doesn't give verbs away by their definition", () => {
    const verb = WORDS.find((word) => word.term === 'Snuggle')!;
    const noun = WORDS.find((word) => word.term === 'Buzzer')!;
    expect(buildOptions(verb, WORDS).every((option) => option.startsWith('To '))).toBe(true);
    expect(buildOptions(noun, WORDS).some((option) => option.startsWith('To '))).toBe(false);
  });
});

describe('splitIntoRounds', () => {
  it('keeps rounds even and loses nothing', () => {
    const items = Array.from({ length: 11 }, (_, i) => i);
    const rounds = splitIntoRounds(items, 5);
    expect(rounds.map((round) => round.length)).toEqual([4, 3, 4]);
    expect(rounds.flat()).toEqual(items);
    expect(splitIntoRounds([1, 2], 5)).toEqual([[1, 2]]);
  });
});
