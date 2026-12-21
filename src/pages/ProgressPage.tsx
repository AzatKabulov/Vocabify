import { useRef, useState, type ChangeEvent } from 'react';
import { ActivityCalendar } from '../components/ActivityCalendar';
import { StatusBar, StatusTag } from '../components/Status';
import { WORDS } from '../data';
import { usePageTitle } from '../hooks/usePageTitle';
import { progressStore, useProgress } from '../hooks/useProgress';
import { fromDayKey, today } from '../lib/dates';
import { plural } from '../lib/labels';
import {
  countByStatus,
  currentStreak,
  EMPTY_PROGRESS,
  forecast,
  parseProgress,
} from '../lib/progress';
import { MASTERED_INTERVAL, type Status } from '../lib/srs';
import styles from './ProgressPage.module.css';

const ORDER: Status[] = ['mastered', 'reviewing', 'learning', 'new'];

export function ProgressPage() {
  usePageTitle('Progress');
  const progress = useProgress();
  const now = today();
  const counts = countByStatus(WORDS, progress);
  const streak = currentStreak(progress.activity, now);
  const week = forecast(WORDS, progress, now, 7);
  const busiest = Math.max(1, ...week.map((entry) => entry.count));

  return (
    <div className={styles.page}>
      <div>
        <h1>
          {counts.mastered} of {WORDS.length} words mastered
        </h1>
        <p className={styles.note}>
          A word is mastered once you can go {MASTERED_INTERVAL} days without seeing it.
          {streak > 0 && ` You’re on a ${streak}-day streak.`}
        </p>
      </div>

      <section>
        <h2>Where your words are</h2>
        <StatusBar words={WORDS} size="tall" />
        <ul className={styles.legend}>
          {ORDER.map((status) => (
            <li key={status}>
              <StatusTag status={status} /> <strong>{counts[status]}</strong>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.charts}>
        <section>
          <h2>Coming up this week</h2>
          <ol className={styles.forecast}>
            {week.map(({ day, count }, i) => {
              const date = fromDayKey(day);
              return (
                <li key={day}>
                  <span className={styles.value}>{count}</span>
                  <span
                    className={styles.column}
                    style={{ height: `${(count / busiest) * 7}rem` }}
                    aria-hidden="true"
                  />
                  <span className={styles.day}>
                    {i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
        <section>
          <h2>Last 12 weeks</h2>
          <ActivityCalendar activity={progress.activity} today={now} weeks={12} />
        </section>
      </div>

      <Backup />
    </div>
  );
}

function Backup() {
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const file = new Blob([JSON.stringify(progressStore.get(), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `vocabify-${today()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage('Backup saved to your downloads.');
  };

  const restore = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    let progress = null;
    try {
      progress = parseProgress(JSON.parse(await file.text()));
    } catch {
      // Not JSON: handled below like any other wrong file.
    }
    input.value = '';

    if (!progress) {
      setMessage(`${file.name} isn’t a Vocabify backup. Choose a file you saved from this page.`);
      return;
    }
    const count = plural(Object.keys(progress.cards).length, 'word');
    if (window.confirm(`Replace your current progress with ${count} from this backup?`)) {
      progressStore.replace(progress);
      setMessage(`Restored ${count}.`);
    }
  };

  const erase = () => {
    if (window.confirm('Erase all your progress? This can’t be undone.')) {
      progressStore.replace(EMPTY_PROGRESS);
      setMessage('Progress erased.');
    }
  };

  return (
    <section>
      <h2>Backup</h2>
      <p className={styles.note}>
        Your progress is stored in this browser only. Save a backup to move it to another device.
      </p>
      <div className="button-row">
        <button type="button" className="button button-plain" onClick={download}>
          Save backup
        </button>
        <button
          type="button"
          className="button button-plain"
          onClick={() => fileRef.current?.click()}
        >
          Restore backup
        </button>
        <button type="button" className="button button-plain" onClick={erase}>
          Erase progress
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Backup file"
          onChange={(event) => void restore(event)}
        />
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
