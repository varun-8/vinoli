import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FullChartResult } from '../vedic/chart';
import { computeDailyShield } from '../vedic/dailyShield';
import { addDaysStr, localDateOf, localDateTimeToUtc } from '../vedic/ephemeris';

const KEY = 'vinnoli_shield_settings';
const DAYS_AHEAD = 14;

export interface ShieldSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}
export const DEFAULT_SHIELD: ShieldSettings = { enabled: false, hour: 6, minute: 30 };
export const SHIELD_TIMES: { hour: number; minute: number }[] = [
  { hour: 5, minute: 30 },
  { hour: 6, minute: 0 },
  { hour: 6, minute: 30 },
  { hour: 7, minute: 0 },
  { hour: 7, minute: 30 },
  { hour: 8, minute: 0 },
];

let shieldCache: ShieldSettings | null = null;

export function useShieldSettings() {
  const [settings, setSettings] = useState<ShieldSettings>(shieldCache ?? DEFAULT_SHIELD);
  const [loaded, setLoaded] = useState(shieldCache !== null);
  useEffect(() => {
    if (shieldCache) return;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setSettings((shieldCache = { ...DEFAULT_SHIELD, ...JSON.parse(raw) }));
        else shieldCache = DEFAULT_SHIELD;
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const update = useCallback((patch: Partial<ShieldSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      shieldCache = next;
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  return { settings, loaded, update };
}

type Notifications = typeof import('expo-notifications');

/** The native module may be missing in an older build; never let that break the app. */
async function loadNotifications(): Promise<Notifications | null> {
  if (Platform.OS === 'web') return null;
  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}

/** Asks for permission; returns 'granted', 'denied' or 'unavailable' (older build without the native module). */
export async function requestShieldPermission(): Promise<'granted' | 'denied' | 'unavailable'> {
  const N = await loadNotifications();
  if (!N) return 'unavailable';
  try {
    const cur = await N.getPermissionsAsync();
    if (cur.granted) return 'granted';
    const req = await N.requestPermissionsAsync();
    return req.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

/**
 * Replaces every scheduled shield alert with the next two weeks of days that actually matter
 * (Chandrashtamam, a poor Tara, or a very favourable Tara). Quiet days get no notification.
 */
export async function scheduleShieldAlerts(chart: FullChartResult, timezone: string, lang: 'ta' | 'en', s: ShieldSettings): Promise<number> {
  const N = await loadNotifications();
  if (!N) return 0;
  try {
    const existing = await N.getAllScheduledNotificationsAsync();
    for (const request of existing) {
      if (request.identifier.startsWith('shield-') || /^(🛡️ |✨ )/.test(request.content.title ?? '')) {
        await N.cancelScheduledNotificationAsync(request.identifier);
      }
    }
    if (!s.enabled) return 0;
    const perm = await N.getPermissionsAsync();
    if (!perm.granted) return 0;
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('shield', { name: 'Daily shield', importance: N.AndroidImportance.DEFAULT });
    }
    const today = localDateOf(new Date(), timezone);
    const hh = String(s.hour).padStart(2, '0');
    const mm = String(s.minute).padStart(2, '0');
    let count = 0;
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const ds = addDaysStr(today, i);
      const at = localDateTimeToUtc(ds, `${hh}:${mm}`, timezone);
      if (at.getTime() <= Date.now() + 30000) continue;
      const sh = computeDailyShield(chart, ds, timezone);
      if (sh.level === 'none') continue;
      const ta = lang === 'ta';
      const when = (ta ? sh.windowsTa : sh.windowsEn).join(' · ');
      await N.scheduleNotificationAsync({
        identifier: `shield-${ds}`,
        content: {
          title: `${sh.level === 'alert' ? '🛡️ ' : '✨ '}${ta ? sh.titleTa : sh.titleEn}`,
          body: `${ta ? sh.bodyTa : sh.bodyEn}${when ? `\n${when}` : ''}`,
          sound: false,
        },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at, ...(Platform.OS === 'android' ? { channelId: 'shield' } : {}) } as never,
      });
      count++;
    }
    return count;
  } catch {
    return 0;
  }
}
