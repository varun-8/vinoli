import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { DayData, moonPhaseEmoji, VRATAM_EMOJI, VratamType } from './meta';

const rng = (s: { startTime: string; endTime: string }) => `${s.startTime}–${s.endTime}`;

function Tile({ emoji, label, value, sub }: { emoji: string; label: string; value: string; sub: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>
        {emoji} {label}
      </Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.tileSub} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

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
  const phase = moonPhaseEmoji(p.tithi.index, p.tithi.pakshaEn.startsWith('Shukla'));

  const badges = [
    dt.amritaSiddha ? `✨ ${t('அமிர்த சித்த யோகம்', 'Amrita Siddha Yogam')}` : '',
    dt.agniNakshatram ? `🔥 ${t('அக்னி நட்சத்திரம்', 'Agni Nakshatram')}` : '',
    extras.tamilDay === 1 ? `☀️ ${t('மாதப் பிறப்பு', 'Month begins')}` : '',
  ].filter(Boolean);
  const events = [meta ? `${VRATAM_EMOJI[extras.vratamType as VratamType]} ${t(meta.nameTa, meta.nameEn)}` : '', ...holidays.map((h) => `🪔 ${holidayName(h)}`)].filter(Boolean);

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('நாள் விவரம்', 'Day details')}>
      <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <Text pointerEvents="none" style={styles.watermark}>
          {phase}
        </Text>
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>
              {p.vara.ta} · {extras.tamilMonthTa} {extras.tamilDay}
            </Text>
            <Text style={styles.year}>{yearName}</Text>
            <Text style={styles.sub}>
              {extras.rituTa} · {extras.ayanaTa}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.day}>{dayNum}</Text>
            <Text style={styles.month}>{monLong}</Text>
          </View>
        </View>

        {badges.length || events.length ? (
          <View style={styles.chipRow}>
            {[...events, ...badges].map((b) => (
              <View key={b} style={styles.badge}>
                <Text style={styles.badgeText}>{b}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.grid}>
          <Tile emoji={phase} label={t('திதி', 'Tithi')} value={p.tithi.ta} sub={`${p.tithi.pakshaTa} · ${till(dt.tithiEnd.until)}`} />
          <Tile emoji="⭐" label={t('நட்சத்திரம்', 'Nakshatra')} value={p.nakshatra.ta} sub={till(dt.nakshatraEnd.until)} />
          <Tile emoji="🔮" label={t('யோகம்', 'Yogam')} value={p.yoga.ta} sub={till(dt.yogaEnd.until)} />
          <Tile emoji="🌗" label={t('கரணம்', 'Karanam')} value={p.karana.ta} sub={till(dt.karanaEnd.until)} />
        </View>

        <View style={styles.sunMoon}>
          <Text style={styles.smItem}>
            🌅 {p.sunrise.toUpperCase()}
          </Text>
          <Text style={styles.smItem}>🌇 {dt.sunset.toUpperCase()}</Text>
          <Text style={styles.smItem}>🌙 {dt.moonrise?.toUpperCase() ?? '—'}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.line}>
          ✨ {t('நல்ல நேரம்', 'Good time')}: <Text style={styles.lineVal}>{goodDay.map(rng).join('  |  ') || '—'}</Text>
        </Text>

        <View style={styles.chipRow}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              🔴 {t('ராகு', 'Rahu')} {p.rahuKalam.start}–{p.rahuKalam.end}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              🟠 {t('எமம்', 'Yama')} {p.yamagandam.start}–{p.yamagandam.end}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              🟣 {t('குளிகை', 'Kuligai')} {p.kuligai.start}–{p.kuligai.end}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.line, { flex: 1 }]} numberOfLines={2}>
            🧭 {t('சூலம்', 'Soolam')}: <Text style={styles.lineVal}>{extras.soolamTa}</Text>
            {'   '}🚫 {t('சந்திராஷ்டமம்', 'Chandrashtamam')}: <Text style={styles.lineVal}>{extras.chandrashtamamTa}</Text>
          </Text>
          <View style={styles.more}>
            <Text style={styles.moreText}>{t('முழு விவரம்', 'Full details')}</Text>
            <ChevronRight size={14} color="#FFF" />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, padding: 18, gap: 14, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -14, bottom: -22, fontSize: 130, opacity: 0.12 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  eyebrow: { color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '700' },
  year: { color: '#FFF', fontSize: 23, fontWeight: '800', marginTop: 2 },
  sub: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  day: { color: '#FFF', fontSize: 42, fontWeight: '800', lineHeight: 46 },
  month: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.5%', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  tileLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11.5, fontWeight: '700' },
  tileValue: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  tileSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11.5, fontWeight: '600' },
  sunMoon: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.16)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  smItem: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.35)' },
  line: { color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '600', lineHeight: 19 },
  lineVal: { color: '#FFF', fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  badge: { backgroundColor: 'rgba(255,255,255,0.26)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  footer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingLeft: 12, paddingRight: 8, paddingVertical: 7 },
  moreText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
});
