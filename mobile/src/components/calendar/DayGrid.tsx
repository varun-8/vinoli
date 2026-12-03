import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_EMOJI, VratamType, WEEKDAYS } from './meta';

interface Props {
  cells: (MonthCell | null)[];
  todayStr: string;
  selectedDate: string;
  holidayMap: Record<string, Holiday[]>;
  onSelect: (dateStr: string) => void;
}

/** Weekday labels + the month's tile grid. */
export function DayGrid({ cells, todayStr, selectedDate, holidayMap, onSelect }: Props) {
  const { theme } = useVinnoli();
  return (
    <View>
      <View style={styles.weekRow}>
        {WEEKDAYS.map((wd, i) => (
          <Text key={wd} style={[styles.weekLabel, { color: i === 0 ? theme.rose : theme.textMuted }]}>
            {wd}
          </Text>
        ))}
      </View>
      <View style={styles.daysWrap}>
        {cells.map((cell, idx) => {
          if (!cell) return <View key={`empty-${idx}`} style={styles.dayCell} />;
          const isToday = cell.dateStr === todayStr;
          const isSelected = cell.dateStr === selectedDate;
          const isSunday = idx % 7 === 0;
          const hol = holidayMap[cell.dateStr];
          const isPublic = hol?.some((h) => h.kind === 'public');
          const emoji = cell.vratamType ? VRATAM_EMOJI[cell.vratamType as VratamType] : cell.tamilDay === 1 ? '☀️' : hol || cell.festival ? '🪔' : '';
          const numColor = isToday ? theme.accentBlue : isSunday || isPublic ? theme.rose : theme.textPrimary;
          return (
            <Pressable
              key={cell.dateStr}
              onPress={() => onSelect(cell.dateStr)}
              style={styles.dayCell}
              accessibilityRole="button"
              accessibilityLabel={`${cell.dateStr}${isToday ? ', today' : ''}`}
            >
              <View
                style={[
                  styles.tile,
                  { backgroundColor: theme.bgSurface },
                  isSelected && !isToday && { borderColor: theme.textMuted, borderWidth: 1 },
                  isToday && { borderColor: theme.accentBlue, borderWidth: 2 },
                ]}
              >
                {emoji ? (
                  <>
                    <Text style={[styles.topNum, { color: numColor }]}>{cell.day}</Text>
                    <Text style={styles.emoji}>{emoji}</Text>
                    <Text style={[styles.tamil, { color: theme.textMuted }]}>{cell.tamilDay}</Text>
                  </>
                ) : (
                  <>
                    <Text style={[styles.bigNum, { color: numColor }]}>{cell.day}</Text>
                    <Text style={[styles.tamilCenter, { color: theme.textMuted }]}>{cell.tamilDay}</Text>
                  </>
                )}
                {cell.chandraAlert ? <View style={[styles.alertDot, { backgroundColor: theme.rose }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekRow: { flexDirection: 'row', marginTop: 4, marginBottom: 8 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 62, padding: 2 },
  tile: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bigNum: { fontSize: 18, fontWeight: '700' },
  tamilCenter: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  topNum: { position: 'absolute', top: 3, right: 6, fontSize: 11, fontWeight: '600' },
  emoji: { fontSize: 24, lineHeight: 30 },
  tamil: { position: 'absolute', bottom: 3, left: 6, fontSize: 10, fontWeight: '500' },
  alertDot: { position: 'absolute', top: 5, left: 6, width: 5, height: 5, borderRadius: 3 },
});
