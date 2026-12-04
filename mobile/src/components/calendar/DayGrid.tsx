import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_EMOJI, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';

interface Props {
  cells: (MonthCell | null)[];
  todayStr: string;
  selectedDate: string;
  holidayMap: Record<string, Holiday[]>;
  onSelect: (dateStr: string) => void;
}

/** Weekday labels + the month's tile grid, with a one-line legend of what each emoji means. */
export function DayGrid({ cells, todayStr, selectedDate, holidayMap, onSelect }: Props) {
  const { theme, lang, t } = useVinnoli();
  const weekdays = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;
  const legend: [string, string, string][] = [
    ['🌕', 'பௌர்ணமி', 'Full moon'],
    ['🌑', 'அமாவாசை', 'New moon'],
    ['🪷', 'ஏகாதசி', 'Ekadasi'],
    ['🔱', 'பிரதோஷம்', 'Pradosham'],
    ['🦚', 'சஷ்டி', 'Sashti'],
    ['🐘', 'சதுர்த்தி', 'Chaturthi'],
    ['🪔', 'விழா', 'Festival'],
    ['☀️', 'மாதப்பிறப்பு', 'Month starts'],
  ];
  return (
    <View style={[styles.wrap, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.weekRow}>
        {weekdays.map((wd, i) => (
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
          const tint = cell.vratamType ? VRATAM_META[cell.vratamType as VratamType].fixedColor + '1C' : hol || cell.festival ? theme.amberSoft : 'transparent';
          const numColor = isToday ? '#FFF' : isSunday || isPublic ? theme.rose : theme.textPrimary;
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
                  { backgroundColor: isToday ? theme.accentBlue : tint },
                  isSelected && { borderColor: isToday ? theme.accentBlue : theme.textPrimary, borderWidth: 1.5 },
                ]}
              >
                <Text style={[styles.num, { color: numColor }]}>{cell.day}</Text>
                <Text style={styles.emoji}>{emoji || ' '}</Text>
                <Text style={[styles.tamil, { color: isToday ? 'rgba(255,255,255,0.85)' : theme.textMuted }]}>{cell.tamilDay}</Text>
                {cell.chandraAlert ? <View style={[styles.alertDot, { backgroundColor: isToday ? '#FFF' : theme.rose }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.legend, { borderTopColor: theme.border }]}>
        {legend.map(([e, ta, en]) => (
          <Text key={e} style={[styles.legendItem, { color: theme.textMuted }]}>
            {e} {t(ta, en)}
          </Text>
        ))}
        <Text style={[styles.legendItem, { color: theme.textMuted }]}>
          <Text style={{ color: theme.rose }}>●</Text> {t('சந்திராஷ்டமம்', 'Chandrashtamam')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, padding: 8, paddingBottom: 12 },
  weekRow: { flexDirection: 'row', marginTop: 4, marginBottom: 6 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 62, padding: 2 },
  tile: { flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  num: { fontSize: 16, fontWeight: '800', lineHeight: 19 },
  emoji: { fontSize: 15, lineHeight: 19 },
  tamil: { position: 'absolute', bottom: 3, right: 6, fontSize: 9.5, fontWeight: '600' },
  alertDot: { position: 'absolute', top: 5, left: 6, width: 5, height: 5, borderRadius: 3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4, marginTop: 8, paddingTop: 10, paddingHorizontal: 6, borderTopWidth: StyleSheet.hairlineWidth },
  legendItem: { fontSize: 11, fontWeight: '600' },
});
