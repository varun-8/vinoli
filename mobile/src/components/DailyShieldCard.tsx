import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import { ChevronRight, Shield, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { Text } from './AppText';
import { PressScale, Reveal } from './ui';
import { useVinnoli } from '../context/AppContext';
import { useToday } from './calendar/useToday';
import { computeDailyShield } from '../vedic/dailyShield';
import { scheduleShieldAlerts, useShieldSettings } from '../services/dailyShieldNotify';

/**
 * Home card that appears only when today matters for your birth Moon sign and star:
 * Chandrashtamam, a poor Tara, or a very favourable Tara. On quiet days it renders nothing.
 */
export function DailyShieldCard() {
  const { chart, location, lang, t } = useVinnoli();
  const router = useRouter();
  const todayStr = useToday();
  const { settings, loaded } = useShieldSettings();
  const ta = lang === 'ta';

  const shield = useMemo(() => {
    try {
      return computeDailyShield(chart, todayStr, location.timezone);
    } catch {
      return null;
    }
  }, [chart, todayStr, location.timezone]);

  // Keep the morning alerts in step with the chart, language and settings (a no-op when they are off).
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => {
      scheduleShieldAlerts(chart, location.timezone, ta ? 'ta' : 'en', settings).catch(() => {});
    }, 1500);
    return () => clearTimeout(id);
  }, [loaded, chart, location.timezone, ta, settings]);

  if (!shield || shield.level === 'none') return null;
  const alert = shield.level === 'alert';
  const colors: [string, string] = alert ? ['#7B1E3A', '#C2502E'] : ['#0E5B4C', '#2A9D78'];
  const Icon = alert ? ShieldAlert : ShieldCheck;
  const windows = ta ? shield.windowsTa : shield.windowsEn;

  return (
    <Reveal delay={60} distance={12}>
      <PressScale onPress={() => router.push('/(tabs)/calendar' as Href)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={ta ? shield.titleTa : shield.titleEn}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
          <View pointerEvents="none" style={styles.mark}>
            <Shield size={110} color="rgba(255,255,255,0.1)" strokeWidth={1.4} />
          </View>
          <View style={styles.head}>
            <View style={styles.icon}>
              <Icon size={20} color="#FFF" strokeWidth={2.2} />
            </View>
            <Text style={styles.cap}>{t('தினசரி கவசம்', 'DAILY SHIELD')}</Text>
            <View style={{ flex: 1 }} />
            <ChevronRight size={16} color="rgba(255,255,255,0.8)" />
          </View>
          <Text style={styles.title}>{ta ? shield.titleTa : shield.titleEn}</Text>
          <Text style={styles.body}>{ta ? shield.bodyTa : shield.bodyEn}</Text>
          {windows.length ? (
            <View style={styles.chips}>
              {windows.map((w) => (
                <View key={w} style={styles.chip}>
                  <Text style={styles.chipTxt}>{w}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </LinearGradient>
      </PressScale>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 15, gap: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  mark: { position: 'absolute', right: -16, bottom: -20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  cap: { color: 'rgba(255,255,255,0.85)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#FFF', fontSize: 17, fontWeight: '800', lineHeight: 24, letterSpacing: -0.2 },
  body: { color: 'rgba(255,255,255,0.9)', fontSize: 13, lineHeight: 19, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  chip: { backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  chipTxt: { color: '#FFF', fontSize: 11.5, fontWeight: '800' },
});
