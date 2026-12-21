import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, LocateFixed, MapPin } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';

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
  previousDisabled?: boolean;
  nextDisabled?: boolean;
}

export function CalendarHeader(p: Props) {
  const { t, theme } = useVinnoli();
  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: theme.accentBlueSoft }]}>
          <CalendarDays size={19} color={theme.accentBlue} strokeWidth={1.8} />
        </View>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.caption, { color: theme.textPrimary }]}>{t('தமிழ் நாள்காட்டி', 'Tamil calendar')}</Text>
          <Pressable onPress={p.onPickLocation} style={styles.location} accessibilityRole="button" accessibilityLabel={t('இடத்தை மாற்று', 'Change location')}>
            <MapPin size={13} color={theme.textMuted} strokeWidth={1.8} />
            <Text numberOfLines={1} style={[styles.locationText, { color: theme.textMuted }]}>{p.locationLabel}</Text>
            <ChevronDown size={12} color={theme.textMuted} strokeWidth={1.8} />
          </Pressable>
        </View>
        <Pressable onPress={p.onToday} disabled={p.viewingToday} accessibilityState={{ disabled: p.viewingToday }}
          style={[styles.today, { backgroundColor: p.viewingToday ? theme.bgSubtle : theme.accentBlueSoft }]} accessibilityRole="button"
          accessibilityLabel={t('இன்றைக்குச் செல்', 'Go to today')}>
          <LocateFixed size={15} color={p.viewingToday ? theme.textMuted : theme.accentBlue} strokeWidth={1.8} />
          <Text style={[styles.todayText, { color: p.viewingToday ? theme.textMuted : theme.accentBlue }]}>{t('இன்று', 'Today')}</Text>
        </Pressable>
      </View>
      <View style={[styles.monthRow, { borderTopColor: theme.border }]}>
        <Pressable onPress={p.onPrev} disabled={p.previousDisabled} accessibilityState={{ disabled: p.previousDisabled }} style={[styles.arrow, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button" accessibilityLabel={t('முந்தைய மாதம்', 'Previous month')}>
          <ChevronLeft size={22} color={p.previousDisabled ? theme.textMuted : theme.textPrimary} strokeWidth={1.8} />
        </Pressable>
        <Pressable onPress={p.onPickMonth} style={styles.monthCenter} accessibilityRole="button" accessibilityLabel={t('மாதத்தைத் தேர்ந்தெடு', 'Pick a month')}>
          <View style={styles.monthName}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>{p.monthTitle}</Text>
            <ChevronDown size={15} color={theme.textMuted} strokeWidth={1.8} />
          </View>
          <Text style={[styles.subtitle, { color: theme.accentBlue }]} numberOfLines={2}>{p.tamilMonthSpan}{p.tamilYearLabel ? ' · ' + p.tamilYearLabel : ''}</Text>
        </Pressable>
        <Pressable onPress={p.onNext} disabled={p.nextDisabled} accessibilityState={{ disabled: p.nextDisabled }} style={[styles.arrow, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button" accessibilityLabel={t('அடுத்த மாதம்', 'Next month')}>
          <ChevronRight size={22} color={p.nextDisabled ? theme.textMuted : theme.textPrimary} strokeWidth={1.8} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 14, gap: 8, borderWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  badge: { height: 42, width: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, minWidth: 0 },
  caption: { fontSize: 15, fontWeight: '800' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 27 },
  locationText: { flexShrink: 1, fontSize: 12, fontWeight: '600' },
  today: { minHeight: 44, borderRadius: 14, alignItems: 'center', flexDirection: 'row', paddingHorizontal: 11, gap: 6 },
  todayText: { fontSize: 12, fontWeight: '800' },
  monthRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 11, flexDirection: 'row', gap: 7, alignItems: 'center' },
  monthCenter: { flex: 1, alignItems: 'center', minHeight: 52, justifyContent: 'center' },
  monthName: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  title: { fontSize: 24, fontWeight: '800', flexShrink: 1 },
  subtitle: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  arrow: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
