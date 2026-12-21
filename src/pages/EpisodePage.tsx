import { WordList } from '../components/WordList';
import { findEpisode } from '../data';
import { usePageTitle } from '../hooks/usePageTitle';
import { MODE_LABELS, plural } from '../lib/labels';
import { link, MODES } from '../lib/routes';
import styles from './EpisodePage.module.css';
import { NotFoundPage } from './NotFoundPage';

export function EpisodePage({ episodeId }: { episodeId: string }) {
  const episode = findEpisode(episodeId);
  usePageTitle(episode?.title);
  if (!episode) return <NotFoundPage />;

  return (
    <>
      <p className={styles.place}>
        Season {episode.season}, episode {episode.number}
      </p>
      <h1>{episode.title}</h1>
      <ul className={styles.modes}>
        {MODES.map((mode) => (
          <li key={mode}>
            <a href={link.study(episode.id, mode)}>
              <strong>{MODE_LABELS[mode].name}</strong>
              <span>{MODE_LABELS[mode].description}</span>
            </a>
          </li>
        ))}
      </ul>
      <section className={styles.words}>
        <h2>{plural(episode.words.length, 'word')} in this episode</h2>
        <WordList words={episode.words} />
      </section>
    </>
  );
}
