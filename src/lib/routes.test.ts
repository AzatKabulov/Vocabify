import { describe, expect, it } from 'vitest';
import { link, parseRoute } from './routes';

describe('parseRoute', () => {
  it('reads back every link the app creates', () => {
    expect(parseRoute('')).toEqual({ page: 'home' });
    expect(parseRoute(link.home)).toEqual({ page: 'home' });
    expect(parseRoute(link.words)).toEqual({ page: 'words' });
    expect(parseRoute(link.progress)).toEqual({ page: 'progress' });
    expect(parseRoute(link.episode('S1E1'))).toEqual({ page: 'episode', episodeId: 'S1E1' });
    expect(parseRoute(link.study('due', 'fill'))).toEqual({
      page: 'study',
      deck: 'due',
      mode: 'fill',
    });
  });

  it.each(['#/nope', '#/study/S1E1', '#/study/S1E1/karaoke', '#/words/extra', '#/a/b/c/d'])(
    'does not recognise %s',
    (hash) => {
      expect(parseRoute(hash)).toEqual({ page: 'not-found' });
    },
  );
});
