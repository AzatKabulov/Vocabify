import type { Word } from '../data';
import { splitCloze } from '../lib/cloze';

/** The example sentence with the studied expression highlighted. */
export function Example({ word }: { word: Word }) {
  const cloze = splitCloze(word.example, word.cloze);
  if (!cloze) return word.example;
  return (
    <>
      {cloze.before}
      <mark>{cloze.answer}</mark>
      {cloze.after}
    </>
  );
}
