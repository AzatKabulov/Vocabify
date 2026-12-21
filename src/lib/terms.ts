/** Dictionary shorthand used in the word list, e.g. "Walk out on (sb)". */
export const ABBREVIATIONS: Record<string, string> = {
  sb: 'somebody',
  sth: 'something',
};

/** "Break sb's heart" → "Break somebody's heart", for reading aloud. */
export function spokenTerm(term: string): string {
  return term
    .replace(/\b(sb|sth)\b/g, (short) => ABBREVIATIONS[short]!)
    .replace(/\//g, ' or ')
    .replace(/[()]/g, '');
}

/** "Walk out on (sb)" → "walk out on": what a learner would type for the dictionary form. */
export function baseForm(term: string): string {
  return term
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+(sb|sth)$/, '')
    .trim()
    .toLowerCase();
}
