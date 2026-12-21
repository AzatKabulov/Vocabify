import { useState } from 'react';
import { WordList } from '../components/WordList';
import { EPISODES, WORDS } from '../data';
import { usePageTitle } from '../hooks/usePageTitle';
import { useProgress } from '../hooks/useProgress';
import { plural, STATUS_LABELS } from '../lib/labels';
import { statusOf } from '../lib/srs';
import styles from './WordsPage.module.css';

export function WordsPage() {
  usePageTitle('Words');
  const { cards } = useProgress();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [episodeId, setEpisodeId] = useState('all');

  const search = query.trim().toLowerCase();
  const results = WORDS.filter(
    (word) =>
      (episodeId === 'all' || word.episodeId === episodeId) &&
      (status === 'all' || statusOf(cards[word.id]) === status) &&
      [word.term, word.definition, word.example].some((text) =>
        text.toLowerCase().includes(search),
      ),
  );

  return (
    <>
      <h1>All words</h1>
      <p className={styles.note}>
        In dictionary style, <abbr title="somebody">sb</abbr> stands for somebody and{' '}
        <abbr title="something">sth</abbr> for something.
      </p>
      <search className={styles.filters}>
        <label className={styles.query}>
          Search
          <input
            type="search"
            className="field"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Status
          <select
            className="field"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">Any</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Episode
          <select
            className="field"
            value={episodeId}
            onChange={(event) => setEpisodeId(event.target.value)}
          >
            <option value="all">Any</option>
            {EPISODES.map((episode) => (
              <option key={episode.id} value={episode.id}>
                {episode.id}
              </option>
            ))}
          </select>
        </label>
      </search>
      <p role="status" className={styles.count}>
        {results.length > 0
          ? plural(results.length, 'word')
          : 'No words match. Try a shorter search or clear the filters.'}
      </p>
      {results.length > 0 && <WordList words={results} showEpisode />}
    </>
  );
}
