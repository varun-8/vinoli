import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, MapPin } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';

interface Props {
  tamilMonthSpan: string;
  monthTitle: string;
  tamilYearLabel: string;
  watermark: string;
  locationLabel: string;
  viewingToday: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onPickLocation: () => void;
}

/** Month header card: location chip, Today button, month navigation and Tamil month / year labels. */
export function CalendarHeader(p: Props) {
  const { theme, t } = useVinnoli();
  return (
    <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <Text pointerEvents="none" style={styles.watermark}>
        {p.watermark}
      </Text>
      <View style={styles.top}>
        <Pressable
          onPress={p.onPickLocation}
          style={styles.loc}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('இடத்தை மாற்று', 'Change location')}
        >
          <MapPin size={12} color="#FFF" />
          <Text style={styles.locText} numberOfLines={1}>
            {p.locationLabel}
          </Text>
          <ChevronDown size={12} color="#FFF" />
        </Pressable>
        <Pressable
          onPress={p.onToday}
          disabled={p.viewingToday}
          hitSlop={8}
          style={[styles.today, { opacity: p.viewingToday ? 0.55 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel={t('இன்றைக்குச் செல்', 'Go to today')}
        >
          <CalendarCheck size={13} color="#FFF" />
          <Text style={styles.todayText}>{t('இன்று', 'Today')}</Text>
        </Pressable>
      </View>

      <View style={styles.main}>
        <Pressable onPress={p.onPrev} hitSlop={6} style={styles.nav} accessibilityRole="button" accessibilityLabel={t('முந்தைய மாதம்', 'Previous month')}>
          <ChevronLeft size={22} color="#FFF" />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.tamil} numberOfLines={1} adjustsFontSizeToFit>
            {p.tamilMonthSpan.replace(' – ', ' · ')}
          </Text>
          <Text style={styles.month}>{p.monthTitle}</Text>
          <Text style={styles.year}>{p.tamilYearLabel}</Text>
        </View>
        <Pressable onPress={p.onNext} hitSlop={6} style={styles.nav} accessibilityRole="button" accessibilityLabel={t('அடுத்த மாதம்', 'Next month')}>
          <ChevronRight size={22} color="#FFF" />
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, padding: 14, gap: 12, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -6, bottom: -34, fontSize: 130, fontWeight: '800', color: 'rgba(255,255,255,0.08)' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 12, minHeight: 36, maxWidth: '62%' },
  locText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 12, minHeight: 36 },
  todayText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nav: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  tamil: { color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  month: { color: 'rgba(255,255,255,0.92)', fontSize: 15, fontWeight: '700', marginTop: 3 },
  year: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600', marginTop: 2 },
});
