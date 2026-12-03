import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ban, Clock, Compass, Moon, Navigation, Sparkles, Star, Sunrise } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { DayData, VRATAM_EMOJI, VratamType } from './meta';

type IconType = React.ComponentType<{ size?: number; color?: string }>;

const rng = (s: { startTime: string; endTime: string }) => `${s.startTime}–${s.endTime}`;

/** Compact summary of the selected day shown under the month grid. Tapping opens the full sheet. */
export function DaySummary({ day, onPress }: { day: DayData; onPress: () => void }) {
  const { lang, theme, t } = useVinnoli();
  const { panchangam: p, extras, holidays, meta, dateStr, details: dt } = day;
  const till = (u: string) => `${t('வரை', 'till')} ${u.toUpperCase()}`;

  const dayNum = Number(dateStr.slice(8));
  const monLong = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' });
  const yearName = lang === 'ta' ? extras.tamilYearTa : extras.tamilYearEn;
  const goodDay = p.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);
  const holidayName = (h: { name: string; nameTa?: string }) => (lang === 'ta' && h.nameTa ? h.nameTa : h.name);

  const rows: { icon: IconType; label: string; value: string }[] = [
    { icon: Moon, label: t('திதி', 'Tithi'), value: `${p.tithi.ta} (${p.tithi.pakshaTa}) · ${till(dt.tithiEnd.until)}` },
    { icon: Star, label: t('நட்சத்திரம்', 'Nakshatra'), value: `${p.nakshatra.ta} · ${till(dt.nakshatraEnd.until)}` },
    { icon: Sparkles, label: t('யோகம்', 'Yogam'), value: `${p.yoga.ta} · ${till(dt.yogaEnd.until)}` },
    { icon: Compass, label: t('கரணம்', 'Karanam'), value: `${p.karana.ta} · ${till(dt.karanaEnd.until)}` },
    { icon: Sunrise, label: t('சூரியன்', 'Sun'), value: `↑ ${p.sunrise.toUpperCase()}  ↓ ${dt.sunset.toUpperCase()}` },
    { icon: Moon, label: t('சந்திரன்', 'Moon'), value: `↑ ${dt.moonrise?.toUpperCase() ?? '—'}  ↓ ${dt.moonset?.toUpperCase() ?? '—'}` },
  ];
  const note = [
    meta ? t(meta.nameTa, meta.nameEn) : '',
    ...holidays.map(holidayName),
    extras.tamilDay === 1 ? t('மாதப் பிறப்பு', 'Tamil month begins') : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const noteEmoji = meta ? VRATAM_EMOJI[extras.vratamType as VratamType] : holidays.length ? '🪔' : '☀️';

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('நாள் விவரம்', 'Day details')}>
      <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>
              {t('தமிழ் தேதி', 'Tamil date')}: {extras.tamilDay} · {extras.tamilMonthTa}
            </Text>
            <Text style={styles.year}>{yearName}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.day}>{dayNum}</Text>
            <Text style={styles.month}>{monLong}</Text>
          </View>
        </View>

        <View style={{ gap: 9 }}>
          {rows.map((r) => (
            <View key={r.label} style={styles.row}>
              <r.icon size={16} color="rgba(255,255,255,0.85)" />
              <Text style={styles.label}>{r.label}:</Text>
              <Text style={styles.value} numberOfLines={2}>
                {r.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Clock size={16} color="rgba(255,255,255,0.85)" />
          <Text style={styles.label}>{t('நல்லது', 'Good')}:</Text>
          <Text style={[styles.value, { flex: 1 }]} numberOfLines={2}>
            {goodDay.map(rng).join('  |  ') || '—'}
          </Text>
        </View>

        <View style={styles.chipRow}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              {t('ராகு', 'Rahu')} {p.rahuKalam.start}–{p.rahuKalam.end}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              {t('எமம்', 'Yama')} {p.yamagandam.start}–{p.yamagandam.end}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              {t('குளிகை', 'Kuligai')} {p.kuligai.start}–{p.kuligai.end}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <Navigation size={15} color="rgba(255,255,255,0.85)" />
          <Text style={styles.label}>{t('சூலம்', 'Soolam')}:</Text>
          <Text style={styles.value}>{extras.soolamTa}</Text>
          <Ban size={15} color="rgba(255,255,255,0.85)" style={{ marginLeft: 8 }} />
          <Text style={styles.label}>{t('சந்திராஷ்டமம்', 'Chandrashtamam')}:</Text>
          <Text style={[styles.value, { flex: 1 }]} numberOfLines={1}>
            {extras.chandrashtamamTa}
          </Text>
        </View>

        {note ? (
          <View style={styles.note}>
            <Text style={styles.noteEmoji}>{noteEmoji}</Text>
            <Text style={styles.noteText}>{note}</Text>
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, padding: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  eyebrow: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600' },
  year: { color: '#FFF', fontSize: 24, fontWeight: '800', marginTop: 2 },
  day: { color: '#FFF', fontSize: 40, fontWeight: '800', lineHeight: 44 },
  month: { color: 'rgba(255,255,255,0.9)', fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '500' },
  value: { color: '#FFF', fontSize: 14, fontWeight: '800', flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.35)' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 14, padding: 12 },
  noteEmoji: { fontSize: 20 },
  noteText: { color: '#FFF', fontSize: 13.5, fontWeight: '600', flex: 1, lineHeight: 19 },
});
