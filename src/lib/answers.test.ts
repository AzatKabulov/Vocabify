import { describe, expect, it } from 'vitest';
import { checkAnswer, editDistance, hintFor } from './answers';
import { baseForm, spokenTerm } from './terms';

describe('checkAnswer', () => {
  const catchOn = { term: 'Catch on', cloze: 'caught on' };

  it('ignores case, spacing, punctuation and curly quotes', () => {
    expect(checkAnswer('  Caught  on. ', catchOn)).toBe('correct');
    expect(checkAnswer('let’s face it', { term: "Let's face it", cloze: "let's face it" })).toBe(
      'correct',
    );
    expect(checkAnswer('stand up guy', { term: 'Stand-up guy', cloze: 'stand-up guy' })).toBe(
      'correct',
    );
  });

  it('recognises the dictionary form of the right expression', () => {
    expect(checkAnswer('catch on', catchOn)).toBe('wrong-form');
    expect(checkAnswer('bail on', { term: 'Bail on (sb)', cloze: 'bailed on' })).toBe('wrong-form');
  });

  it('tells a typo from a wrong answer', () => {
    expect(checkAnswer('cuaght on', catchOn)).toBe('wrong');
    expect(checkAnswer('caugt on', catchOn)).toBe('typo');
    expect(checkAnswer('freak out', catchOn)).toBe('wrong');
    expect(checkAnswer('', catchOn)).toBe('wrong');
  });

  it('is strict about short words', () => {
    expect(checkAnswer('dog', { term: 'Hog', cloze: 'hogs' })).toBe('wrong');
    expect(checkAnswer('pacts', { term: 'Pact', cloze: 'pact' })).toBe('wrong');
  });
});

describe('editDistance', () => {
  it.each([
    ['', '', 0],
    ['', 'abc', 3],
    ['kitten', 'sitting', 3],
    ['flaw', 'lawn', 2],
  ])('%s → %s is %i', (a, b, distance) => {
    expect(editDistance(a, b)).toBe(distance);
  });
});

describe('hintFor', () => {
  it('keeps the first letter of each word', () => {
    expect(hintFor('caught on')).toBe('c····· o·');
    expect(hintFor("let's face it")).toBe('l···· f··· i·');
  });
});

describe('terms', () => {
  it('spells out shorthand for reading aloud', () => {
    expect(spokenTerm("Break sb's heart")).toBe("Break somebody's heart");
    expect(spokenTerm('Keep an eye on (sth/sb)')).toBe('Keep an eye on something or somebody');
  });

  it('strips placeholders from the dictionary form', () => {
    expect(baseForm('Take (one’s) mind off (sth)')).toBe('take mind off');
    expect(baseForm('Fall for sb')).toBe('fall for');
  });
});
