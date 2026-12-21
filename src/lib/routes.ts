export const MODES = ['flashcards', 'quiz', 'fill', 'match'] as const;
export type Mode = (typeof MODES)[number];

export type Route =
  | { page: 'home' }
  | { page: 'episode'; episodeId: string }
  /** `deck` is an episode id, or "due" for today's reviews. */
  | { page: 'study'; deck: string; mode: Mode }
  | { page: 'words' }
  | { page: 'progress' }
  | { page: 'not-found' };

const isMode = (value: string | undefined): value is Mode => MODES.includes(value as Mode);

export function parseRoute(hash: string): Route {
  const [page, id, mode, ...rest] = hash.replace(/^#?\/?/, '').split('/');
  if (rest.length > 0) return { page: 'not-found' };
  if (!page) return { page: 'home' };
  if (page === 'study' && id && isMode(mode)) return { page: 'study', deck: id, mode };
  if (page === 'episode' && id && !mode) return { page: 'episode', episodeId: id };
  if ((page === 'words' || page === 'progress') && !id) return { page };
  return { page: 'not-found' };
}

export const link = {
  home: '#/',
  words: '#/words',
  progress: '#/progress',
  episode: (episodeId: string) => `#/episode/${episodeId}`,
  study: (deck: string, mode: Mode) => `#/study/${deck}/${mode}`,
};
