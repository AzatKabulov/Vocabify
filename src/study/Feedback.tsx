import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './study.module.css';

interface FeedbackProps {
  isCorrect: boolean;
  onNext: () => void;
  children: ReactNode;
}

export function Feedback({ isCorrect, onNext, children }: FeedbackProps) {
  const messageId = useId();
  const nextRef = useRef<HTMLButtonElement>(null);

  // Focusing Next also makes screen readers read out the message that describes it.
  useEffect(() => nextRef.current?.focus(), []);

  return (
    <div className={styles.feedback} data-result={isCorrect ? 'right' : 'wrong'}>
      <p id={messageId}>{children}</p>
      <button
        type="button"
        className="button"
        ref={nextRef}
        aria-describedby={messageId}
        onClick={onNext}
      >
        Next
      </button>
    </div>
  );
}
