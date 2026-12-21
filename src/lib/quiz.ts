import type { Word } from '../data';
import { shuffle } from './shuffle';

const isVerb = (word: Word) => /^to /i.test(word.definition);

/**
 * The right definition plus `count - 1` wrong ones, in random order.
 *
 * Verb definitions all start with "To …", so mixing in other kinds would give the
 * answer away. Wrong options come from the same kind of word where possible.
 */
export function buildOptions(word: Word, pool: readonly Word[], count = 4): string[] {
  const others = shuffle(pool.filter((other) => other.definition !== word.definition));
  const ranked = [
    ...others.filter((other) => isVerb(other) === isVerb(word)),
    ...others.filter((other) => isVerb(other) !== isVerb(word)),
  ];
  const wrong = [...new Set(ranked.map((other) => other.definition))].slice(0, count - 1);
  return shuffle([word.definition, ...wrong]);
}

/** Splits words into rounds of at most `size`, as evenly as possible (6 → 3+3, not 5+1). */
export function splitIntoRounds<T>(items: readonly T[], size: number): T[][] {
  const rounds = Math.ceil(items.length / size);
  return Array.from({ length: rounds }, (_, i) =>
    items.slice(
      Math.round((i * items.length) / rounds),
      Math.round(((i + 1) * items.length) / rounds),
    ),
  );
}
