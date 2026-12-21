import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';
import { CalIcon, CalIconName } from './CalIcon';
import { chooseDayMarker } from './dayMarkerSelection';

interface Props {
  cells: (MonthCell | null)[];
  todayStr: string;
  selectedDate: string;
  holidayMap: Record<string, Holiday[]>;
  onSelect: (dateStr: string) => void;
}

export const DayGrid = React.memo(function DayGrid({ cells, todayStr, selectedDate, holidayMap, onSelect }: Props) {
  const { theme, lang, t } = useVinnoli();
  const weekdays = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;
  const legend: [CalIconName, string, string, string, string][] = [
    ['festival', theme.gold, theme.goldSoft, 'விழா', 'Festival'],
    ['holiday', theme.accentBlue, theme.accentBlueSoft, 'விடுமுறை', 'Holiday'],
    ['caution', theme.rose, theme.roseSoft, 'சந்திராஷ்டமம்', 'Chandrashtamam'],
    ['observance', theme.textMuted, theme.bgSubtle, 'விரதம்', 'Observance'],
  ];
  return (
    <View style={[styles.wrap, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={[styles.weekRow, { backgroundColor: theme.bgSubtle }]}>
        {weekdays.map((wd, i) => (
          <Text key={wd} style={[styles.weekLabel, { color: i === 0 ? theme.rose : theme.textMuted }]}>{wd}</Text>
        ))}
      </View>
      <View style={styles.daysWrap}>
        {cells.map((cell, idx) => {
          if (!cell) return <View key={'empty-' + idx} style={styles.dayCell} />;
          const isToday = cell.dateStr === todayStr;
          const isSelected = cell.dateStr === selectedDate;
          const hol = holidayMap[cell.dateStr] ?? [];
          const isPublic = hol.some((h) => h.kind === 'public');
          const vratam = cell.vratamType as VratamType | undefined;
          // One visible marker; the day sheet and accessibility label still describe every event.
          const markerKind = chooseDayMarker({
            holiday: isPublic, festival: Boolean(cell.festival || hol.length),
            personalAlert: Boolean(cell.chandraAlert), observance: Boolean(vratam),
          });
          const marker = legend.find(([kind]) => kind === markerKind);
          const note = [
            isToday ? t('இன்று', 'Today') : '',
            (cell.festivalNames ?? []).map((f) => t(f.ta, f.en)).join(', '),
            vratam ? t(VRATAM_META[vratam].nameTa, VRATAM_META[vratam].nameEn) : '',
            hol.map((h) => lang === 'ta' ? h.nameTa ?? h.name : h.name).join(', '),
            cell.chandraAlert ? t('சந்திராஷ்டமம்', 'Chandrashtamam') : '',
          ].filter(Boolean).join(', ');
          return (
            <Pressable
              key={cell.dateStr}
              onPress={() => onSelect(cell.dateStr)}
              style={styles.dayCell}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={cell.dateStr + (note ? ', ' + note : '')}
              accessibilityHint={t('நாள் விவரங்களைத் திறக்கும்', 'Opens day details')}
            >
              {({ pressed }) => (
                <View style={[styles.tile, {
                  backgroundColor: isToday ? '#255DAE' : isSelected ? theme.accentBlueSoft : pressed ? theme.bgSubtle : marker?.[2] ?? 'transparent',
                  borderColor: isSelected && !isToday ? theme.accentBlue : 'transparent',
                }]}>
                  <Text style={[styles.num, { color: isToday ? '#FFF' : idx % 7 === 0 || isPublic ? theme.rose : theme.textPrimary }]}>{cell.day}</Text>
                  <View style={styles.secondary}>
                    {cell.tamilDay > 0 ? <Text style={[styles.tamil, { color: isToday ? '#FFF' : cell.tamilDay === 1 ? theme.accentBlue : theme.textMuted }]}>{cell.tamilDay}</Text> : null}
                    {marker && <CalIcon name={marker[0]} size={11} color={isToday ? '#FFF' : marker[1]} />}
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.legend, { borderTopColor: theme.border }]}>
        <Text accessibilityRole="header" style={[styles.legendTitle, { color: theme.textPrimary }]}>{t('குறியீடுகள்', 'Calendar key')}</Text>
        <View style={styles.legendGrid}>
          {legend.map(([ic, col, bg, ta, en]) => (
            <View key={ic} style={[styles.legendItem, { backgroundColor: theme.bgSubtle }]}>
              <View style={[styles.legendBadge, { backgroundColor: bg }]}>
                <CalIcon name={ic} size={14} color={col} />
              </View>
              <Text style={[styles.legendText, { color: theme.textPrimary }]}>{t(ta, en)}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.legendText, { color: theme.textMuted }]}>{t(
          'சிறிய எண் = தமிழ் தேதி · சிவப்பு = ஞாயிறு / அரசு விடுமுறை',
          'Small number = Tamil date · red = Sunday / public holiday',
        )}</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, padding: 8 },
  weekRow: { flexDirection: 'row', borderRadius: 13, paddingVertical: 8, marginBottom: 5 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', minHeight: 55, padding: 1.5 },
  tile: { flex: 1, minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, gap: 1 },
  num: { fontSize: 16, fontWeight: '800', lineHeight: 19 },
  secondary: { minHeight: 13, flexDirection: 'row', alignItems: 'center', gap: 2 },
  tamil: { fontSize: 10, fontWeight: '700', lineHeight: 13 },
  legend: { marginTop: 9, paddingTop: 9, paddingBottom: 4, paddingHorizontal: 3, gap: 7, borderTopWidth: StyleSheet.hairlineWidth },
  legendTitle: { fontSize: 13, fontWeight: '800' },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', flexBasis: '45%', flexGrow: 1, gap: 5, padding: 5, borderRadius: 11 },
  legendBadge: { width: 23, height: 23, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  legendText: { flexShrink: 1, fontSize: 11.5, fontWeight: '600' },
});
