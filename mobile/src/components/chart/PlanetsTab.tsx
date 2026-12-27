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
              <View style={[styles.glyphBadge, { backgroundColor: theme.accentBlueSoft }]}>
                <Text style={[styles.glyph, { color: theme.accentBlue }]}>{L(p.taShort, p.id)}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.name, { color: theme.textPrimary }]}>
                  {L(p.ta, p.en)}
                  {retro ? <Text style={{ color: theme.amber }}>  ℞</Text> : null}
                  {p.combust ? <Text style={{ color: theme.rose, fontSize: 12 }}>  {t('அஸ்தமனம்', 'combust')}</Text> : null}
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  {L(p.signTa, p.signEn)} · {dms(p.degInSign)}
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  {L(nak.ta, nak.en)} · {t('பாதம்', 'pada')} {p.pada} · <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{L(lord.ta, lord.en)}</Text>
                </Text>
                <View style={styles.metadata}>
                  <Text style={[styles.pill, { color: theme.textPrimary, backgroundColor: theme.bgSubtle }]}>
                    {t('பாவம்', 'House')} {isLagna ? 1 : p.house}
                  </Text>
                  <Text style={[styles.pill, { color: isLagna ? theme.textMuted : dignityColor(p.dignity), backgroundColor: theme.bgSubtle }]}>
                    {isLagna ? t('லக்னம்', 'Ascendant') : L(p.dignityTa, p.dignity)}
                  </Text>
                </View>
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
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  glyphBadge: { minWidth: 40, minHeight: 40, borderRadius: 13, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontSize: 18, fontWeight: '900', textAlign: 'center' },
  name: { fontSize: 15.5, fontWeight: '800' },
  sub: { fontSize: 12.5, fontWeight: '500', lineHeight: 18 },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  pill: { fontSize: 11.5, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
});
