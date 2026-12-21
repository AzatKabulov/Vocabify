import type { Word } from '../data';
import { baseForm } from './terms';

export type Verdict =
  | 'correct'
  /** The right expression, but not the form this sentence needs ("catch on" for "caught on"). */
  | 'wrong-form'
  /** One letter off. */
  | 'typo'
  | 'wrong';

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/-/g, ' ')
    .replace(/[.,!?;:"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Levenshtein distance. */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1);
      row.push(Math.min(substitution, previous[j]! + 1, row[j - 1]! + 1));
    }
    previous = row;
  }
  return previous[b.length]!;
}

export function checkAnswer(input: string, word: Pick<Word, 'term' | 'cloze'>): Verdict {
  const given = normalise(input);
  const expected = normalise(word.cloze);

  if (given === expected) return 'correct';
  if (given === normalise(baseForm(word.term))) return 'wrong-form';
  // In very short words a single letter usually makes a different word, not a typo.
  if (expected.length > 4 && editDistance(given, expected) === 1) return 'typo';
  return 'wrong';
}

/** "caught on" → "c····· o·" */
export function hintFor(phrase: string): string {
  return phrase.replace(/([a-z])([a-z']*)/gi, (_, first: string, rest: string) => {
    return first + '·'.repeat(rest.length);
  });
}
