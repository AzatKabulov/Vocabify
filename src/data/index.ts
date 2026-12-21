import raw from './episodes.json';

export interface Word {
  /** `S1E1::Buzzer`. Saved progress is keyed by this, so renaming a term resets its history. */
  id: string;
  episodeId: string;
  term: string;
  definition: string;
  example: string;
  /** The exact form the term takes in `example`, e.g. "caught on" for "Catch on". */
  cloze: string;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  title: string;
  words: Word[];
}

export const EPISODES: Episode[] = raw.map((episode) => {
  const [season, number] = episode.id.slice(1).split('E').map(Number) as [number, number];
  return {
    ...episode,
    season,
    number,
    words: episode.words.map((word) => ({
      ...word,
      id: `${episode.id}::${word.term}`,
      episodeId: episode.id,
    })),
  };
});

export const WORDS: Word[] = EPISODES.flatMap((episode) => episode.words);

export const SEASONS: number[] = [...new Set(EPISODES.map((episode) => episode.season))];

export function findEpisode(id: string): Episode | undefined {
  return EPISODES.find((episode) => episode.id === id);
}
