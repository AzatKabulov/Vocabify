import { addDays, fromDayKey, type DayKey } from '../lib/dates';
import { plural } from '../lib/labels';
import styles from './ActivityCalendar.module.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function level(count: number): number {
  if (count === 0) return 0;
  if (count < 10) return 1;
  if (count < 25) return 2;
  return 3;
}

interface ActivityCalendarProps {
  activity: Record<DayKey, number>;
  today: DayKey;
  weeks: number;
}

/** Answers per day, one column per week. A real table, so screen readers can walk through it. */
export function ActivityCalendar({ activity, today, weeks }: ActivityCalendarProps) {
  const weekday = (fromDayKey(today).getDay() + 6) % 7;
  const firstMonday = addDays(today, -weekday - (weeks - 1) * 7);

  return (
    <div>
      <table className={styles.calendar}>
        <caption className="visually-hidden">Answers per day over the last {weeks} weeks</caption>
        <tbody>
          {WEEKDAYS.map((name, row) => (
            <tr key={name}>
              <th scope="row">
                <span className={row % 2 === 0 ? undefined : 'visually-hidden'}>{name}</span>
              </th>
              {Array.from({ length: weeks }, (_, week) => {
                const day = addDays(firstMonday, week * 7 + row);
                if (day > today) return <td key={day} />;
                const count = activity[day] ?? 0;
                const date = fromDayKey(day).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });
                const label = `${date}: ${plural(count, 'answer')}`;
                return (
                  <td key={day} data-level={level(count)} data-label={label}>
                    <span className="visually-hidden">{label}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.key}>
        Answers a day: <i data-level={0} /> none <i data-level={1} /> 1–9 <i data-level={2} /> 10–24{' '}
        <i data-level={3} /> 25 or more
      </p>
    </div>
  );
}
