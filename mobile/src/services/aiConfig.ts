import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export type AiProvider = 'anthropic' | 'openai' | 'custom';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  /** Base URL of an OpenAI-compatible endpoint (used by 'openai' and 'custom'). */
  endpoint: string;
  /** Show and use the in-app assistant without a key; replies are a built-in sample, nothing is sent. */
  testMode: boolean;
}

export const PROVIDER_DEFAULTS: Record<AiProvider, { model: string; endpoint: string; label: string }> = {
  anthropic: { model: 'claude-sonnet-5-5', endpoint: 'https://api.anthropic.com/v1', label: 'Claude' },
  openai: { model: 'gpt-4o-mini', endpoint: 'https://api.openai.com/v1', label: 'OpenAI' },
  custom: { model: '', endpoint: '', label: 'Custom endpoint' },
};

export const EMPTY_AI_CONFIG: AiConfig = { provider: 'anthropic', apiKey: '', model: '', endpoint: '', testMode: false };

const KEY_SECRET = 'vinnoli_ai_key';
const KEY_META = 'vinnoli_ai_meta';

/** The API key lives in the device keystore; the non-secret settings live in AsyncStorage. */
let cached: AiConfig | null = null;
let inflight: Promise<AiConfig> | null = null;

/** Read once per session (keystore + storage), then served from memory; saving keeps it current. */
export function loadAiConfig(): Promise<AiConfig> {
  if (cached) return Promise.resolve(cached);
  inflight ??= readAiConfig().then((c) => {
    cached = c;
    inflight = null;
    return c;
  });
  return inflight;
}

async function readAiConfig(): Promise<AiConfig> {
  try {
    const [apiKey, meta] = await Promise.all([
      SecureStore.isAvailableAsync().then(available => available ? SecureStore.getItemAsync(KEY_SECRET) : null).catch(() => null),
      AsyncStorage.getItem(KEY_META),
    ]);
    const m = meta ? (JSON.parse(meta) as Partial<AiConfig>) : {};
    return { ...EMPTY_AI_CONFIG, ...m, apiKey: apiKey ?? '' };
  } catch {
    return EMPTY_AI_CONFIG;
  }
}

export async function saveAiConfig(c: AiConfig): Promise<void> {
  const { apiKey, ...meta } = c;
  await AsyncStorage.setItem(KEY_META, JSON.stringify(meta));
  // Browsers keep the API key in memory for this tab; provider preferences can still persist.
  if (await SecureStore.isAvailableAsync()) {
    if (apiKey.trim()) await SecureStore.setItemAsync(KEY_SECRET, apiKey.trim());
    else await SecureStore.deleteItemAsync(KEY_SECRET);
  }
  cached = c;
}

/** A custom endpoint may be open (no key); the hosted providers need one. */
export const isAiReady = (c: AiConfig) => (c.provider === 'custom' ? c.endpoint.trim().length > 0 : c.apiKey.trim().length > 0);

/** The in-app assistant is available with a key, or in testing mode. */
export const isAiEnabled = (c: AiConfig) => isAiReady(c) || c.testMode;

export function useAiConfig() {
  const [config, setConfig] = useState<AiConfig>(cached ?? EMPTY_AI_CONFIG);
  const [loaded, setLoaded] = useState(cached !== null);
  useEffect(() => {
    let alive = true;
    void loadAiConfig().then((c) => {
      if (alive) {
        setConfig(c);
        setLoaded(true);
      }
    });
    return () => {
      alive = false;
    };
  }, []);
  const save = useCallback(async (c: AiConfig) => {
    await saveAiConfig(c);
    setConfig(c);
  }, []);
  return { config, loaded, save };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const trimSlash = (s: string) => s.trim().replace(/\/+$/, '');

/** One non-streaming chat completion against the configured provider. Throws an Error with a readable message. */
export async function askAi(config: AiConfig, system: string, turns: ChatTurn[], signal?: AbortSignal, maxOutputTokens = 2048): Promise<string> {
  const def = PROVIDER_DEFAULTS[config.provider];
  const model = config.model.trim() || def.model;
  const base = trimSlash(config.endpoint || def.endpoint);
  const isClaude = config.provider === 'anthropic';
  const url = isClaude ? `${base}/messages` : base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (isClaude) {
    headers['x-api-key'] = config.apiKey.trim();
    headers['anthropic-version'] = '2023-06-01';
  } else if (config.apiKey.trim()) headers.authorization = `Bearer ${config.apiKey.trim()}`;

  const body = isClaude
    ? { model, max_tokens: maxOutputTokens, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: turns }
    : { model, messages: [{ role: 'system', content: system }, ...turns] };

  // Own controller so a stalled request times out, while a caller abort (Stop / new chat) is still told apart.
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 90000);
  const onAbort = () => ctl.abort();
  if (signal?.aborted) ctl.abort();
  signal?.addEventListener('abort', onAbort);
  let res: Response;
  let raw: string;
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal });
    raw = await res.text();
  } catch {
    if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    throw new Error(ctl.signal.aborted ? 'The AI took too long to answer. Please try again.' : 'Network error — check your connection and endpoint address.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
  let json: any = null;
  try {
    json = JSON.parse(raw);
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    const msg = json?.error?.message || json?.message || raw.slice(0, 160);
    if (res.status === 401 || res.status === 403) throw new Error(`The key was rejected (${res.status}). ${msg}`);
    throw new Error(`${res.status}: ${msg}`);
  }
  const text = isClaude
    ? (json?.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n')
    : json?.choices?.[0]?.message?.content;
  if (!text) throw new Error('The endpoint replied without any text.');
  return String(text).trim();
}
