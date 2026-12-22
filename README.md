# Vocabify

[![CI](https://github.com/AzatKabulov/Vocabify/actions/workflows/ci.yml/badge.svg)](https://github.com/AzatKabulov/Vocabify/actions/workflows/ci.yml)

A web app for learning everyday English from _Friends_. It has 237 idioms, phrasal verbs and slang expressions from 31 episodes, and it brings each word back for review a few days after you learn it.

![Home page with the words due today and the list of episodes](docs/home.png)

## Features

- Flashcards, a quiz, fill in the blank and a matching game for every episode
- Daily reviews scheduled with spaced repetition
- Word search, filters and pronunciation
- Streak, activity history and a forecast of upcoming reviews
- Dark mode, phone layout and keyboard shortcuts
- Progress saved in the browser, with backup and restore

## Screenshots

| Flashcards                                                                 | Fill in the blank                                                            |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![A flashcard door swinging open to show the meaning](docs/flashcards.png) | ![A typed answer in the wrong form, with a hint to change it](docs/fill.png) |
| **Quiz**                                                                   | **Progress**                                                                 |
| ![A quiz question answered correctly](docs/quiz.png)                       | ![Words by status, upcoming reviews and activity](docs/progress.png)         |

## Built with

React 19, TypeScript, Vite and CSS Modules. Tested with Vitest and Testing Library, and checked on every push with GitHub Actions.

## Getting started

You need Node.js 22.12 or newer.

```sh
git clone https://github.com/AzatKabulov/Vocabify.git
cd Vocabify
npm install
npm run dev
```

| Command         | What it does                                    |
| --------------- | ----------------------------------------------- |
| `npm run dev`   | Start the development server                    |
| `npm test`      | Run the tests                                   |
| `npm run build` | Create a production build in `dist`             |
| `npm run check` | Run the formatting, lint, test and build checks |

## How reviews work

The schedule is based on the [SM-2](https://en.wikipedia.org/wiki/SuperMemo#Description_of_SM-2_algorithm) algorithm. A word you keep remembering comes back after 3 days, then 8, 20 and 50. If you forget it, it comes back the next day and its interval grows more slowly from then on. Practising a word before it is due doesn't delay its next review.

The code is in [`src/lib/srs.ts`](src/lib/srs.ts).

## Project structure

```
src/
  data/        word list
  lib/         scheduling, answer checking and storage (no React)
  hooks/       progress, theme, routing and keyboard shortcuts
  components/  shared UI
  study/       study modes
  pages/       one component per page
```

## Disclaimer

This is a fan project for English learners. It is not affiliated with Warner Bros. or the makers of _Friends_.
