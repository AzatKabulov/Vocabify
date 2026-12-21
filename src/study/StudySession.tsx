import { useReducer, type ComponentType } from 'react';
import type { Word } from '../data';
import { progressStore } from '../hooks/useProgress';
import { createDeck, deckProgress, deckReducer } from '../lib/deck';
import type { Mode } from '../lib/routes';
import type { Rating } from '../lib/srs';
import { shuffle } from '../lib/shuffle';
import { FillStep } from './FillStep';
import { FlashcardStep } from './FlashcardStep';
import { QuizStep } from './QuizStep';
import { Results } from './Results';
import { SessionBar } from './SessionBar';

export interface StepProps {
  word: Word;
  /** Saves how well the word was known. Called as soon as the answer is given. */
  onRate: (rating: Rating) => void;
  /** Moves on. Words that weren't remembered come back later in the session. */
  onNext: (remembered: boolean) => void;
}

const STEPS: Record<Exclude<Mode, 'match'>, ComponentType<StepProps>> = {
  flashcards: FlashcardStep,
  quiz: QuizStep,
  fill: FillStep,
};

interface StudySessionProps {
  words: Word[];
  mode: Exclude<Mode, 'match'>;
  exitLink: string;
}

export function StudySession({ words, mode, exitLink }: StudySessionProps) {
  const [deck, dispatch] = useReducer(deckReducer, words, createDeck);
  const { total, finished, firstTry, isDone } = deckProgress(deck);
  const word = deck.queue[deck.position];

  if (isDone || !word) {
    return (
      <Results
        total={total}
        firstTry={firstTry}
        missed={deck.missed}
        exitLink={exitLink}
        onRestart={(next) => dispatch({ type: 'restart', words: shuffle(next ?? words) })}
      />
    );
  }

  const Step = STEPS[mode];
  return (
    <>
      <SessionBar finished={finished} total={total} exitLink={exitLink} />
      <Step
        // A fresh step per question resets the open door, chosen option or typed answer.
        key={deck.position}
        word={word}
        onRate={(rating) => progressStore.answer(word.id, rating)}
        onNext={(remembered) => dispatch({ type: 'answer', remembered })}
      />
    </>
  );
}
