import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { Holiday } from '../../services/holidays';
import { MonthCell, VRATAM_EMOJI, VRATAM_META, VratamType, WEEKDAYS_EN, WEEKDAYS_TA } from './meta';

interface Item {
  dateStr: string;
  day: number;
  weekday: number;
  tamil: string;
  entries: { emoji: string; text: string; color?: string }[];
}

/** Every vratam, festival and holiday of the visible month in one tidy list. Tap a row to open that day. */
export function MonthAgenda({ cells, holidayMap, onOpenDay }: { cells: (MonthCell | null)[]; holidayMap: Record<string, Holiday[]>; onOpenDay: (d: string) => void }) {
  const { lang, theme, t } = useVinnoli();
  const items = useMemo(() => {
    const out: Item[] = [];
    cells.forEach((c, idx) => {
      if (!c) return;
      const entries: Item['entries'] = [];
      if (c.vratamType) {
        const m = VRATAM_META[c.vratamType as VratamType];
        entries.push({ emoji: VRATAM_EMOJI[c.vratamType as VratamType], text: lang === 'ta' ? m.nameTa : m.nameEn, color: m.fixedColor });
      }
      (holidayMap[c.dateStr] ?? []).forEach((h) => entries.push({ emoji: h.kind === 'public' ? '🎉' : '🪔', text: lang === 'ta' && h.nameTa ? h.nameTa : h.name }));
      (c.festivalNames ?? []).forEach((f) => {
        const name = lang === 'ta' ? f.ta : f.en;
        if (!entries.some((e) => e.text === name || e.text === f.en || e.text === f.ta)) entries.push({ emoji: '🪔', text: name });
      });
      if (c.tamilDay === 1) entries.push({ emoji: '☀️', text: t(`${c.tamilMonthTa} மாதப் பிறப்பு`, `${c.tamilMonthTa} month begins`) });
      if (entries.length) out.push({ dateStr: c.dateStr, day: c.day, weekday: idx % 7, tamil: `${c.tamilMonthTa} ${c.tamilDay}`, entries });
    });
    return out;
  }, [cells, holidayMap, lang, t]);

  if (!items.length) return null;
  const wk = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;
  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <Text style={[styles.title, { color: theme.textPrimary }]}>📅 {t('இந்த மாத விசேஷங்கள்', 'This month’s special days')}</Text>
      {items.map((it, i) => (
        <Pressable
          key={it.dateStr}
          onPress={() => onOpenDay(it.dateStr)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }, pressed && { backgroundColor: theme.bgSubtle }]}
        >
          <View style={[styles.dateBox, { backgroundColor: theme.bgSubtle }]}>
            <Text style={[styles.dateNum, { color: it.weekday === 0 ? theme.rose : theme.textPrimary }]}>{it.day}</Text>
            <Text style={[styles.dateWk, { color: theme.textMuted }]}>{wk[it.weekday]}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            {it.entries.map((e, ei) => (
              <Text key={`${ei}-${e.text}`} style={[styles.entry, { color: e.color ?? theme.textPrimary }]} numberOfLines={2}>
                {e.emoji} {e.text}
              </Text>
            ))}
            <Text style={[styles.tamil, { color: theme.textMuted }]}>{it.tamil}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, paddingTop: 16, paddingBottom: 6, overflow: 'hidden' },
  title: { fontSize: 16, fontWeight: '800', paddingHorizontal: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 11 },
  dateBox: { width: 48, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontSize: 18, fontWeight: '800', lineHeight: 21 },
  dateWk: { fontSize: 11, fontWeight: '700' },
  entry: { fontSize: 14, fontWeight: '800', lineHeight: 19 },
  tamil: { fontSize: 11.5, fontWeight: '600' },
});
