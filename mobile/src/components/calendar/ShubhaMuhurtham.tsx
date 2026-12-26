import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Briefcase, Heart, Home, Plane, Sparkles } from 'lucide-react-native';
import { useVinnoli, useVinnoliAppearance } from '../../context/AppContext';
import { findMuhurthamDays, MUHURTHAM_RULES, MuhurthamActivity, MuhurthamRating } from '../../vedic/muhurtham';
import { Card } from '../ui';
import { pad } from './meta';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export const SHUBHA_ACTIVITIES: { id: MuhurthamActivity; icon: IconType }[] = [
  { id: 'marriage', icon: Heart },
  { id: 'griha', icon: Home },
  { id: 'business', icon: Briefcase },
  { id: 'travel', icon: Plane },
];

/** Colour + label for a muhurtham rating, shared by the month card and the day sheet. */
export function useRatingMeta() {
  const { theme } = useVinnoliAppearance();
  return (r: MuhurthamRating) =>
    r === 'excellent'
      ? { color: theme.green, soft: theme.greenSoft, ta: 'மிக உத்தமம்', en: 'Excellent' }
      : r === 'good'
        ? { color: theme.gold, soft: theme.goldSoft, ta: 'நன்று', en: 'Good' }
        : r === 'fair'
          ? { color: theme.amber, soft: theme.amberSoft, ta: 'மத்திமம்', en: 'Fair' }
          : { color: theme.rose, soft: theme.roseSoft, ta: 'தவிர்க்கவும்', en: 'Avoid' };
}

/** Shubha Muhurtham days of the viewed month, filtered by activity. Tap a day to open its full details. */
export function ShubhaMuhurtham({ year, month, onOpenDay }: { year: number; month: number; onOpenDay: (dateStr: string) => void }) {
  const { theme, t, lang, location, chart } = useVinnoli();
  const [activity, setActivity] = useState<MuhurthamActivity>('marriage');
  const ratingMeta = useRatingMeta();

  const days = useMemo(() => {
    const count = new Date(year, month + 1, 0).getDate();
    return findMuhurthamDays(activity, `${year}-${pad(month + 1)}-01`, count, location.lat, location.lng, location.timezone, chart.moonSign.index, chart.nakshatra.index).filter(
      (d) => d.rating === 'excellent' || d.rating === 'good'
    );
  }, [activity, year, month, location.lat, location.lng, location.timezone, chart.moonSign.index, chart.nakshatra.index]);

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.headIcon, { backgroundColor: theme.greenSoft }]}>
          <Sparkles size={18} color={theme.green} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('சுப முகூர்த்தம்', 'Shubha Muhurtham')}</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>{t('இந்த மாதத்தின் சுப நாட்கள் (உங்கள் தாரா/சந்திர பலத்துடன்)', 'Auspicious days this month, matched to your Tarabala')}</Text>
        </View>
      </View>

      <View style={styles.chips}>
        {SHUBHA_ACTIVITIES.map(({ id, icon: Icon }) => {
          const on = id === activity;
          const r = MUHURTHAM_RULES[id];
          return (
            <Pressable
              key={id}
              onPress={() => setActivity(id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, { backgroundColor: on ? theme.accentBlue : theme.bgSubtle }]}
            >
              <Icon size={14} color={on ? '#FFF' : theme.textMuted} strokeWidth={2.4} />
              <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 12.5, fontWeight: '800' }}>{lang === 'ta' ? r.nameTa.split(' ')[0] : r.nameEn.split(' ')[0]}</Text>
            </Pressable>
          );
        })}
      </View>

      {days.length === 0 ? (
        <Text style={[styles.empty, { color: theme.textMuted }]}>{t('இந்த மாதத்தில் உகந்த நாட்கள் இல்லை — அடுத்த மாதத்தைப் பாருங்கள்.', 'No strongly favourable days this month — try the next month.')}</Text>
      ) : (
        <View style={{ gap: 8 }}>
          {days.map((d) => {
            const rm = ratingMeta(d.rating);
            return (
              <Pressable key={d.dateStr} onPress={() => onOpenDay(d.dateStr)} accessibilityRole="button" style={[styles.row, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.dateBox, { backgroundColor: rm.soft }]}>
                  <Text style={{ color: rm.color, fontSize: 18, fontWeight: '800' }}>{Number(d.dateStr.slice(8))}</Text>
                  <Text style={{ color: rm.color, fontSize: 10, fontWeight: '800' }}>{(lang === 'ta' ? d.weekdayTa : d.weekdayEn).slice(0, 3)}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {lang === 'ta' ? d.nakshatraTa : d.nakshatraEn} · {lang === 'ta' ? d.tithiTa : d.tithiEn}
                  </Text>
                  <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
                    {lang === 'ta' ? d.pakshaTa : d.pakshaEn} · {lang === 'ta' ? d.yogaTa : d.yogaEn}
                  </Text>
                </View>
                <View style={[styles.tag, { backgroundColor: rm.soft }]}>
                  <Text style={{ color: rm.color, fontSize: 11, fontWeight: '800' }}>{lang === 'ta' ? rm.ta : rm.en}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 11.5, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8 },
  empty: { fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 10 },
  dateBox: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '800' },
  tag: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
});
