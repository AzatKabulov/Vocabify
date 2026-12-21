import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

/** The inline script in index.html sets the starting theme before first paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('vocabify:theme', next);
    } catch {
      // Storage is blocked; the choice lasts until the tab closes.
    }
  };

  return { theme, toggleTheme };
}
