import { describe, expect, it } from 'vitest';
import { WORDS } from '../data';
import { createDeck, deckProgress, deckReducer, type Deck } from './deck';

const [a, b, c] = WORDS as [(typeof WORDS)[0], (typeof WORDS)[0], (typeof WORDS)[0]];
const answers = (deck: Deck, ...remembered: boolean[]) =>
  remembered.reduce((d, value) => deckReducer(d, { type: 'answer', remembered: value }), deck);

describe('deck', () => {
  it('ends when every word was remembered', () => {
    const deck = answers(createDeck([a, b, c]), true, true, true);
    expect(deckProgress(deck)).toEqual({ total: 3, finished: 3, firstTry: 3, isDone: true });
  });

  it('brings missed words back at the end', () => {
    const deck = answers(createDeck([a, b, c]), false, true, true);
    expect(deck.queue[deck.position]).toBe(a);
    expect(deckProgress(deck)).toEqual({ total: 3, finished: 2, firstTry: 2, isDone: false });
    expect(deckProgress(answers(deck, true)).isDone).toBe(true);
  });

  it('counts a word missed twice only once', () => {
    const deck = answers(createDeck([a]), false, false, true);
    expect(deck.missed).toEqual([a]);
    expect(deckProgress(deck).firstTry).toBe(0);
  });

  it('ignores answers after the end', () => {
    const done = answers(createDeck([a]), true);
    expect(answers(done, true)).toBe(done);
  });
});
