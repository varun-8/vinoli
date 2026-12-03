import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Moon,
  ShieldAlert,
  Sparkles,
  Star,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';

const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TamilCalendarScreen() {
  const { lang, theme, t, activeInput } = useVinnoli();
  const insets = useSafeAreaInsets();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState(now.toISOString().slice(0, 10));

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay(); // 0..6
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ day: number; dateStr: string; tamilDay: number; tamilMonthTa: string; vratamType?: string; vratamTa?: string } | null)[] = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const extras = getTamilCalendarExtras(dateStr, activeInput.lat, activeInput.lng, activeInput.timezone);
      cells.push({
        day: d,
        dateStr,
        tamilDay: extras.tamilDay,
        tamilMonthTa: extras.tamilMonthTa,
        vratamType: extras.vratamType,
        vratamTa: extras.vratamTa,
      });
    }
    return cells;
  }, [year, month, activeInput.lat, activeInput.lng, activeInput.timezone]);

  const selectedPanchangam = useMemo(
    () => computePanchangam(selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone),
    [selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const selectedExtras = useMemo(
    () => getTamilCalendarExtras(selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone),
    [selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstTamilMonth = monthCells.find((c) => c !== null)?.tamilMonthTa || '';
  const lastTamilMonth = [...monthCells].reverse().find((c) => c !== null)?.tamilMonthTa || '';
  const tamilMonthSpan = firstTamilMonth === lastTamilMonth ? firstTamilMonth : `${firstTamilMonth} – ${lastTamilMonth}`;

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
  };

  const goodSlots = selectedPanchangam.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.largeTitle, { color: theme.textPrimary }]}>
          {t('தமிழ் மாத நாட்காட்டி', 'Tamil Calendar')}
        </Text>

        {/* User Chosen Location */}
        <View style={[styles.locPill, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <MapPin size={14} color={theme.accentBlue} />
          <Text style={[styles.locText, { color: theme.textPrimary }]} numberOfLines={1}>
            {activeInput.place}
          </Text>
        </View>

        {/* Month Header */}
        <View style={[styles.monthHeader, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.navBtn}>
            <ChevronLeft size={20} color={theme.accentBlue} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={[styles.monthTitle, { color: theme.textPrimary }]}>{monthTitle}</Text>
            <Text style={[styles.tamilSpan, { color: theme.accentBlue }]}>{tamilMonthSpan}</Text>
          </View>
          <Pressable onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <ChevronRight size={20} color={theme.accentBlue} />
          </Pressable>
        </View>

        {/* Monthly 7-Column Calendar Grid */}
        <View style={[styles.gridCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={styles.weekRow}>
            {(lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN).map((wd, i) => (
              <Text
                key={wd}
                style={[styles.weekLabel, { color: i === 0 ? theme.rose : theme.textMuted }]}
              >
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.daysWrap}>
            {monthCells.map((cell, idx) => {
              if (!cell) return <View key={`empty-${idx}`} style={styles.dayCell} />;
              const isSelected = cell.dateStr === selectedDate;
              const dotColor =
                cell.vratamType === 'purnima'
                  ? theme.amber
                  : cell.vratamType === 'amavasya'
                    ? theme.textMuted
                    : cell.vratamType === 'ekadashi'
                      ? theme.green
                      : cell.vratamType === 'pradosham'
                        ? theme.indigo
                        : cell.vratamType
                          ? theme.accentBlue
                          : undefined;

              return (
                <Pressable
                  key={cell.dateStr}
                  onPress={() => setSelectedDate(cell.dateStr)}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: isSelected ? theme.accentBlue : 'transparent',
                      borderColor: isSelected ? theme.accentBlue : theme.border + '44',
                    },
                  ]}
                >
                  <Text style={[styles.gregDay, { color: isSelected ? '#FFF' : theme.textPrimary }]}>
                    {cell.day}
                  </Text>
                  <Text style={[styles.tamDay, { color: isSelected ? '#E0E7FF' : theme.textMuted }]}>
                    {cell.tamilDay}
                  </Text>
                  {dotColor ? <View style={[styles.vratamDot, { backgroundColor: isSelected ? '#FFF' : dotColor }]} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Vratam Legend */}
        <View style={styles.legendRow}>
          {[
            { label: t('பௌர்ணமி', 'Purnima'), color: theme.amber },
            { label: t('அமாவாசை', 'Amavasya'), color: theme.textMuted },
            { label: t('ஏகாதசி', 'Ekadashi'), color: theme.green },
            { label: t('பிரதோஷம்', 'Pradosham'), color: theme.indigo },
          ].map((l) => (
            <View key={l.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: l.color }]} />
              <Text style={[styles.legendText, { color: theme.textMuted }]}>{l.label}</Text>
            </View>
          ))}
        </View>

        {/* Selected Day Complete Tamil Almanac Sheet */}
        <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
          {selectedDate} · {selectedExtras.tamilMonthTa} {selectedExtras.tamilDay}
          {selectedExtras.vratamTa ? ` · ${selectedExtras.vratamTa}` : ''}
        </Text>

        <View style={[styles.sheetCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          {[
            { icon: Moon, color: theme.indigo, label: t('திதி · பிறை', 'Thithi · Paksha'), val: `${lang === 'ta' ? selectedPanchangam.tithi.ta : selectedPanchangam.tithi.en} (${lang === 'ta' ? selectedPanchangam.tithi.pakshaTa : selectedPanchangam.tithi.pakshaEn})` },
            { icon: Star, color: theme.accentBlue, label: t('நட்சத்திரம்', 'Natchathiram'), val: lang === 'ta' ? selectedPanchangam.nakshatra.ta : selectedPanchangam.nakshatra.en },
            { icon: Sparkles, color: theme.green, label: t('யோகம் · கரணம்', 'Yogam · Karanam'), val: `${lang === 'ta' ? selectedPanchangam.yoga.ta : selectedPanchangam.yoga.en} · ${lang === 'ta' ? selectedPanchangam.karana.ta : selectedPanchangam.karana.en}` },
            { icon: ShieldAlert, color: theme.rose, label: t('சந்திராஷ்டமம்', 'Chandrashtamam'), val: selectedExtras.chandrashtamamTa },
            { icon: Compass, color: theme.amber, label: t('சூலம் · பரிகாரம்', 'Soolam · Pariharam'), val: `${selectedExtras.soolamTa} · ${selectedExtras.pariharamTa}` },
            { icon: Sunrise, color: theme.amber, label: t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset'), val: `${selectedPanchangam.sunrise} / ${selectedPanchangam.sunset}` },
            { icon: CheckCircle2, color: theme.green, label: t('நல்ல நேரம் (Gowri)', 'Good Time'), val: goodSlots.map((s) => `${s.startTime}–${s.endTime}`).join(', ') },
            { icon: AlertTriangle, color: theme.rose, label: t('ராகு காலம்', 'Rahu Kalam'), val: `${selectedPanchangam.rahuKalam.start} – ${selectedPanchangam.rahuKalam.end}` },
            { icon: AlertCircle, color: theme.amber, label: t('எமகண்டம் · குளிகை', 'Yamagandam · Kuligai'), val: `${selectedPanchangam.yamagandam.start} · ${selectedPanchangam.kuligai.start}` },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <View key={row.label} style={[styles.iosRow, { borderBottomColor: theme.border }]}>
                <View style={styles.iosRowLeft}>
                  <Icon size={15} color={row.color} strokeWidth={2} />
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{row.label}</Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>{row.val}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 12, paddingBottom: 100 },
  largeTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  locText: { fontSize: 13, fontWeight: '600', flex: 1 },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 0.5,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  navBtn: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  tamilSpan: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  gridCard: { borderRadius: 18, borderWidth: 0.5, padding: 10 },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%',
    aspectRatio: 0.92,
    borderRadius: 10,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  gregDay: { fontSize: 13, fontWeight: '700' },
  tamDay: { fontSize: 9, fontWeight: '600' },
  vratamDot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600' },
  sectionHeader: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginTop: 4 },
  sheetCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  iosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  iosRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  iosRowLabel: { fontSize: 12, fontWeight: '500' },
  iosRowVal: { fontSize: 12, fontWeight: '700', textAlign: 'right', maxWidth: '55%' },
});
