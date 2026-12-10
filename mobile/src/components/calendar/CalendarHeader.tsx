import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, MapPin } from 'lucide-react-native';
import { Text } from '../AppText';
import { SkyCardBackground, skyColors } from '../jathagam/SkyCardBackground';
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
  onPickMonth: () => void;
  prevLabel: string;
  nextLabel: string;
}

/** Month header card: location chip, Today button, month navigation and Tamil month / year labels. */
export function CalendarHeader(p: Props) {
  const { t } = useVinnoli();
  return (
    <LinearGradient colors={skyColors('Mo')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.card}>
      <SkyCardBackground planet="Mo" />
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
        <Pressable onPress={p.onPrev} hitSlop={6} style={styles.navWrap} accessibilityRole="button" accessibilityLabel={t('முந்தைய மாதம்', 'Previous month')}>
          <View style={styles.nav}>
            <ChevronLeft size={22} color="#FFF" />
          </View>
          <Text style={styles.navCap} numberOfLines={1}>{p.prevLabel}</Text>
        </Pressable>
        <Pressable onPress={p.onPickMonth} style={{ flex: 1, alignItems: 'center' }} accessibilityRole="button" accessibilityLabel={t('மாதத்தைத் தேர்ந்தெடு', 'Pick a month')}>
          <View style={styles.yearPill}>
            <Text style={styles.year}>ௐ  {p.tamilYearLabel}</Text>
          </View>
          <Text style={styles.tamil} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {p.tamilMonthSpan.replace(' – ', ' · ')}
          </Text>
          <View style={styles.monthRow}>
            <Text style={styles.month}>{p.monthTitle}</Text>
            <ChevronDown size={14} color="rgba(255,255,255,0.9)" />
          </View>
        </Pressable>
        <Pressable onPress={p.onNext} hitSlop={6} style={styles.navWrap} accessibilityRole="button" accessibilityLabel={t('அடுத்த மாதம்', 'Next month')}>
          <View style={styles.nav}>
            <ChevronRight size={22} color="#FFF" />
          </View>
          <Text style={styles.navCap} numberOfLines={1}>{p.nextLabel}</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, padding: 15, gap: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,233,168,0.18)' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 12, minHeight: 34, maxWidth: '62%' },
  locText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 12, minHeight: 34 },
  todayText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navWrap: { alignItems: 'center', gap: 3, width: 52 },
  navCap: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5, fontWeight: '700' },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  nav: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  yearPill: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 2, marginBottom: 4 },
  tamil: { color: '#FFF', fontSize: 25, fontWeight: '800', letterSpacing: -0.4 },
  month: { color: 'rgba(255,255,255,0.95)', fontSize: 14.5, fontWeight: '700' },
  year: { color: '#FDE68A', fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
});
