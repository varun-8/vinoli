import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';
import { CalIcon, CalIconName, VRATAM_ICON } from './CalIcon';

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
  const legend: [CalIconName, string, string, string][] = [
    ['festival', theme.gold, 'விழா', 'Festival'],
    ['holiday', theme.accentBlue, 'விடுமுறை', 'Holiday'],
    ['observance', theme.textMuted, 'விரதம்', 'Observance'],
  ];
  return (
    <View style={[styles.wrap, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={[styles.weekRow, { borderBottomColor: theme.border }]}>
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
          const icon: CalIconName | null = isPublic ? 'holiday' : cell.festival || hol.length ? 'festival' : vratam ? VRATAM_ICON[vratam] : null;
          const tone = isToday ? '#FFF' : isPublic ? theme.accentBlue : cell.festival || hol.length ? theme.gold : theme.textMuted;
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
            >
              {({ pressed }) => (
                <View style={[styles.tile, {
                  backgroundColor: isToday ? theme.accentBlue : isSelected ? theme.accentBlueSoft : pressed ? theme.bgSubtle : 'transparent',
                  borderColor: isSelected && !isToday ? theme.accentBlue : 'transparent',
                }]}>
                  <Text style={[styles.num, { color: isToday ? '#FFF' : idx % 7 === 0 || isPublic ? theme.rose : theme.textPrimary }]}>{cell.day}</Text>
                  <View style={styles.secondary}>
                    {cell.tamilDay > 0 ? <Text style={[styles.tamil, { color: isToday ? '#FFF' : cell.tamilDay === 1 ? theme.accentBlue : theme.textMuted }]}>{cell.tamilDay}</Text> : null}
                    {icon && <CalIcon name={icon} size={11} color={tone} />}
                  </View>
                  {cell.chandraAlert && <View style={[styles.dot, { backgroundColor: isToday ? '#FFF' : theme.rose }]} />}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.legend, { borderTopColor: theme.border }]}>
        {legend.map(([ic, col, ta, en]) => (
          <View key={ic} style={styles.legendItem}>
            <CalIcon name={ic} size={13} color={col} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>{t(ta, en)}</Text>
          </View>
        ))}
        <View style={styles.legendItem}>
          <View style={[styles.keyDot, { backgroundColor: theme.rose }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>{t('சந்திராஷ்டமம்', 'Chandrashtamam')}</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 8 },
  weekRow: { flexDirection: 'row', paddingTop: 5, paddingBottom: 8, marginBottom: 5, borderBottomWidth: StyleSheet.hairlineWidth },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', minHeight: 47, padding: 1 },
  tile: { flex: 1, minHeight: 45, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, gap: 1 },
  num: { fontSize: 16, fontWeight: '800', lineHeight: 19 },
  secondary: { minHeight: 13, flexDirection: 'row', alignItems: 'center', gap: 2 },
  tamil: { fontSize: 10, fontWeight: '700', lineHeight: 13 },
  dot: { position: 'absolute', top: 5, right: 5, width: 4, height: 4, borderRadius: 2 },
  keyDot: { width: 5, height: 5, borderRadius: 3 },
  legend: { marginTop: 6, paddingTop: 8, paddingBottom: 3, paddingHorizontal: 3, flexDirection: 'row', flexWrap: 'wrap', columnGap: 11, rowGap: 5, borderTopWidth: StyleSheet.hairlineWidth },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 10.5, fontWeight: '600', lineHeight: 15 },
});
