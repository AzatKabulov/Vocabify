import { describe, expect, it } from 'vitest';
import { splitCloze } from './cloze';

describe('splitCloze', () => {
  it('splits around the phrase and keeps its original casing', () => {
    expect(splitCloze('Hang in there, champ', 'hang in there')).toEqual({
      before: '',
      answer: 'Hang in there',
      after: ', champ',
    });
  });

  it('only matches whole words', () => {
    expect(splitCloze('We went overboard, then over it', 'over')?.before).toBe(
      'We went overboard, then ',
    );
  });

  it('treats punctuation in the phrase literally', () => {
    expect(splitCloze('Is that all? Yes', 'all?')?.after).toBe(' Yes');
    expect(splitCloze('Going axb', 'a.b')).toBeNull();
  });

  it('returns null when the phrase is missing', () => {
    expect(splitCloze('Nothing to see', 'pivot')).toBeNull();
  });
});
