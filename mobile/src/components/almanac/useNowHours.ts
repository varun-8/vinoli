import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { nowHoursIn } from '../../vedic/nowStatus';

/** Hours since local midnight in `tz`, refreshed every 30 s and whenever the app returns to the foreground. */
export function useNowHours(tz: string, live = true): number {
  const [h, setH] = useState(() => nowHoursIn(tz));
  useEffect(() => {
    if (!live) return;
    const tick = () => setH(nowHoursIn(tz));
    tick();
    const id = setInterval(tick, 30000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && tick());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [tz, live]);
  return h;
}
