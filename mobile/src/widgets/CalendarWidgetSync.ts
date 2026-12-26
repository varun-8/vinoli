import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useVinnoli } from '../context/AppContext';
import { localDateOf } from '../vedic/ephemeris';
import { calendarWidgetTimeline } from './calendarData';

export function CalendarWidgetSync() {
  const { location, ready, onboarded } = useVinnoli();
  useEffect(() => {
    if (!ready || !onboarded || Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
      (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;

    let disposed = false;
    let lastUpdated = '';
    let scheduled: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(scheduled);
      if (AppState.currentState === 'background') return;
      const now = new Date();
      const day = localDateOf(now, location.timezone);
      if (day === lastUpdated) return;
      scheduled = setTimeout(async () => {
        try {
          if (Platform.OS === 'ios') {
            const { default: widget } = await import('./CalendarIOS');
            if (disposed) return;
            widget.updateTimeline(calendarWidgetTimeline(now, location, 14));
          } else {
            const { default: widget } = await import('./CalendarAndroid');
            if (disposed) return;
            widget.updateSnapshot(calendarWidgetTimeline(now, location, 1)[0].props);
          }
          lastUpdated = day;
        } catch {
          // A widget refresh failure must not interrupt the app.
        }
      }, 750);
    };
    sync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
    });
    const timer = setInterval(sync, 60_000);
    return () => {
      disposed = true;
      subscription.remove();
      clearInterval(timer);
      clearTimeout(scheduled);
    };
  }, [location, onboarded, ready]);
  return null;
}
