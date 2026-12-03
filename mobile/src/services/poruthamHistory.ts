import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BirthInput } from '../vedic/chart';

const KEY = 'vinnoli_porutham_history';
const MAX = 30;

export interface MatchRecord {
  id: string;
  savedAt: number;
  bride: BirthInput;
  groom: BirthInput;
  totalScore: number;
  verdictEn: string;
  verdictTa: string;
  isMatched: boolean;
}

const sameCouple = (a: MatchRecord, b: MatchRecord) =>
  [a.bride, a.groom].every((p, i) => {
    const q = i === 0 ? b.bride : b.groom;
    return p.name === q.name && p.date === q.date && p.time === q.time && p.place === q.place;
  });

export async function loadMatchHistory(): Promise<MatchRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as MatchRecord[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Saves a match (replacing an identical earlier one) and returns the new list, newest first. */
export async function saveMatch(input: Omit<MatchRecord, 'id' | 'savedAt'>): Promise<MatchRecord[]> {
  const now = Date.now();
  const rec: MatchRecord = { ...input, id: String(now), savedAt: now };
  const list = (await loadMatchHistory()).filter((r) => !sameCouple(r, rec));
  const next = [rec, ...list].slice(0, MAX);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function deleteMatch(id: string): Promise<MatchRecord[]> {
  const next = (await loadMatchHistory()).filter((r) => r.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}
