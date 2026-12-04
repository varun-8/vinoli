import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { GRAHAS, NAKSHATRAS } from '../../vedic/constants';
import { Card, Reveal } from '../ui';
import { dms } from './parts';

/** Planet positions as one clean list: name, sign and degree, house, dignity, star and pada. */
export function PlanetsTab() {
  const { theme, t, lang, chart } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const dignityColor = (d: string) =>
    d === 'Exalted' || d === 'Own sign' || d === 'Moolatrikona' ? theme.green : d === 'Debilitated' || d === 'Enemy' ? theme.rose : d === 'Friendly' ? theme.accentBlue : theme.textMuted;

  const rows = chart.placements;
  const count = (f: (p: (typeof rows)[number]) => boolean) => rows.filter(f).length;
  const summary = [
    { n: count((p) => p.dignity === 'Exalted'), ta: 'உச்சம்', en: 'Exalted', c: theme.green },
    { n: count((p) => p.dignity === 'Own sign' || p.dignity === 'Moolatrikona'), ta: 'ஆட்சி', en: 'Own sign', c: theme.green },
    { n: count((p) => p.dignity === 'Debilitated'), ta: 'நீசம்', en: 'Debilitated', c: theme.rose },
    { n: count((p) => p.retrograde && p.id !== 'Ra' && p.id !== 'Ke'), ta: 'வக்ரம்', en: 'Retrograde', c: theme.amber },
    { n: count((p) => !!p.combust), ta: 'அஸ்தமனம்', en: 'Combust', c: theme.rose },
  ].filter((s) => s.n > 0);

  return (
    <Reveal style={{ gap: 12 }}>
      <View style={styles.head}>
        <Text style={[styles.h, { color: theme.textPrimary }]}>{t('கிரக நிலைகள்', 'Planetary positions')}</Text>
        {summary.length ? (
          <Text style={styles.sum}>
            {summary.map((s, i) => (
              <Text key={s.en} style={{ color: s.c, fontWeight: '800' }}>
                {i > 0 ? '   ' : ''}● {s.n} {L(s.ta, s.en)}
              </Text>
            ))}
          </Text>
        ) : null}
      </View>

      <Card style={styles.list}>
        {rows.map((p, i) => {
          const nak = NAKSHATRAS[p.nakshatraIndex];
          const lord = GRAHAS[nak.lord];
          const isLagna = p.id === 'La';
          const retro = p.retrograde && !isLagna && p.id !== 'Ra' && p.id !== 'Ke';
          return (
            <Reveal key={p.id} delay={Math.min(i, 9) * 45} distance={10} duration={320} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
              <Text style={[styles.glyph, { color: p.color }]}>{L(p.taShort, p.id)}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                  {L(p.ta, p.en)}
                  {retro ? <Text style={{ color: theme.amber }}>  ℞</Text> : null}
                  {p.combust ? <Text style={{ color: theme.rose, fontSize: 12 }}>  {t('அஸ்தமனம்', 'combust')}</Text> : null}
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
                  {L(p.signTa, p.signEn)} · {dms(p.degInSign)}
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
                  {L(nak.ta, nak.en)} · {t('பாதம்', 'pada')} {p.pada} · <Text style={{ color: lord.color, fontWeight: '800' }}>{L(lord.ta, lord.en)}</Text>
                </Text>
              </View>
              <View style={styles.right}>
                <Text style={[styles.house, { color: theme.textPrimary }]}>
                  <Text style={[styles.houseCap, { color: theme.textMuted }]}>{t('பாவம் ', 'House ')}</Text>
                  {isLagna ? 1 : p.house}
                </Text>
                <Text style={{ color: isLagna ? theme.textMuted : dignityColor(p.dignity), fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
                  {isLagna ? t('லக்னம்', 'Ascendant') : L(p.dignityTa, p.dignity)}
                </Text>
              </View>
            </Reveal>
          );
        })}
      </Card>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  head: { gap: 8 },
  h: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  sum: { fontSize: 12.5, lineHeight: 20 },
  list: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  glyph: { width: 34, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  name: { fontSize: 15.5, fontWeight: '800' },
  sub: { fontSize: 12.5, fontWeight: '500', lineHeight: 18 },
  right: { alignItems: 'flex-end', gap: 3, maxWidth: 110 },
  house: { fontSize: 18, fontWeight: '800' },
  houseCap: { fontSize: 11.5, fontWeight: '600' },
});
