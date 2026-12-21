# Vocabify

[![CI](https://github.com/AzatKabulov/Vocabify/actions/workflows/ci.yml/badge.svg)](https://github.com/AzatKabulov/Vocabify/actions/workflows/ci.yml)

Learn the English in _Friends_, one episode at a time.

Vocabify has 237 idioms, phrasal verbs and slang expressions from 31 episodes of the first two seasons. Pick the episode you're about to watch, study its words, and the app brings each one back a few days later to check whether you still know it.

![A flashcard shaped like the purple apartment door, swinging open to show the meaning](docs/flashcard.png)

## What it does

- Four ways to study an episode: flashcards, a multiple-choice quiz, fill in the blank, and matching
- A daily review of the words that are due, across all episodes
- Search and filters over the whole word list, with pronunciation from the browser's speech engine
- A progress page with your streak, the coming week's reviews and the last 12 weeks of activity
- Backup and restore, because progress is only stored in your browser
- Light and dark themes, a phone layout, and keyboard control in flashcards, the quiz and fill in the blank

| Home                                                                         | Fill in the blank                                                                        |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![Home page with 10 words to review and the list of episodes](docs/home.png) | ![The app recognising the right expression in the wrong grammatical form](docs/fill.png) |

![Progress page with words by status, upcoming reviews and an activity calendar](docs/progress.png)

## Running it

You need Node 22.12 or newer.

```sh
npm install
npm run dev
```

`npm run check` runs everything CI does: formatting, lint, tests and a production build.

## How it works

### Scheduling

Reviews follow a small variant of the [SM-2](https://en.wikipedia.org/wiki/SuperMemo#Description_of_SM-2_algorithm) algorithm in [`src/lib/srs.ts`](src/lib/srs.ts). Every word has an interval and an ease. Remembering a word multiplies its interval by its ease, so a word you keep getting right comes back after 3 days, then 8, 20 and 50. Forgetting it resets the interval to one day and lowers the ease.

Two rules differ from a textbook version:

- Getting a word right before it's due leaves its schedule alone. Otherwise, five quizzes in one evening would push a word months away without testing whether you'd remember it next week.
- Due dates are calendar days in local time. A word you review at 11pm is ready the next morning.

### Checking typed answers

In about half of the example sentences the expression isn't in its dictionary form ("Catch on" appears as "caught on"). [`src/lib/answers.ts`](src/lib/answers.ts) tells apart a wrong answer, a one-letter typo, and the right expression in the wrong form. The last two get another try and a specific message.

### Quiz options

Definitions of verbs all start with "To …", so three random wrong answers would often give away the right one. [`src/lib/quiz.ts`](src/lib/quiz.ts) picks wrong answers from the same kind of word.

### State

Progress lives in a small store ([`src/lib/store.ts`](src/lib/store.ts)) that components read through `useSyncExternalStore`. It validates whatever it loads, drops damaged entries, listens for changes from other tabs, and converts data saved by the first version of the app.

### Code layout

```
src/
  data/        word list and its types
  lib/         scheduling, answer checking, storage: plain TypeScript, no React
  hooks/       progress, theme, routing, keyboard shortcuts
  components/  shared UI
  study/       the four study modes
  pages/       one component per route
```

The only runtime dependencies are React and two self-hosted fonts. Routing is about 40 lines on top of the URL hash, which keeps deep links and the back button working on any static host.

## Adding words

Words are in [`src/data/episodes.json`](src/data/episodes.json):

```json
{
  "term": "Catch on",
  "definition": "To become aware of something",
  "example": "I should have caught on that he was drunk because he could barely walk",
  "cloze": "caught on"
}
```

`cloze` is the exact text to blank out of the example. The tests check that it appears there, that ids are unique, and that no episode has two words with the same definition.

---

This is a fan project. It is not affiliated with Warner Bros. or the makers of _Friends_.
