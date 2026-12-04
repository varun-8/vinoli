import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { localDateStr } from './meta';

/** Today's date string that rolls over at local midnight and re-checks whenever the app returns to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(() => localDateStr(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => setToday(localDateStr(new Date()));
    const schedule = () => {
      if (timer) clearTimeout(timer);
      const n = new Date();
      const ms = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2).getTime() - n.getTime();
      timer = setTimeout(() => {
        sync();
        schedule();
      }, ms);
    };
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
  }, []);
  return today;
}
