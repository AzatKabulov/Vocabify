import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { findEpisode, WORDS } from './data';
import { progressStore } from './hooks/useProgress';
import { addDays, today } from './lib/dates';
import { EMPTY_PROGRESS } from './lib/progress';
import { link } from './lib/routes';

function visit(hash: string) {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

function open(hash: string) {
  window.location.hash = hash;
  render(<App />);
  return userEvent.setup();
}

const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

beforeEach(() => progressStore.replace(EMPTY_PROGRESS));

describe('home', () => {
  it('points newcomers to the first episode', () => {
    open(link.home);
    expect(heading()).toBe('Learn the English in Friends');
    expect(screen.getByRole('link', { name: 'Start with episode 1' })).toHaveAttribute(
      'href',
      link.episode('S1E1'),
    );
  });

  it('offers a review once words are due', () => {
    const card = { interval: 3, ease: 2.5, reps: 1, due: today() };
    progressStore.replace({ ...EMPTY_PROGRESS, cards: { 'S1E1::Mess': card } });
    open(link.home);
    expect(heading()).toBe('1 word to review today');
    expect(screen.getByRole('link', { name: 'Start review' })).toBeInTheDocument();
  });

  it('says when the next words come back', () => {
    progressStore.answer('S1E1::Mess', 'hard');
    open(link.home);
    expect(heading()).toBe('Nothing to review today');
    expect(screen.getByText(/come back tomorrow/)).toBeInTheDocument();
  });
});

describe('navigation', () => {
  it('moves between pages and handles unknown addresses', () => {
    open(link.home);
    visit(link.episode('S1E2'));
    expect(heading()).toBe('The One with the Sonogram at the End');
    expect(document.title).toBe('The One with the Sonogram at the End | Vocabify');
    visit(link.episode('S9E99'));
    expect(heading()).toBe('The one where the page is missing');
    visit('#/karaoke');
    expect(heading()).toBe('The one where the page is missing');
  });
});

describe('words', () => {
  it('filters by text and episode', async () => {
    const user = open(link.words);
    await user.type(screen.getByRole('searchbox'), 'pregnant');
    expect(screen.getByText('1 word')).toBeInTheDocument();
    expect(screen.getByText('Turn out')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Episode'), 'S2E1');
    expect(screen.getByText(/No words match/)).toBeInTheDocument();
  });

  it('filters by status', async () => {
    progressStore.answer('S1E1::Mess', 'hard');
    const user = open(link.words);
    await user.selectOptions(screen.getByLabelText('Status'), 'learning');
    expect(screen.getByText('1 word')).toBeInTheDocument();
  });
});

describe('flashcards', () => {
  // The shortest episode: two words.
  const words = findEpisode('S2E1')!.words;

  it('runs a whole session from the keyboard and schedules every word', async () => {
    const user = open(link.study('S2E1', 'flashcards'));

    await user.keyboard(' ');
    await user.keyboard('1');
    expect(screen.getByText('0 of 2')).toBeInTheDocument();
    await user.keyboard(' ');
    await user.keyboard('2');
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    // The word rated hard comes round again.
    await user.keyboard(' ');
    await user.keyboard('3');

    expect(screen.getByText('You knew 1 of 2 words the first time.')).toBeInTheDocument();
    const due = words.map((word) => progressStore.get().cards[word.id]?.due).sort();
    expect(due).toEqual([addDays(today(), 1), addDays(today(), 3)]);
  });

  it('does not rate before the door is open', async () => {
    const user = open(link.study('S2E1', 'flashcards'));
    await user.keyboard('3');
    expect(progressStore.get().cards).toEqual({});
  });
});

describe('quiz', () => {
  it('marks the right answer and saves a wrong one as forgotten', async () => {
    const user = open(link.study('S2E1', 'quiz'));
    const word = WORDS.find((candidate) => candidate.term === heading())!;
    const options = within(screen.getByRole('main')).getAllByRole('listitem');
    const wrong = options.find((option) => !option.textContent.includes(word.definition))!;

    await user.click(within(wrong).getByRole('button'));

    expect(progressStore.get().cards[word.id]?.reps).toBe(0);
    const next = screen.getByRole('button', { name: 'Next' });
    expect(next).toHaveAccessibleDescription(/^It means/);
    expect(next).toHaveFocus();
  });
});

describe('fill in the blank', () => {
  const setup = () => {
    const user = open(link.study('S2E1', 'fill'));
    const word = WORDS.find((candidate) => candidate.definition === heading())!;
    return { user, word, input: screen.getByLabelText('Missing words') };
  };

  it('gives another go after a typo, but a shorter break', async () => {
    const { user, word, input } = setup();
    await user.type(input, `${word.cloze}x{Enter}`);
    expect(screen.getByRole('status')).toHaveTextContent(/Check your spelling/);
    expect(progressStore.get().cards).toEqual({});

    await user.type(input, '{Backspace}{Enter}');
    expect(screen.getByRole('button', { name: 'Next' })).toHaveAccessibleDescription(
      'That’s right.',
    );
    expect(progressStore.get().cards[word.id]?.interval).toBe(3);
  });

  it('shows the answer when it was wrong', async () => {
    const { user, word, input } = setup();
    await user.type(input, 'smelly cat{Enter}');
    expect(screen.getByText(word.cloze)).toBeInTheDocument();
    expect(progressStore.get().cards[word.id]?.reps).toBe(0);
  });
});

describe('match', () => {
  it('keeps a missed word missed, even after it is matched', async () => {
    const words = findEpisode('S2E1')!.words;
    const [first, second] = words as [(typeof words)[0], (typeof words)[0]];
    const user = open(link.study('S2E1', 'match'));
    const pair = async (term: string, meaning: string) => {
      await user.click(screen.getByRole('button', { name: term }));
      await user.click(screen.getByRole('button', { name: meaning }));
    };

    await pair(first.term, second.definition);
    expect(screen.getByRole('status')).toHaveTextContent(/Try again/);
    await pair(first.term, first.definition);
    await pair(second.term, second.definition);
    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(screen.getByText('You knew 1 of 2 words the first time.')).toBeInTheDocument();
    expect(progressStore.get().cards[first.id]?.reps).toBe(0);
    expect(progressStore.get().cards[second.id]?.reps).toBe(1);
  });
});

describe('backup', () => {
  const upload = async (content: string) => {
    const user = open(link.progress);
    await user.upload(screen.getByLabelText('Backup file'), new File([content], 'backup.json'));
  };

  it('restores saved progress after asking', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    progressStore.answer('S1E1::Mess', 'easy');
    const backup = JSON.stringify(progressStore.get());
    progressStore.replace(EMPTY_PROGRESS);

    await upload(backup);

    expect(await screen.findByText('Restored 1 word.')).toBeInTheDocument();
    expect(progressStore.get().cards['S1E1::Mess']).toBeDefined();
    confirm.mockRestore();
  });

  it('refuses a file that is not a backup', async () => {
    progressStore.answer('S1E1::Mess', 'easy');
    await upload('{"shopping": ["milk"]}');
    expect(await screen.findByText(/isn’t a Vocabify backup/)).toBeInTheDocument();
    expect(progressStore.get().cards['S1E1::Mess']).toBeDefined();
  });
});
