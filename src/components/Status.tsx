import type { Word } from '../data';
import { useProgress } from '../hooks/useProgress';
import { countByStatus } from '../lib/progress';
import type { Status } from '../lib/srs';
import { STATUS_LABELS } from '../lib/labels';
import styles from './Status.module.css';

export function StatusTag({ status }: { status: Status }) {
  return (
    <span className={styles.tag}>
      <span className={styles.swatch} data-status={status} />
      {STATUS_LABELS[status]}
    </span>
  );
}

/** How far along a set of words is, as a thin segmented bar. Pair it with a text count. */
export function StatusBar({ words, size = 'thin' }: { words: Word[]; size?: 'thin' | 'tall' }) {
  const counts = countByStatus(words, useProgress());
  return (
    <span className={styles[size]} aria-hidden="true">
      {(['mastered', 'reviewing', 'learning', 'new'] as const).map(
        (status) =>
          counts[status] > 0 && (
            <span key={status} data-status={status} style={{ flexGrow: counts[status] }} />
          ),
      )}
    </span>
  );
}
