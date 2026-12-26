import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThreadSnapshot } from '../components/ai/useAiThread';

export interface Conversation extends ThreadSnapshot {
  id: string;
  updated: number;
  sample: boolean;
}

const prefix = (profileId: string) => `vinnoli_ai_thread_${encodeURIComponent(profileId)}:`;
let pending: Promise<unknown> = Promise.resolve();

function write(operation: () => Promise<void>) {
  const result = pending.catch(() => {}).then(operation);
  pending = result;
  return result;
}

function decode(value: string | null): Conversation | null {
  try {
    const row = value ? JSON.parse(value) : null;
    if (typeof row?.id !== 'string' || typeof row.context !== 'string' || typeof row.title !== 'string' ||
      !Number.isFinite(row.updated) || typeof row.sample !== 'boolean' || typeof row.allowTiming !== 'boolean' ||
      !Array.isArray(row.turns) || !row.turns.length || !row.turns.every((turn: { role?: unknown; content?: unknown; label?: unknown } | null) =>
        turn && (turn.role === 'user' || turn.role === 'assistant') && typeof turn.content === 'string' &&
        (turn.label === undefined || typeof turn.label === 'string'))) return null;
    return row;
  } catch {
    return null;
  }
}

export async function readConversations(profileId: string) {
  await pending.catch(() => {});
  const start = prefix(profileId);
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(start));
  if (!keys.length) return [];
  const rows = await AsyncStorage.multiGet(keys);
  return rows.flatMap(([key, value]) => {
    const record = decode(value);
    return record && key === start + record.id ? [record] : [];
  }).sort((a, b) => b.updated - a.updated);
}

export function saveConversation(profileId: string, record: Conversation) {
  return write(() => AsyncStorage.setItem(prefix(profileId) + record.id, JSON.stringify(record)));
}

export function deleteConversation(profileId: string, id: string) {
  return write(() => AsyncStorage.removeItem(prefix(profileId) + id));
}
