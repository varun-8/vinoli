import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { addDaysStr, localDateOf, localDateTimeToUtc } from '../../vedic/ephemeris';
import { localDateStr } from './meta';

/** Today's date string that rolls over at local midnight and re-checks whenever the app returns to the foreground. */
const dateFor = (date: Date, zone?: string) => zone ? localDateOf(date, zone) : localDateStr(date);

export function useToday(timezone?: string): string {
  const [today, setToday] = useState(() => dateFor(new Date(), timezone));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => setToday(dateFor(new Date(), timezone));
    const schedule = () => {
      if (timer) clearTimeout(timer);
      const n = new Date();
      const midnight = timezone
        ? localDateTimeToUtc(addDaysStr(dateFor(n, timezone), 1), '00:00', timezone).getTime() + 2_000
        : new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2).getTime();
      const ms = Math.max(1_000, midnight - n.getTime());
      timer = setTimeout(() => {
        sync();
        schedule();
      }, ms);
    };
    sync();
    schedule();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        sync();
        schedule();
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [timezone]);
  return today;
}
