import { useState } from 'react';
import { Door } from '../components/Door';
import { useHotkeys } from '../hooks/useHotkeys';
import { useProgress } from '../hooks/useProgress';
import { today } from '../lib/dates';
import { describeDay } from '../lib/labels';
import { isDue, review, type Rating } from '../lib/srs';
import type { StepProps } from './StudySession';
import styles from './study.module.css';

const RATINGS: { rating: Rating; label: string; key: string }[] = [
  { rating: 'hard', label: 'Hard', key: '1' },
  { rating: 'medium', label: 'Medium', key: '2' },
  { rating: 'easy', label: 'Easy', key: '3' },
];

export function FlashcardStep({ word, onRate, onNext }: StepProps) {
  const [isOpen, setIsOpen] = useState(false);
  const card = useProgress().cards[word.id];
  const now = today();

  const rate = (rating: Rating) => {
    onRate(rating);
    onNext(rating !== 'hard');
  };

  useHotkeys(
    isOpen ? Object.fromEntries(RATINGS.map(({ rating, key }) => [key, () => rate(rating)])) : {},
  );

  return (
    <div className={styles.flashcard}>
      <h1 className="visually-hidden">Flashcards</h1>
      <Door word={word} isOpen={isOpen} onOpen={() => setIsOpen(true)} focusOnMount />
      <div className={styles.ratings}>
        {isOpen ? (
          <>
            <p id="rating-question">How well did you know it?</p>
            <div role="group" aria-labelledby="rating-question" className={styles.ratingButtons}>
              {RATINGS.map(({ rating, label, key }) => (
                <button
                  key={rating}
                  type="button"
                  className={styles.rating}
                  aria-keyshortcuts={key}
                  onClick={() => rate(rating)}
                >
                  <strong>{label}</strong>
                  <span>Back {describeDay(review(card, rating, now).due, now)}</span>
                </button>
              ))}
            </div>
            {card && !isDue(card, now) && (
              <p className={styles.note}>
                This word isn’t due yet, so getting it right won’t change when it comes back.
              </p>
            )}
            <p className={styles.keys}>
              Keys: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>
            </p>
          </>
        ) : (
          <>
            <p>Do you know what it means? Open the door to check.</p>
            <p className={styles.keys}>
              Key: <kbd>Space</kbd>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
