import type { Word } from '../data';
import { useProgress } from '../hooks/useProgress';
import { today } from '../lib/dates';
import { describeDay } from '../lib/labels';
import { isDue, statusOf } from '../lib/srs';
import { Example } from './Example';
import { SpeakButton } from './SpeakButton';
import { StatusTag } from './Status';
import { Term } from './Term';
import styles from './WordList.module.css';

export function WordList({ words, showEpisode = false }: { words: Word[]; showEpisode?: boolean }) {
  const { cards } = useProgress();
  const now = today();

  return (
    <ul className={styles.list}>
      {words.map((word) => {
        const card = cards[word.id];
        return (
          <li key={word.id} className={styles.row}>
            <div className={styles.term}>
              <strong>
                <Term>{word.term}</Term>
              </strong>
              <SpeakButton word={word} />
            </div>
            <div>
              <p>{word.definition}</p>
              <p className={styles.example}>
                <Example word={word} />
              </p>
            </div>
            <div className={styles.meta}>
              <StatusTag status={statusOf(card)} />
              {card && (
                <span>
                  {isDue(card, now) ? 'Ready to review' : `Back ${describeDay(card.due, now)}`}
                </span>
              )}
              {showEpisode && <a href={`#/episode/${word.episodeId}`}>{word.episodeId}</a>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
