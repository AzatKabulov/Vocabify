import { usePageTitle } from '../hooks/usePageTitle';
import { link } from '../lib/routes';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <>
      <h1>The one where the page is missing</h1>
      <p style={{ marginBlock: '1rem' }}>There’s nothing at this address.</p>
      <a className="button" href={link.home}>
        See all episodes
      </a>
    </>
  );
}
