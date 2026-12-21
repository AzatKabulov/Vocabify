import { useEffect, useRef } from 'react';
import styles from './App.module.css';
import { useHash } from './hooks/useHash';
import { useTheme } from './hooks/useTheme';
import { link, parseRoute, type Route } from './lib/routes';
import { EpisodePage } from './pages/EpisodePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProgressPage } from './pages/ProgressPage';
import { StudyPage } from './pages/StudyPage';
import { WordsPage } from './pages/WordsPage';

function renderPage(route: Route, key: string) {
  switch (route.page) {
    case 'home':
      return <HomePage />;
    case 'episode':
      return <EpisodePage episodeId={route.episodeId} />;
    case 'study':
      return <StudyPage key={key} deck={route.deck} mode={route.mode} />;
    case 'words':
      return <WordsPage />;
    case 'progress':
      return <ProgressPage />;
    case 'not-found':
      return <NotFoundPage />;
  }
}

const NAV = [
  { page: 'home', label: 'Episodes', href: link.home },
  { page: 'words', label: 'Words', href: link.words },
  { page: 'progress', label: 'Progress', href: link.progress },
] as const;

export default function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const { theme, toggleTheme } = useTheme();
  const mainRef = useRef<HTMLElement>(null);
  const lastHash = useRef(hash);

  // A hash change doesn't reload the page, so put scroll and focus back at the top ourselves.
  useEffect(() => {
    if (lastHash.current === hash) return;
    lastHash.current = hash;
    window.scrollTo(0, 0);
    // Study steps move focus to their own first control.
    if (!mainRef.current?.contains(document.activeElement)) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [hash]);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <a className={styles.logo} href={link.home}>
          Vocabify
        </a>
        <nav aria-label="Main">
          {NAV.map(({ page, label, href }) => (
            <a key={page} href={href} aria-current={route.page === page ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <button type="button" className={styles.theme} onClick={toggleTheme}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </header>
      <main ref={mainRef} tabIndex={-1}>
        {renderPage(route, hash)}
      </main>
      <footer className={styles.footer}>
        A fan project for English learners. Not affiliated with Warner Bros. or the makers of
        Friends.
      </footer>
    </div>
  );
}
