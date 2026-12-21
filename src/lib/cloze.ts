export interface Cloze {
  before: string;
  answer: string;
  after: string;
}

/** Splits a sentence around the target phrase, matching whole words only. */
export function splitCloze(sentence: string, target: string): Cloze | null {
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?<![\\w])${escaped}(?![\\w])`, 'i').exec(sentence);
  if (!match) return null;
  return {
    before: sentence.slice(0, match.index),
    answer: match[0],
    after: sentence.slice(match.index + match[0].length),
  };
}
