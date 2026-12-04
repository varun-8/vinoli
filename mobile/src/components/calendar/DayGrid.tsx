import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';
import { CalIcon, CalIconName, ICON, VRATAM_ICON } from './CalIcon';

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
  const { width } = useWindowDimensions();
  // Two columns on narrow phones, three otherwise, so labels are never squeezed.
  const chipW = width < 400 ? '48.8%' : '32.4%';
  const weekdays = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;
  const legend: [CalIconName, string, string, string][] = [
    [VRATAM_ICON.purnima, VRATAM_META.purnima.fixedColor, 'பௌர்ணமி', 'Full moon'],
    [VRATAM_ICON.amavasya, VRATAM_META.amavasya.fixedColor, 'அமாவாசை', 'New moon'],
    [VRATAM_ICON.ekadashi, VRATAM_META.ekadashi.fixedColor, 'ஏகாதசி', 'Ekadasi'],
    [VRATAM_ICON.pradosham, VRATAM_META.pradosham.fixedColor, 'பிரதோஷம்', 'Pradosham'],
    [VRATAM_ICON.shashthi, VRATAM_META.shashthi.fixedColor, 'சஷ்டி', 'Sashti'],
    [VRATAM_ICON.chaturthi, VRATAM_META.chaturthi.fixedColor, 'சதுர்த்தி', 'Chaturthi'],
    [ICON.festival, theme.amber, 'விழா', 'Festival'],
    [ICON.monthStart, theme.gold, 'மாதப்பிறப்பு', 'Month starts'],
  ];
  return (
    <View style={[styles.wrap, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={[styles.weekRow, { backgroundColor: theme.bgSubtle }]}>
        {weekdays.map((wd, i) => (
          <Text key={wd} style={[styles.weekLabel, { color: i === 0 ? theme.rose : i === 6 ? theme.accentBlue : theme.textMuted }]}>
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
          const iconName: CalIconName | null = cell.vratamType
            ? VRATAM_ICON[cell.vratamType as VratamType]
            : cell.tamilDay === 1
              ? ICON.monthStart
              : hol || cell.festival
                ? ICON.festival
                : null;
          const baseAccent = cell.vratamType
            ? VRATAM_META[cell.vratamType as VratamType].fixedColor
            : cell.tamilDay === 1
              ? theme.gold
              : theme.amber;
          const iconColor = isToday ? '#FFF' : baseAccent;
          const tint = cell.vratamType
            ? `${baseAccent}18`
            : cell.tamilDay === 1
              ? theme.goldSoft
              : hol || cell.festival
                ? theme.amberSoft
                : isSelected
                  ? theme.accentBlueSoft
                  : 'transparent';
          const numColor = isToday ? '#FFF' : isSunday || isPublic ? theme.rose : theme.textPrimary;
          const content = (
            <>
              <Text style={[styles.num, { color: numColor }]}>{cell.day}</Text>
              <View style={styles.iconSlot}>{iconName ? <CalIcon name={iconName} size={16} color={iconColor} /> : null}</View>
              <Text style={[styles.tamil, { color: isToday ? 'rgba(255,255,255,0.88)' : theme.textMuted }]}>{cell.tamilDay}</Text>
              {cell.chandraAlert ? (
                <View style={[styles.alertBadge, { backgroundColor: isToday ? 'rgba(255,255,255,0.28)' : theme.roseSoft }]}>
                  <View style={[styles.alertDot, { backgroundColor: isToday ? '#FFF' : theme.rose }]} />
                </View>
              ) : null}
            </>
          );
          return (
            <Pressable
              key={cell.dateStr}
              onPress={() => onSelect(cell.dateStr)}
              style={({ pressed }) => [styles.dayCell, pressed && { opacity: 0.65 }]}
              accessibilityRole="button"
              accessibilityLabel={`${cell.dateStr}${isToday ? ', today' : ''}`}
            >
              {isToday ? (
                <LinearGradient
                  colors={theme.gradientPrimary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.tile, styles.todayTile, isSelected && { borderColor: '#FDE68A', borderWidth: 1.5 }]}
                >
                  {content}
                </LinearGradient>
              ) : (
                <View
                  style={[
                    styles.tile,
                    { backgroundColor: tint },
                    iconName ? { borderColor: `${baseAccent}30`, borderWidth: 1 } : null,
                    isSelected && { borderColor: theme.accentBlue, borderWidth: 1.5 },
                  ]}
                >
                  {content}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.legend, { borderTopColor: theme.border }]}>
        <Text style={[styles.legendTitle, { color: theme.textPrimary }]}>{t('குறிப்புகள்', 'Calendar Key')}</Text>
        <View style={styles.legendGrid}>
          {legend.map(([ic, col, ta, en]) => (
            <View key={ic} style={[styles.legendChip, { width: chipW, backgroundColor: theme.bgSubtle }]}>
              <View style={[styles.legendDot, { backgroundColor: `${col}22` }]}>
                <CalIcon name={ic} size={14} color={col} />
              </View>
              <Text style={[styles.legendText, { color: theme.textPrimary }]} numberOfLines={1}>
                {t(ta, en)}
              </Text>
            </View>
          ))}
          <View style={[styles.legendChip, { width: chipW, backgroundColor: theme.bgSubtle }]}>
            <View style={[styles.legendDot, { backgroundColor: theme.roseSoft }]}>
              <CalIcon name="circle-medium" size={14} color={theme.rose} />
            </View>
            <Text style={[styles.legendText, { color: theme.textPrimary }]} numberOfLines={1}>
              {t('சந்திராஷ்டமம்', 'Chandrashtamam')}
            </Text>
          </View>
        </View>
        <Text style={[styles.legendNote, { color: theme.textMuted }]}>
          {t('சிறிய எண் = தமிழ் தேதி · சிவப்பு எண் = ஞாயிறு / அரசு விடுமுறை', 'Small number = Tamil date · red number = Sunday / public holiday')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 28, borderWidth: StyleSheet.hairlineWidth, padding: 10, paddingBottom: 14 },
  weekRow: { flexDirection: 'row', borderRadius: 14, paddingVertical: 8, marginBottom: 6 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 12.5, fontWeight: '800' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 64, padding: 2.5 },
  tile: { flex: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  todayTile: { shadowColor: '#2F7FD6', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  num: { fontSize: 15.5, fontWeight: '800', lineHeight: 18 },
  iconSlot: { height: 18, alignItems: 'center', justifyContent: 'center' },
  tamil: { position: 'absolute', bottom: 3, right: 6, fontSize: 10, fontWeight: '700' },
  alertBadge: { position: 'absolute', top: 4, left: 4, width: 10, height: 10, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  alertDot: { width: 5, height: 5, borderRadius: 2.5 },
  legend: { marginTop: 12, paddingTop: 12, paddingHorizontal: 4, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  legendTitle: { fontSize: 13, fontWeight: '800' },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendChip: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 6, minHeight: 38 },
  legendDot: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  legendText: { flex: 1, fontSize: 11.5, fontWeight: '700', lineHeight: 15 },
  legendNote: { fontSize: 11.5, fontWeight: '500', lineHeight: 16 },
});
