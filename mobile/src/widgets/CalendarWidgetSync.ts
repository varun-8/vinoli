import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useVinnoli, type AppLocation } from '../context/AppContext';
import { localDateOf } from '../vedic/ephemeris';
import { calendarWidgetTimeline } from './calendarData';

export const calendarWidgetAvailable = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  (Platform.OS === 'ios' || Platform.OS === 'android');

export async function refreshCalendarWidget(location: AppLocation, isCurrent = () => true) {
  if (!calendarWidgetAvailable) return;
  if (Platform.OS === 'ios') {
    const { default: widget } = await import('./CalendarIOS');
    if (isCurrent()) widget.updateTimeline(calendarWidgetTimeline(new Date(), location, 14));
  } else {
    const { default: widget } = await import('./CalendarAndroid');
    if (isCurrent()) widget.updateSnapshot(calendarWidgetTimeline(new Date(), location, 1)[0].props);
  }
}

export function CalendarWidgetSync() {
  const { location, ready, onboarded } = useVinnoli();
  useEffect(() => {
    if (!ready || !onboarded || !calendarWidgetAvailable) return;

    let disposed = false;
    let lastUpdated = '';
    let scheduled: ReturnType<typeof setTimeout>;
    const sync = () => {
      clearTimeout(scheduled);
      if (AppState.currentState && AppState.currentState !== 'active') return;
      const now = new Date();
      const day = localDateOf(now, location.timezone);
      if (day === lastUpdated) return;
      scheduled = setTimeout(async () => {
        try {
          await refreshCalendarWidget(location, () => !disposed);
          if (!disposed) lastUpdated = day;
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
