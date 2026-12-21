import { useEffect, useRef } from 'react';
import { WordList } from '../components/WordList';
import type { Word } from '../data';
import { plural } from '../lib/labels';
import styles from './study.module.css';

function headline(share: number): string {
  if (share >= 0.9) return 'Could you BE any more impressive?';
  if (share >= 0.7) return 'You were on a break… from mistakes!';
  if (share >= 0.5) return 'How you doin’? Keep practising.';
  return 'Oh. My. God. Time to hit the books.';
}

interface ResultsProps {
  total: number;
  firstTry: number;
  missed: Word[];
  exitLink: string;
  /** Starts again with the given words, or with all of them. */
  onRestart: (words?: Word[]) => void;
}

export function Results({ total, firstTry, missed, exitLink, onRestart }: ResultsProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className={styles.results}>
      <h1 ref={headingRef} tabIndex={-1}>
        {headline(firstTry / total)}
      </h1>
      <p>
        You knew {firstTry} of {plural(total, 'word')} the first time.
      </p>
      <div className="button-row">
        <a className="button" href={exitLink}>
          Done
        </a>
        {missed.length > 0 && (
          <button type="button" className="button button-plain" onClick={() => onRestart(missed)}>
            Practise the {plural(missed.length, 'word')} you missed
          </button>
        )}
        <button type="button" className="button button-plain" onClick={() => onRestart()}>
          Go again
        </button>
      </div>
      {missed.length > 0 && (
        <section>
          <h2>Worth another look</h2>
          <WordList words={missed} />
        </section>
      )}
    </div>
  );
}
