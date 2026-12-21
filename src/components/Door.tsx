import { useEffect, useRef } from 'react';
import type { Word } from '../data';
import { Example } from './Example';
import { SpeakButton } from './SpeakButton';
import { Term } from './Term';
import styles from './Door.module.css';

interface DoorProps {
  word: Word;
  isOpen: boolean;
  onOpen: () => void;
  /** Focus the door when it appears, so Space or Enter opens it right away. */
  focusOnMount?: boolean;
}

/** A flashcard: the expression is on the door, its meaning is in the room behind it. */
export function Door({ word, isOpen, onOpen, focusOnMount = false }: DoorProps) {
  const doorRef = useRef<HTMLButtonElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusOnMount) doorRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  const open = () => {
    onOpen();
    // Once the button is gone, focus would fall back to the page. Move it to the answer.
    requestAnimationFrame(() => roomRef.current?.focus({ preventScroll: true }));
  };

  return (
    <div className={styles.doorway} data-open={isOpen}>
      <div className={styles.room} ref={roomRef} tabIndex={-1} inert={!isOpen}>
        <div className={styles.termRow}>
          <p className={styles.term}>
            <Term>{word.term}</Term>
          </p>
          <SpeakButton word={word} />
        </div>
        <p className={styles.definition}>{word.definition}</p>
        <p className={styles.example}>
          <Example word={word} />
        </p>
      </div>
      <button
        type="button"
        className={styles.door}
        ref={doorRef}
        onClick={open}
        inert={isOpen}
        aria-label={`${word.term}. Show the meaning`}
      >
        <span className={styles.frame}>
          <span className={styles.peephole}>{word.term}</span>
        </span>
        <span className={styles.knob} />
      </button>
    </div>
  );
}
