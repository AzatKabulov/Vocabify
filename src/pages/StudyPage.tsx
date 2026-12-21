import { useState } from 'react';
import { findEpisode, WORDS, type Word } from '../data';
import { usePageTitle } from '../hooks/usePageTitle';
import { progressStore } from '../hooks/useProgress';
import { today } from '../lib/dates';
import { MODE_LABELS } from '../lib/labels';
import { dueWords } from '../lib/progress';
import { link, type Mode } from '../lib/routes';
import { shuffle } from '../lib/shuffle';
import { MatchGame } from '../study/MatchGame';
import { StudySession } from '../study/StudySession';
import { NotFoundPage } from './NotFoundPage';

function wordsFor(deck: string): Word[] | undefined {
  if (deck === 'due') return dueWords(WORDS, progressStore.get(), today());
  const episode = findEpisode(deck);
  return episode && shuffle(episode.words);
}

export function StudyPage({ deck, mode }: { deck: string; mode: Mode }) {
  usePageTitle(deck === 'due' ? 'Review' : MODE_LABELS[mode].name);
  // Fixed at the start: answering a word makes it no longer due, but it stays in this session.
  const [words] = useState(() => wordsFor(deck));

  if (!words) return <NotFoundPage />;
  if (words.length === 0) {
    return (
      <>
        <h1>Nothing to review right now</h1>
        <p style={{ marginBlock: '1rem' }}>Learn some new words and they’ll show up here later.</p>
        <a className="button" href={link.home}>
          Choose an episode
        </a>
      </>
    );
  }

  const exitLink = deck === 'due' ? link.home : link.episode(deck);
  return mode === 'match' ? (
    <MatchGame words={words} exitLink={exitLink} />
  ) : (
    <StudySession words={words} mode={mode} exitLink={exitLink} />
  );
}
