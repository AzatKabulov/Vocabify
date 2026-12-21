import { describe, expect, it } from 'vitest';
import { splitCloze } from '../lib/cloze';
import { EPISODES, WORDS } from '.';

describe('word data', () => {
  it('has a unique id for every word', () => {
    expect(new Set(WORDS.map((word) => word.id)).size).toBe(WORDS.length);
  });

  it('lists episodes in airing order', () => {
    const order = EPISODES.map((episode) => episode.season * 100 + episode.number);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it.each(EPISODES)('$id has no two words with the same definition', ({ words }) => {
    // The matching game would have two right answers otherwise.
    expect(new Set(words.map((word) => word.definition)).size).toBe(words.length);
  });

  it.each(WORDS)('$id appears in its own example sentence', ({ example, cloze }) => {
    expect(splitCloze(example, cloze)).not.toBeNull();
  });
});
