import styles from './study.module.css';

interface SessionBarProps {
  finished: number;
  total: number;
  exitLink: string;
}

export function SessionBar({ finished, total, exitLink }: SessionBarProps) {
  return (
    <div className={styles.bar}>
      <a href={exitLink}>Leave</a>
      <progress value={finished} max={total} aria-label="Words finished" />
      <span>
        {finished} of {total}
      </span>
    </div>
  );
}
