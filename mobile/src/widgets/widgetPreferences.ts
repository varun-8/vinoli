import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CalendarWidgetMode } from './calendarData';

const KEY = 'vinnoli_calendar_widget_mode';
export const DEFAULT_WIDGET_MODE: CalendarWidgetMode = 'panchangam';
let mode: CalendarWidgetMode | null = null;
let pending: Promise<void> | undefined;
const listeners = new Set<() => void>();

function setMode(next: CalendarWidgetMode) {
  mode = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const snapshot = () => mode;

export async function saveWidgetMode(next: CalendarWidgetMode) {
  await AsyncStorage.setItem(KEY, next);
  setMode(next);
}

export function useCalendarWidgetMode() {
  const selected = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (mode !== null) return;
    pending ??= AsyncStorage.getItem(KEY).then(
      value => setMode(value === 'date' || value === 'muhurtham' ? value : DEFAULT_WIDGET_MODE),
      () => setMode(DEFAULT_WIDGET_MODE),
    );
  }, []);
  return selected;
}
