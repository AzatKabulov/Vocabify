import { useState } from 'react';
import { Door } from '../components/Door';
import { StatusBar } from '../components/Status';
import { EPISODES, SEASONS, WORDS, type Episode } from '../data';
import { usePageTitle } from '../hooks/usePageTitle';
import { useProgress } from '../hooks/useProgress';
import { today } from '../lib/dates';
import { describeDay, plural } from '../lib/labels';
import { countByStatus, currentStreak, dueWords, nextDue, type Progress } from '../lib/progress';
import { link } from '../lib/routes';
import { wordOfTheDay } from '../lib/wordOfTheDay';
import styles from './HomePage.module.css';

export function HomePage() {
  usePageTitle();
  const progress = useProgress();
  const [isDoorOpen, setIsDoorOpen] = useState(false);

  return (
    <>
      <section className={styles.top}>
        <Today progress={progress} />
        <div className={styles.daily}>
          <h2>Word of the day</h2>
          <Door
            word={wordOfTheDay(WORDS, today())}
            isOpen={isDoorOpen}
            onOpen={() => setIsDoorOpen(true)}
          />
        </div>
      </section>
      {SEASONS.map((season) => (
        <section key={season} className={styles.season}>
          <h2>Season {season}</h2>
          <ul className={styles.episodes}>
            {EPISODES.filter((episode) => episode.season === season).map((episode) => (
              <EpisodeRow key={episode.id} episode={episode} progress={progress} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function Today({ progress }: { progress: Progress }) {
  const now = today();
  const due = dueWords(WORDS, progress, now).length;
  const upcoming = nextDue(WORDS, progress, now);
  const streak = currentStreak(progress.activity, now);
  const nextEpisode = EPISODES.find((episode) => countByStatus(episode.words, progress).new > 0);

  if (due === 0 && !upcoming) {
    return (
      <div className={styles.today}>
        <h1>Learn the English in Friends</h1>
        <p>
          Every episode has its own list of idioms, phrasal verbs and slang. Learn them before you
          watch, and Vocabify brings each word back a few days later to see if it stuck.
        </p>
        <div className="button-row">
          <a className="button" href={link.episode(EPISODES[0]!.id)}>
            Start with episode 1
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.today}>
      <h1>{due > 0 ? `${plural(due, 'word')} to review today` : 'Nothing to review today'}</h1>
      <p>
        {due > 0
          ? 'You learned these a while ago. See which ones stuck.'
          : `Your next words come back ${describeDay(upcoming!, now)}.`}
        {streak > 1 && ` You’ve studied ${streak} days in a row.`}
      </p>
      <div className="button-row">
        {due > 0 && (
          <a className="button" href={link.study('due', 'flashcards')}>
            Start review
          </a>
        )}
        {nextEpisode && (
          <a
            className={due > 0 ? 'button button-plain' : 'button'}
            href={link.episode(nextEpisode.id)}
          >
            Learn season {nextEpisode.season}, episode {nextEpisode.number}
          </a>
        )}
      </div>
    </div>
  );
}

function EpisodeRow({ episode, progress }: { episode: Episode; progress: Progress }) {
  const total = episode.words.length;
  const learned = total - countByStatus(episode.words, progress).new;

  return (
    <li>
      <a className={styles.episode} href={link.episode(episode.id)}>
        <span className={styles.number}>{episode.number}</span>
        <span className={styles.title}>{episode.title}</span>
        <span className={styles.count}>
          {learned > 0 ? `${learned} of ${plural(total, 'word')} studied` : plural(total, 'word')}
        </span>
        {learned > 0 && (
          <span className={styles.meter}>
            <StatusBar words={episode.words} />
          </span>
        )}
      </a>
    </li>
  );
}
