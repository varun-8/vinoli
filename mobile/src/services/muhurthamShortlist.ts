import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppLocation } from '../context/AppContext';
import type { MuhurthamActivity, MuhurthamDay } from '../vedic/muhurtham';

const KEY = 'vinnoli_muhurtham_shortlist';

export type ShortlistedMuhurtham = {
  id: string;
  activity: MuhurthamActivity;
  day: MuhurthamDay;
  location: AppLocation;
  profileName?: string;
};

export function shortlistId(day: string, activity: MuhurthamActivity, location: AppLocation, profileId?: string) {
  return JSON.stringify([day, activity, location.lat, location.lng, location.timezone, profileId ?? null]);
}

let state: { entries: ShortlistedMuhurtham[]; status: 'loading' | 'ready' | 'error'; saving: boolean } = {
  entries: [], status: 'loading', saving: false,
};
const listeners = new Set<() => void>();
let load: Promise<void> | undefined;

function publish(next: Partial<typeof state>) {
  state = { ...state, ...next };
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function readShortlist() {
  load ??= (async () => {
    publish({ status: 'loading' });
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const entries = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(entries)) throw new Error('Invalid shortlist');
      publish({ entries, status: 'ready' });
    } catch {
      publish({ status: 'error' });
    } finally {
      load = undefined;
    }
  })();
  return load;
}

async function toggleShortlist(entry: ShortlistedMuhurtham) {
  if (state.status !== 'ready' || state.saving) return;
  const exists = state.entries.some(item => item.id === entry.id);
  const entries = exists ? state.entries.filter(item => item.id !== entry.id) : [...state.entries, entry];
  publish({ saving: true });
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(entries));
    publish({ entries });
  } finally {
    publish({ saving: false });
  }
}

const snapshot = () => state;

export function useMuhurthamShortlist() {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (state.status === 'loading') void readShortlist();
  }, []);
  return { ...current, reload: readShortlist, toggle: toggleShortlist };
}
