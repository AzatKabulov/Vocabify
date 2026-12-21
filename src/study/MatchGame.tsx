import { useState } from 'react';
import { Term } from '../components/Term';
import type { Word } from '../data';
import { progressStore } from '../hooks/useProgress';
import { splitIntoRounds } from '../lib/quiz';
import { shuffle } from '../lib/shuffle';
import { Results } from './Results';
import { SessionBar } from './SessionBar';
import styles from './study.module.css';

const PAIRS_PER_ROUND = 5;

interface MatchGameProps {
  words: Word[];
  exitLink: string;
}

export function MatchGame({ words, exitLink }: MatchGameProps) {
  const [deck, setDeck] = useState(words);
  const [round, setRound] = useState(0);
  const [matched, setMatched] = useState<Word[]>([]);
  const [missed, setMissed] = useState<Word[]>([]);

  const rounds = splitIntoRounds(deck, PAIRS_PER_ROUND);
  const current = rounds[round];

  if (!current) {
    return (
      <Results
        total={deck.length}
        firstTry={deck.length - missed.length}
        missed={missed}
        exitLink={exitLink}
        onRestart={(next) => {
          setDeck(shuffle(next ?? words));
          setRound(0);
          setMatched([]);
          setMissed([]);
        }}
      />
    );
  }

  return (
    <>
      <SessionBar finished={matched.length} total={deck.length} exitLink={exitLink} />
      <MatchRound
        key={round}
        words={current}
        matched={matched}
        onMatch={(word) => {
          setMatched([...matched, word]);
          if (!missed.includes(word)) progressStore.answer(word.id, 'medium');
        }}
        onMiss={(word) => {
          if (missed.includes(word)) return;
          setMissed([...missed, word]);
          progressStore.answer(word.id, 'hard');
        }}
        onDone={() => setRound(round + 1)}
        isLast={round === rounds.length - 1}
      />
    </>
  );
}

interface MatchRoundProps {
  words: Word[];
  matched: Word[];
  onMatch: (word: Word) => void;
  onMiss: (word: Word) => void;
  onDone: () => void;
  isLast: boolean;
}

function MatchRound({ words, matched, onMatch, onMiss, onDone, isLast }: MatchRoundProps) {
  const [meanings] = useState(() => shuffle(words));
  const [term, setTerm] = useState<Word | null>(null);
  const [meaning, setMeaning] = useState<Word | null>(null);
  const [message, setMessage] = useState('Pick an expression, then its meaning.');

  const isDone = words.every((word) => matched.includes(word));

  const select = (nextTerm: Word | null, nextMeaning: Word | null) => {
    if (!nextTerm || !nextMeaning) {
      setTerm(nextTerm);
      setMeaning(nextMeaning);
      return;
    }
    setTerm(null);
    setMeaning(null);
    if (nextTerm === nextMeaning) {
      onMatch(nextTerm);
      setMessage(`“${nextTerm.term}” is right.`);
    } else {
      onMiss(nextTerm);
      setMessage(`“${nextTerm.term}” means something else. Try again.`);
    }
  };

  return (
    <div className={styles.question}>
      <h1 className="visually-hidden">Match expressions with their meanings</h1>
      <p role="status">{isDone ? 'All matched.' : message}</p>
      <div className={styles.matchGrid}>
        <ul aria-label="Expressions">
          {words.map((word) => (
            <li key={word.id}>
              <button
                type="button"
                className={styles.option}
                aria-pressed={term === word}
                disabled={matched.includes(word)}
                data-result={matched.includes(word) ? 'right' : undefined}
                onClick={() => select(term === word ? null : word, meaning)}
              >
                <strong>
                  <Term>{word.term}</Term>
                </strong>
              </button>
            </li>
          ))}
        </ul>
        <ul aria-label="Meanings">
          {meanings.map((word) => (
            <li key={word.id}>
              <button
                type="button"
                className={styles.option}
                aria-pressed={meaning === word}
                disabled={matched.includes(word)}
                data-result={matched.includes(word) ? 'right' : undefined}
                onClick={() => select(term, meaning === word ? null : word)}
              >
                {word.definition}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {isDone && (
        <div className="button-row">
          <button type="button" className="button" onClick={onDone}>
            {isLast ? 'See results' : 'Next round'}
          </button>
        </div>
      )}
    </div>
  );
}
