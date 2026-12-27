import { useEffect, useState } from 'react';
import { calendarMarriageMuhurtham } from './marriageMuhurtham';

export function useMonthMuhurtham(dates: readonly string[], lat: number, lng: number, timezone: string, enabled: boolean) {
  const [result, setResult] = useState<{ dates: readonly string[]; location: string; favourable: Set<string>; failed: boolean } | null>(null);
  const location = `${lat}:${lng}:${timezone}`;
  const current = result?.dates === dates && result.location === location ? result : null;
  useEffect(() => {
    if (!enabled || !dates.length || current) return;
    let index = 0;
    let failed = false;
    const favourable = new Set<string>();
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const stop = Math.min(index + 3, dates.length);
      for (; index < stop; index++) {
        const date = dates[index];
        try {
          if (calendarMarriageMuhurtham(date, lat, lng, timezone).favourable) favourable.add(date);
        } catch { failed = true; }
      }
      if (index < dates.length) timer = setTimeout(step, 16);
      else setResult({ dates, location, favourable, failed });
    };
    timer = setTimeout(step, 16);
    return () => clearTimeout(timer);
  }, [current, dates, enabled, lat, lng, location, timezone]);
  return enabled ? current : null;
}
