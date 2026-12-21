/**
 * Calendar day in the learner's own time zone, as `YYYY-MM-DD`.
 *
 * Scheduling works in whole days: a word reviewed at 11pm should be due the next
 * morning, not at 11pm again. The format also sorts correctly as a plain string.
 */
export type DayKey = string;

export function toDayKey(date: Date): DayKey {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDayKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

export function today(): DayKey {
  return toDayKey(new Date());
}

/** Goes through the Date constructor rather than adding 24h, so clock changes can't skip a day. */
export function addDays(key: DayKey, days: number): DayKey {
  const date = fromDayKey(key);
  return toDayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function isDayKey(value: unknown): value is DayKey {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    toDayKey(fromDayKey(value)) === value
  );
}
