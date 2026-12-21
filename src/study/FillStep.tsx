import { useEffect, useRef, useState, type FormEvent } from 'react';
import { checkAnswer, hintFor } from '../lib/answers';
import { splitCloze } from '../lib/cloze';
import { Feedback } from './Feedback';
import type { StepProps } from './StudySession';
import styles from './study.module.css';

const NUDGES = {
  'wrong-form': 'Right expression, but this sentence needs a different form of it.',
  typo: 'Very close. Check your spelling.',
};

export function FillStep({ word, onRate, onNext }: StepProps) {
  const [input, setInput] = useState('');
  const [nudge, setNudge] = useState<string | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  const finish = (outcome: 'right' | 'wrong') => {
    setResult(outcome);
    setNudge(null);
    if (outcome === 'wrong') onRate('hard');
    // Typing a phrase unaided is harder than recognising it, so it earns a longer break.
    else onRate(usedHint || nudge ? 'medium' : 'easy');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (result || !input.trim()) return;
    const verdict = checkAnswer(input, word);
    if (verdict === 'correct') finish('right');
    else if (verdict === 'wrong') finish('wrong');
    else setNudge(NUDGES[verdict]);
  };

  const sentence = splitCloze(word.example, word.cloze);

  return (
    <form className={styles.question} onSubmit={submit}>
      <h1 className={styles.prompt}>{word.definition}</h1>
      <p className={styles.blankSentence}>
        {sentence?.before}
        <input
          ref={inputRef}
          className={styles.blank}
          data-result={result ?? undefined}
          style={{ width: `${Math.max(word.cloze.length, 6) + 3}ch` }}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          readOnly={result !== null}
          aria-label="Missing words"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {sentence?.after}
      </p>
      {!result && (
        <p role="status" className={styles.nudge}>
          {nudge ?? (usedHint && <>Hint: {hintFor(word.cloze)}</>)}
        </p>
      )}
      {result ? (
        <Feedback isCorrect={result === 'right'} onNext={() => onNext(result === 'right')}>
          {result === 'right' ? (
            'That’s right.'
          ) : (
            <>
              The answer is <strong>{word.cloze}</strong>.
            </>
          )}
        </Feedback>
      ) : (
        <div className="button-row">
          <button type="submit" className="button">
            Check
          </button>
          <button
            type="button"
            className="button button-plain"
            disabled={usedHint}
            onClick={() => {
              setUsedHint(true);
              inputRef.current?.focus();
            }}
          >
            Show first letters
          </button>
          <button type="button" className="button button-plain" onClick={() => finish('wrong')}>
            I don’t know
          </button>
        </div>
      )}
    </form>
  );
}
