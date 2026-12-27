import React, { useEffect, useState } from 'react';
import { Heart, ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';
import { CalIcon, CalIconName } from './CalIcon';
import { chooseDayMarker } from './dayMarkerSelection';
import { calendarMarriageMuhurtham } from './marriageMuhurtham';

interface Props {
  cells: (MonthCell | null)[];
  todayStr: string;
  selectedDate: string;
  holidayMap: Record<string, Holiday[]>;
  onSelect: (dateStr: string) => void;
}

export const DayGrid = React.memo(function DayGrid({ cells, todayStr, selectedDate, holidayMap, onSelect }: Props) {
  const { theme, lang, t, location } = useVinnoli();
  const { lat, lng, timezone } = location;
  const [showLegend, setShowLegend] = useState(false);
  const dates = cells.flatMap((cell) => cell ? [cell.dateStr] : []).join(',');
  const monthKey = `${lat}:${lng}:${timezone}:${dates}`;
  const [monthResult, setMonthResult] = useState<{ key: string; favourable: Set<string>; failed: boolean } | null>(null);
  const results = monthResult?.key === monthKey ? monthResult : null;

  useEffect(() => {
    if (!dates || monthResult?.key === monthKey) return;
    const remaining = dates.split(',');
    const favourable = new Set<string>();
    let failed = false;
    let index = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      // Leave time for scrolling and month transitions between small batches.
      const stop = Math.min(index + 3, remaining.length);
      for (; index < stop; index++) {
        const date = remaining[index];
        try {
          if (calendarMarriageMuhurtham(date, lat, lng, timezone).favourable) favourable.add(date);
        } catch {
          failed = true;
        }
      }
      if (index < remaining.length) timer = setTimeout(step, 16);
      else setMonthResult({ key: monthKey, favourable, failed });
    };
    timer = setTimeout(step, 16);
    return () => clearTimeout(timer);
  }, [dates, monthKey, monthResult?.key, lat, lng, timezone]);
  const weekdays = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;
  const legend: [CalIconName, string, string, string, string][] = [
    ['festival', theme.gold, theme.goldSoft, 'விழா', 'Festival'],
    ['holiday', theme.accentBlue, theme.accentBlueSoft, 'விடுமுறை', 'Holiday'],
    ['caution', theme.rose, theme.roseSoft, 'சந்திராஷ்டமம்', 'Chandrashtamam'],
    ['full', theme.gold, theme.goldSoft, 'பௌர்ணமி', 'Full moon'],
    ['new', theme.indigo, theme.bgSubtle, 'அமாவாசை', 'New moon'],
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
          // Keep one glyph per date. A lunar phase gets its own symbol;
          // holiday, festival and caution still show through the cell tint and day details.
          const markerKind = chooseDayMarker({
            holiday: isPublic, festival: Boolean(cell.festival || hol.length),
            personalAlert: Boolean(cell.chandraAlert), observance: Boolean(vratam),
          });
          const phase = vratam === 'purnima' ? 'full' : vratam === 'amavasya' ? 'new' : null;
          const marker = legend.find(([kind]) => kind === (phase ?? markerKind));
          const highlight = legend.find(([kind]) => kind === (markerKind === 'observance' ? (phase ?? markerKind) : markerKind));
          const favourable = results?.favourable.has(cell.dateStr);
          const note = [
            favourable ? t('பொது திருமண முகூர்த்தம் சாதகம்', 'Generally favourable for marriage') : '',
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
                  backgroundColor: isToday ? theme.gradientPrimary[0] : isSelected ? theme.accentBlueSoft : pressed ? theme.bgSubtle : highlight?.[2] ?? (favourable ? theme.greenSoft : 'transparent'),
                  borderColor: isSelected && !isToday ? theme.accentBlue : 'transparent',
                }]}>
                  {favourable ? (
                    <View pointerEvents="none" style={styles.muhurthamMarker}>
                      <Heart size={9} color={isToday ? '#FFF' : theme.green} fill={isToday ? '#FFF' : theme.green} />
                    </View>
                  ) : null}
                  <Text style={[styles.num, { color: isToday ? '#FFF' : idx % 7 === 0 || isPublic ? theme.rose : theme.textPrimary }]}>{cell.day}</Text>
                  <View style={styles.secondary}>
                    {cell.tamilDay > 0 ? <Text style={[styles.tamil, { color: isToday ? '#FFF' : cell.tamilDay === 1 ? theme.accentBlue : theme.textMuted }]}>{cell.tamilDay}</Text> : null}
                    {marker && <CalIcon name={marker[0]} size={13} color={isToday ? '#FFF' : marker[1]} />}
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.legend, { borderTopColor: theme.border }]}>
        <View style={styles.muhurthamKey}>
          <View style={[styles.legendBadge, { backgroundColor: theme.greenSoft }]}>
            <Heart size={13} color={theme.green} fill={theme.green} />
          </View>
          <Text style={[styles.legendText, { color: theme.textPrimary }]}>{t('பொது திருமண முகூர்த்த நாள்', 'General wedding Muhurtham day')}</Text>
        </View>
        <Text accessibilityLiveRegion="polite" style={[styles.legendText, { color: theme.textMuted }]}>
          {!results ? t('முகூர்த்த நாட்களைக் கணக்கிடுகிறோம்…', 'Checking Muhurtham dates…')
            : results.failed ? t('சில நாட்களைச் சரிபார்க்க முடியவில்லை', 'Some dates could not be checked')
            : results.favourable.size ? t('நாள் விவரங்களைத் திறக்க தேதியைத் தொடவும்', 'Tap a marked date for details')
            : t('இந்த மாதத்தில் சாதகமான நாள் கிடைக்கவில்லை', 'No generally favourable date this month')}
        </Text>
        <Pressable onPress={() => setShowLegend((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: showLegend }} style={styles.legendToggle}>
          <Text style={[styles.legendTitle, { color: theme.textPrimary }]}>{t('குறியீடுகள்', 'Calendar key')}</Text>
          <View style={styles.legendPreview}>
            <CalIcon name="festival" size={14} color={theme.gold} />
            <CalIcon name="full" size={14} color={theme.gold} />
            <CalIcon name="new" size={14} color={theme.indigo} />
          </View>
          {showLegend ? <ChevronUp size={17} color={theme.textMuted} /> : <ChevronDown size={17} color={theme.textMuted} />}
        </Pressable>
        {showLegend ? <>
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
        </> : null}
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
  muhurthamKey: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  muhurthamMarker: { position: 'absolute', right: 3, top: 3 },
  weekRow: { flexDirection: 'row', borderRadius: 13, paddingVertical: 8, marginBottom: 5 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', minHeight: 59, padding: 1.5 },
  tile: { flex: 1, minHeight: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, gap: 1 },
  num: { fontSize: 16, fontWeight: '800', lineHeight: 19 },
  secondary: { minHeight: 13, flexDirection: 'row', alignItems: 'center', gap: 2 },
  tamil: { fontSize: 10, fontWeight: '700', lineHeight: 13 },
  legend: { marginTop: 9, paddingTop: 9, paddingBottom: 4, paddingHorizontal: 3, gap: 7, borderTopWidth: StyleSheet.hairlineWidth },
  legendToggle: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendPreview: { flexDirection: 'row', gap: 7, marginLeft: 'auto' },
  legendTitle: { fontSize: 13, fontWeight: '800', flexShrink: 1 },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', flexBasis: '45%', flexGrow: 1, gap: 5, padding: 5, borderRadius: 11 },
  legendBadge: { width: 23, height: 23, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  legendText: { flexShrink: 1, fontSize: 11.5, fontWeight: '600' },
});
