import { fromDayKey, type DayKey } from './dates';

/** The same word all day for everyone. The stride keeps neighbouring days in different episodes. */
export function wordOfTheDay<T>(words: readonly T[], on: DayKey): T {
  const date = fromDayKey(on);
  const dayNumber = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return words[(dayNumber * 97) % words.length]!;
}
