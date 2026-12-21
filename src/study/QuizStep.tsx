import { useState } from 'react';
import { Example } from '../components/Example';
import { SpeakButton } from '../components/SpeakButton';
import { Term } from '../components/Term';
import { WORDS } from '../data';
import { useHotkeys } from '../hooks/useHotkeys';
import { buildOptions } from '../lib/quiz';
import { Feedback } from './Feedback';
import type { StepProps } from './StudySession';
import styles from './study.module.css';

export function QuizStep({ word, onRate, onNext }: StepProps) {
  const [options] = useState(() => buildOptions(word, WORDS));
  const [picked, setPicked] = useState<string | null>(null);
  const isCorrect = picked === word.definition;

  const pick = (option: string) => {
    if (picked !== null) return;
    setPicked(option);
    onRate(option === word.definition ? 'medium' : 'hard');
  };

  useHotkeys(Object.fromEntries(options.map((option, i) => [String(i + 1), () => pick(option)])));

  const resultFor = (option: string) => {
    if (picked === null) return undefined;
    if (option === word.definition) return 'right';
    return option === picked ? 'wrong' : undefined;
  };

  return (
    <div className={styles.question}>
      <div>
        <div className={styles.termRow}>
          <h1>
            <Term>{word.term}</Term>
          </h1>
          <SpeakButton word={word} />
        </div>
        <p className={styles.sentence}>
          <Example word={word} />
        </p>
      </div>
      <ol className={styles.options}>
        {options.map((option, i) => (
          <li key={option}>
            <button
              type="button"
              className={styles.option}
              data-result={resultFor(option)}
              disabled={picked !== null}
              aria-keyshortcuts={String(i + 1)}
              onClick={() => pick(option)}
            >
              <kbd aria-hidden="true">{i + 1}</kbd>
              {option}
            </button>
          </li>
        ))}
      </ol>
      {picked !== null && (
        <Feedback isCorrect={isCorrect} onNext={() => onNext(isCorrect)}>
          {isCorrect
            ? 'That’s right.'
            : `It means “${word.definition[0]?.toLowerCase()}${word.definition.slice(1)}”.`}
        </Feedback>
      )}
    </div>
  );
}
