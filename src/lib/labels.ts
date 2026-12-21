import { fromDayKey, addDays, type DayKey } from './dates';
import type { Mode } from './routes';
import type { Status } from './srs';

export const STATUS_LABELS: Record<Status, string> = {
  new: 'New',
  learning: 'Learning',
  reviewing: 'Reviewing',
  mastered: 'Mastered',
};

export const MODE_LABELS: Record<Mode, { name: string; description: string }> = {
  flashcards: {
    name: 'Flashcards',
    description: 'Open the door, then say how well you knew it.',
  },
  quiz: { name: 'Quiz', description: 'Pick the right meaning out of four.' },
  fill: { name: 'Fill in the blank', description: 'Type the missing words from memory.' },
  match: { name: 'Match', description: 'Pair expressions with their meanings.' },
};

export function plural(count: number, singular: string, many = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : many}`;
}

/** "today", "tomorrow", "on Thursday", "in 12 days" */
export function describeDay(day: DayKey, today: DayKey): string {
  if (day <= today) return 'today';
  if (day === addDays(today, 1)) return 'tomorrow';
  if (day < addDays(today, 7)) {
    return `on ${fromDayKey(day).toLocaleDateString('en-US', { weekday: 'long' })}`;
  }
  const days = Math.round((fromDayKey(day).getTime() - fromDayKey(today).getTime()) / 86_400_000);
  return `in ${days} days`;
}
