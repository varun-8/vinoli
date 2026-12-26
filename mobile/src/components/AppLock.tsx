import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { LockKeyhole } from 'lucide-react-native';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useVinnoliAppearance } from '../context/AppContext';
import { Text } from './AppText';

const LOCK_KEY = 'vinnoli_device_lock';
const native = Platform.OS === 'ios' || Platform.OS === 'android';
const LockContext = createContext({ locked: false });

export function useAppLocked() {
  return useContext(LockContext).locked;
}

export function AppLock({ children }: { children: React.ReactNode }) {
  const { theme, t } = useVinnoliAppearance();
  const [enabled, setEnabled] = useState<boolean | null>(native ? null : false);
  const [unlocked, setUnlocked] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [status, setStatus] = useState<'retry' | 'storage' | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const locked = enabled === null || (enabled && (!unlocked || !foreground));

  async function read() {
    try {
      const value = await AsyncStorage.getItem(LOCK_KEY);
      setEnabled(value === 'on');
      setStatus(null);
    } catch {
      setStatus('storage');
    }
  }

  useEffect(() => {
    if (!native) return;
    void read();
    const sub = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state === 'background' && !pending.current) setUnlocked(false);
    });
    return () => sub.remove();
  }, []);

  async function authenticate() {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setStatus(null);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: t('விண்ணொளியைத் திறக்கவும்', 'Unlock Vinnoli'),
        biometricsSecurityLevel: 'strong',
      });
      if (result.success) return true;
      // An interrupted prompt must leave an enabled app locked.
      setStatus('retry');
    } catch {
      setStatus('retry');
    } finally {
      pending.current = false;
      setBusy(false);
    }
    return false;
  }

  async function toggle(value: boolean) {
    if (!await authenticate()) return;
    try {
      await AsyncStorage.setItem(LOCK_KEY, value ? 'on' : 'off');
      setUnlocked(AppState.currentState !== 'background');
      setEnabled(value);
    } catch {
      setStatus('storage');
    }
  }

  return (
    <LockContext.Provider value={{ locked }}>
      <LockSettingsContext.Provider value={{ enabled: !!enabled, busy, status, toggle }}>
        <View style={[styles.container, locked && styles.hidden]} pointerEvents={locked ? 'none' : 'auto'}
          accessibilityElementsHidden={locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
          {children}
        </View>
      </LockSettingsContext.Provider>
      {locked && (
        <View style={[styles.cover, { backgroundColor: theme.bgCanvas }]} accessibilityViewIsModal>
          <LockKeyhole color={theme.accentBlue} size={40} />
          <Text accessibilityRole="header" style={[styles.title, { color: theme.textPrimary }]}>
            {t('விண்ணொளி பூட்டப்பட்டுள்ளது', 'Vinnoli is locked')}
          </Text>
          {status && <Text accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: theme.textMuted }}>
            {lockMessage(status, t)}
          </Text>}
          {enabled !== null || status === 'storage' ? (
            <Pressable accessibilityRole="button" disabled={busy} onPress={async () => {
              if (enabled === null) await read();
              else if (await authenticate()) setUnlocked(AppState.currentState !== 'background');
            }} style={[styles.button, { backgroundColor: theme.accentBlueSoft }]}>
              <Text style={{ color: theme.accentBlue, fontWeight: '700' }}>
                {enabled === null ? t('மீண்டும் முயலவும்', 'Try again') : t('திறக்கவும்', 'Unlock')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </LockContext.Provider>
  );
}

type Status = 'retry' | 'storage';
const LockSettingsContext = createContext<{
  enabled: boolean; busy: boolean; status: Status | null; toggle: (value: boolean) => Promise<void>;
}>({ enabled: false, busy: false, status: null, toggle: async () => {} });

function lockMessage(status: Status, t: (ta: string, en: string) => string) {
  return status === 'storage'
    ? t('பூட்டு அமைப்பை அணுக முடியவில்லை.', 'Could not access the lock setting.')
    : t('அங்கீகாரம் நிறைவடையவில்லை.', 'Authentication did not complete.');
}

export function AppLockSetting() {
  const { theme, t } = useVinnoliAppearance();
  const { enabled, busy, status, toggle } = useContext(LockSettingsContext);
  if (!native) return null;
  const label = t('பயோமெட்ரிக் பூட்டு', 'Biometric lock');
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.setting}>
        <Text style={[styles.settingText, { color: theme.textPrimary }]}>{label}</Text>
        <Switch accessibilityLabel={label} value={enabled} disabled={busy} onValueChange={toggle} />
      </View>
      <Text style={{ color: theme.textMuted }}>
        {t('செயலியைத் திறக்க சாதன அங்கீகாரம் தேவை.', 'Require device authentication when opening Vinnoli or returning to it.')}
      </Text>
      {status && <Text accessibilityLiveRegion="polite" style={{ color: theme.rose }}>{lockMessage(status, t)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hidden: { opacity: 0 },
  cover: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 16 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  button: { minHeight: 48, paddingHorizontal: 28, justifyContent: 'center', borderRadius: 18 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingText: { flex: 1, fontWeight: '700' },
});
