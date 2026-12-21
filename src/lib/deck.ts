import type { Word } from '../data';

/**
 * A study session. Words answered wrong go to the back of the queue, so a session
 * ends once everything has been remembered at least once.
 */
export interface Deck {
  queue: Word[];
  position: number;
  /** Words that weren't remembered the first time round. */
  missed: Word[];
}

export type DeckAction =
  { type: 'answer'; remembered: boolean } | { type: 'restart'; words: Word[] };

export function createDeck(words: Word[]): Deck {
  return { queue: words, position: 0, missed: [] };
}

export function deckReducer(deck: Deck, action: DeckAction): Deck {
  if (action.type === 'restart') return createDeck(action.words);

  const word = deck.queue[deck.position];
  if (!word) return deck;

  const next = { ...deck, position: deck.position + 1 };
  if (action.remembered) return next;
  return {
    ...next,
    queue: [...deck.queue, word],
    missed: deck.missed.includes(word) ? deck.missed : [...deck.missed, word],
  };
}

export function deckProgress({ queue, position, missed }: Deck) {
  const total = new Set(queue).size;
  return {
    total,
    /** Words that won't come up again. */
    finished: total - new Set(queue.slice(position)).size,
    firstTry: total - missed.length,
    isDone: position >= queue.length,
  };
}
