import { fetchWithTimeout } from './http';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Font from 'expo-font';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export const RESOURCES_MANIFEST_URL =
  'https://raw.githubusercontent.com/varun-8/vinoli/main/resources/manifest.json';

const STORAGE_KEY = 'vinnoli.resources.v1';
const MANIFEST_MAX_AGE = 24 * 60 * 60 * 1000;

export interface ResourceEntry {
  key: string;
  type: 'font' | 'image' | 'data';
  path: string;
  bytes: number;
}

export interface ResourceManifest {
  version: string;
  baseUrl: string;
  resources: ResourceEntry[];
}

export interface InstalledResourceState {
  version: string;
  installedAt: string;
  checkedAt?: string;
  totalBytes: number;
  uris: Record<string, string>;
}

export type ResourcePhase = 'idle' | 'checking' | 'downloading' | 'ready' | 'offline';

export interface ResourceProgress {
  phase: ResourcePhase;
  completed: number;
  total: number;
  version: string | null;
  totalBytes: number;
  error?: string;
}

let fontsLoadedFlag = false;
let cachedUris: Record<string, string> = {};
const listeners = new Set<(ready: boolean) => void>();

export function areCustomFontsReady(): boolean {
  return fontsLoadedFlag;
}

export function subscribeFontsReady(fn: (ready: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function markFontsReady(ready: boolean) {
  if (fontsLoadedFlag === ready) return;
  fontsLoadedFlag = ready;
  listeners.forEach((fn) => fn(ready));
}

export function getCachedResourceUri(key: string): string | null {
  return cachedUris[key] ?? null;
}

function hasInstalledResources(uris: Record<string, string>) {
  const values = Object.values(uris);
  try {
    return values.length > 0 && values.every(uri => new File(uri).exists);
  } catch {
    return false;
  }
}

function getResourceDir(): Directory {
  return new Directory(Paths.document, 'vinnoli-resources');
}

async function readSavedState(): Promise<InstalledResourceState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as InstalledResourceState) : null;
  } catch {
    return null;
  }
}

async function registerFontsFromUris(uris: Record<string, string>): Promise<void> {
  const fontMap: Record<string, string> = {};
  for (const key of [
    'HindMadurai_400Regular',
    'HindMadurai_500Medium',
    'HindMadurai_600SemiBold',
    'HindMadurai_700Bold',
  ]) {
    if (uris[key]) fontMap[key] = uris[key];
  }
  if (Object.keys(fontMap).length === 0) return;
  await Font.loadAsync(fontMap);
  markFontsReady(true);
}

/**
 * Ensures post-install resources (fonts and optional media) are downloaded
 * and cached locally after app installation. Uses local cache when offline.
 */
export async function ensureResourcesInstalled(
  onProgress?: (p: ResourceProgress) => void,
  forceRefresh = false,
): Promise<ResourceProgress> {
  const emit = (p: ResourceProgress) => {
    onProgress?.(p);
    return p;
  };

  const saved = await readSavedState();
  if (saved) {
    cachedUris = saved.uris;
    try {
      await registerFontsFromUris(saved.uris);
    } catch {
      // Fall back to system font if cached font file is missing
    }
  }

  if (Platform.OS === 'web') {
    // On web, load fonts lazily from raw GitHub URLs without blocking startup
    try {
      const res = await fetchWithTimeout(RESOURCES_MANIFEST_URL, {}, 15000);
      if (res.ok) {
        const manifest = (await res.json()) as ResourceManifest;
        const uris: Record<string, string> = {};
        for (const item of manifest.resources) {
          uris[item.key] = `${manifest.baseUrl}/${item.path}`;
        }
        cachedUris = uris;
        await registerFontsFromUris(uris);
        return emit({
          phase: 'ready',
          completed: manifest.resources.length,
          total: manifest.resources.length,
          version: manifest.version,
          totalBytes: manifest.resources.reduce((a, b) => a + b.bytes, 0),
        });
      }
    } catch {
      // Ignore on offline web
    }
    return emit({
      phase: saved ? 'ready' : 'offline',
      completed: 0,
      total: 0,
      version: saved?.version ?? null,
      totalBytes: saved?.totalBytes ?? 0,
    });
  }

  const checkedAt = saved?.checkedAt ? Date.parse(saved.checkedAt) : NaN;
  const elapsed = Date.now() - checkedAt;
  if (!forceRefresh && saved && elapsed >= 0 && elapsed < MANIFEST_MAX_AGE &&
    hasInstalledResources(saved.uris)) {
    const installed = Object.keys(saved.uris).length;
    return emit({ phase: 'ready', completed: installed, total: installed, version: saved.version, totalBytes: saved.totalBytes });
  }

  emit({
    phase: 'checking',
    completed: 0,
    total: 0,
    version: saved?.version ?? null,
    totalBytes: saved?.totalBytes ?? 0,
  });

  try {
    const res = await fetchWithTimeout(RESOURCES_MANIFEST_URL, {}, 15000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = (await res.json()) as ResourceManifest;

    const dir = getResourceDir();
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });

    // Check if already installed at this version and files exist on disk
    if (!forceRefresh && saved && saved.version === manifest.version) {
      const allPresent = manifest.resources.every((item) => {
        const uri = saved.uris[item.key];
        if (!uri) return false;
        const f = new File(uri);
        return f.exists;
      });
      if (allPresent) {
        cachedUris = saved.uris;
        if (!areCustomFontsReady()) await registerFontsFromUris(saved.uris);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, checkedAt: new Date().toISOString() })).catch(() => {});
        return emit({
          phase: 'ready',
          completed: manifest.resources.length,
          total: manifest.resources.length,
          version: manifest.version,
          totalBytes: saved.totalBytes,
        });
      }
    }

    const total = manifest.resources.length;
    const uris: Record<string, string> = {};
    let totalBytes = 0;

    for (let i = 0; i < total; i++) {
      const item = manifest.resources[i];
      emit({
        phase: 'downloading',
        completed: i,
        total,
        version: manifest.version,
        totalBytes,
      });

      const fileName = item.path.split('/').pop() || `${item.key}.bin`;
      const target = new File(dir, fileName);
      const downloaded = await File.downloadFileAsync(
        `${manifest.baseUrl}/${item.path}`,
        target,
        { idempotent: true },
      );
      uris[item.key] = downloaded.uri;
      totalBytes += item.bytes;
    }

    const nextState: InstalledResourceState = {
      version: manifest.version,
      installedAt: new Date().toISOString(),
      checkedAt: new Date().toISOString(),
      totalBytes,
      uris,
    };
    cachedUris = uris;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    await registerFontsFromUris(uris);

    return emit({
      phase: 'ready',
      completed: total,
      total,
      version: manifest.version,
      totalBytes,
    });
  } catch (err) {
    return emit({
      phase: saved ? 'ready' : 'offline',
      completed: 0,
      total: 0,
      version: saved?.version ?? null,
      totalBytes: saved?.totalBytes ?? 0,
      error: err instanceof Error ? err.message : 'Download failed',
    });
  }
}

export async function getResourceStatus(): Promise<InstalledResourceState | null> {
  return readSavedState();
}

export async function clearResourceCache(): Promise<void> {
  cachedUris = {};
  markFontsReady(false);
  await AsyncStorage.removeItem(STORAGE_KEY);
  if (Platform.OS !== 'web') {
    const dir = getResourceDir();
    if (dir.exists) dir.delete();
  }
}
