import type { Word } from '../data';
import { canSpeak, speak } from '../lib/speech';
import { spokenTerm } from '../lib/terms';
import styles from './SpeakButton.module.css';

export function SpeakButton({ word }: { word: Word }) {
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={`Listen to “${word.term}”`}
      onClick={() => speak(`${spokenTerm(word.term)}. ${word.example}`)}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
        <path
          d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
