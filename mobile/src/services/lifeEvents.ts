import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'vinnoli_life_events';

export type EventCategory = 'job' | 'move' | 'marriage' | 'child' | 'education' | 'health' | 'loss' | 'travel' | 'milestone' | 'other';
export type EventMood = 'good' | 'mixed' | 'hard';

export interface LifeEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: EventCategory;
  mood: EventMood;
  note?: string;
}

export const EVENT_CATEGORIES: { id: EventCategory; emoji: string; ta: string; en: string }[] = [
  { id: 'job', emoji: '💼', ta: 'வேலை', en: 'Job' },
  { id: 'move', emoji: '🏡', ta: 'இடமாற்றம்', en: 'Move' },
  { id: 'marriage', emoji: '💍', ta: 'திருமணம்', en: 'Marriage' },
  { id: 'child', emoji: '👶', ta: 'குழந்தை', en: 'Child' },
  { id: 'education', emoji: '🎓', ta: 'கல்வி', en: 'Education' },
  { id: 'health', emoji: '🩺', ta: 'உடல்நலம்', en: 'Health' },
  { id: 'loss', emoji: '🕊️', ta: 'இழப்பு', en: 'Loss' },
  { id: 'travel', emoji: '✈️', ta: 'பயணம்', en: 'Travel' },
  { id: 'milestone', emoji: '⭐', ta: 'சாதனை', en: 'Milestone' },
  { id: 'other', emoji: '✨', ta: 'மற்றவை', en: 'Other' },
];
export const MOODS: { id: EventMood; ta: string; en: string }[] = [
  { id: 'good', ta: 'நல்லது', en: 'Good' },
  { id: 'mixed', ta: 'கலப்பு', en: 'Mixed' },
  { id: 'hard', ta: 'கடினம்', en: 'Hard' },
];
export const categoryOf = (id: EventCategory) => EVENT_CATEGORIES.find((c) => c.id === id) ?? EVENT_CATEGORIES[EVENT_CATEGORIES.length - 1];

type Store = Record<string, LifeEvent[]>;

async function readAll(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' ? (v as Store) : {};
  } catch {
    return {};
  }
}

/** Life events for one chart (profile), kept on the device only. */
export function useLifeEvents(profileId: string) {
  const [events, setEvents] = useState<LifeEvent[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    readAll().then((s) => {
      if (!alive) return;
      setEvents(s[profileId] ?? []);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [profileId]);

  const persist = useCallback(
    async (next: LifeEvent[]) => {
      const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
      setEvents(sorted);
      const all = await readAll();
      all[profileId] = sorted;
      await AsyncStorage.setItem(KEY, JSON.stringify(all)).catch(() => {});
    },
    [profileId]
  );

  const save = useCallback(
    (e: Omit<LifeEvent, 'id'> & { id?: string }) => {
      const id = e.id ?? `${Date.now()}`;
      const rest = events.filter((x) => x.id !== id);
      return persist([...rest, { ...e, id }]);
    },
    [events, persist]
  );
  const remove = useCallback((id: string) => persist(events.filter((x) => x.id !== id)), [events, persist]);

  return { events, loaded, save, remove };
}
