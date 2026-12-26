import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, MapPin } from 'lucide-react-native';
import { Text } from '../AppText';
import { SkyCardBackground, skyColors } from '../jathagam/SkyCardBackground';
import { useVinnoliAppearance } from '../../context/AppContext';

interface Props {
  tamilMonthSpan: string;
  monthTitle: string;
  tamilYearLabel: string;
  locationLabel: string;
  viewingToday: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onPickLocation: () => void;
  onPickMonth: () => void;
  prevLabel: string;
  nextLabel: string;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
}

/** Month header card: location chip, Today button, month navigation and Tamil month / year labels. */
export function CalendarHeader(p: Props) {
  const { t } = useVinnoliAppearance();
  return (
    <LinearGradient colors={skyColors('Mo')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.card}>
      <SkyCardBackground planet="Mo" />
      <Text accessibilityRole="header" style={styles.caption}>{t('தமிழ் நாள்காட்டி', 'Tamil calendar')}</Text>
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
          accessibilityState={{ disabled: p.viewingToday }}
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
        <Pressable onPress={p.onPrev} disabled={p.previousDisabled} accessibilityState={{ disabled: p.previousDisabled }} style={[styles.navWrap, p.previousDisabled && styles.disabled]} accessibilityRole="button" accessibilityLabel={t('முந்தைய மாதம்', 'Previous month')}>
          <View style={styles.nav}>
            <ChevronLeft size={22} color="#FFF" />
          </View>
          <Text style={styles.navCap} numberOfLines={1}>{p.prevLabel}</Text>
        </Pressable>
        <Pressable onPress={p.onPickMonth} style={styles.monthCenter} accessibilityRole="button" accessibilityLabel={t('மாதத்தைத் தேர்ந்தெடு', 'Pick a month')}>
          {p.tamilYearLabel ? <View style={styles.yearPill}>
            <Text style={styles.year}>ௐ  {p.tamilYearLabel}</Text>
          </View> : null}
          {p.tamilMonthSpan ? <Text style={styles.tamil}>{p.tamilMonthSpan.replace(' – ', ' · ')}</Text> : null}
          <View style={styles.monthRow}>
            <Text style={styles.month}>{p.monthTitle}</Text>
            <ChevronDown size={14} color="rgba(255,255,255,0.9)" />
          </View>
        </Pressable>
        <Pressable onPress={p.onNext} disabled={p.nextDisabled} accessibilityState={{ disabled: p.nextDisabled }} style={[styles.navWrap, p.nextDisabled && styles.disabled]} accessibilityRole="button" accessibilityLabel={t('அடுத்த மாதம்', 'Next month')}>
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
  caption: { color: '#FDE68A', fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  disabled: { opacity: 0.42 },
  monthCenter: { flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 12, minHeight: 44, maxWidth: '62%' },
  locText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 12, minHeight: 44 },
  todayText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navWrap: { alignItems: 'center', gap: 3, width: 52 },
  navCap: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5, fontWeight: '700' },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  nav: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  yearPill: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 2, marginBottom: 4 },
  tamil: { color: '#FFF', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  month: { color: 'rgba(255,255,255,0.95)', fontSize: 14.5, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  year: { color: '#FDE68A', fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
});
