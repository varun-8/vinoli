import AsyncStorage from '@react-native-async-storage/async-storage';

/** Backup of everything the user created on this device (profiles, settings, history, journal). The AI key is never included. */
export const BACKUP_APP = 'vinnoli-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 24 * 1024 * 1024;
/** Rebuildable caches are not worth backing up. */
const SKIP = new Set(['vinnoli_holidays_v1', 'vinnoli.resources.v1', 'vinnoli_device_lock', 'vinnoli_ai_key']);

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

/** The slice of AsyncStorage the backup needs; injectable so it can be tested without a device. */
export interface KV {
  getAllKeys(): Promise<readonly string[]>;
  multiGet(keys: readonly string[]): Promise<readonly (readonly [string, string | null])[]>;
  multiSet(pairs: [string, string][]): Promise<void>;
}

const isBackupKey = (k: string) => (k.startsWith('vinnoli_') || k.startsWith('vinnoli.')) && !SKIP.has(k);

export async function buildBackup(store: KV = AsyncStorage, now = new Date()): Promise<BackupFile> {
  const keys = (await store.getAllKeys()).filter(isBackupKey).sort();
  const pairs = await store.multiGet(keys);
  const data: Record<string, string> = {};
  pairs.forEach(([k, v]) => {
    if (typeof v === 'string') data[k] = v;
  });
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

export type ParseResult = { ok: true; backup: BackupFile; keys: number; profiles: number } | { ok: false; reason: 'empty' | 'notjson' | 'notbackup' | 'newer' | 'nodata' };

export function parseBackup(text: string): ParseResult {
  const raw = text.trim();
  if (!raw) return { ok: false, reason: 'empty' };
  let j: unknown;
  try {
    j = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'notjson' };
  }
  const o = j as Partial<BackupFile> | null;
  if (!o || typeof o !== 'object' || o.app !== BACKUP_APP || !o.data || typeof o.data !== 'object') return { ok: false, reason: 'notbackup' };
  if (typeof o.version !== 'number' || o.version > BACKUP_VERSION) return { ok: false, reason: 'newer' };
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.data)) if (typeof v === 'string' && isBackupKey(k)) data[k] = v;
  const keys = Object.keys(data).length;
  if (!keys) return { ok: false, reason: 'nodata' };
  let profiles = 0;
  try {
    const p = JSON.parse(data.vinnoli_profiles ?? '[]');
    profiles = Array.isArray(p) ? p.length : 0;
  } catch {
    profiles = 0;
  }
  return { ok: true, backup: { app: BACKUP_APP, version: o.version, exportedAt: String(o.exportedAt ?? ''), data }, keys, profiles };
}

/** Writes the backup over the matching keys (other keys are left alone). */
export async function restoreBackup(backup: BackupFile, store: KV = AsyncStorage): Promise<number> {
  const pairs = Object.entries(backup.data).filter(([key]) => isBackupKey(key));
  await store.multiSet(pairs);
  return pairs.length;
}

export const backupFileName = (d = new Date()) => `vinnoli-backup-${d.toISOString().slice(0, 10)}.json`;
