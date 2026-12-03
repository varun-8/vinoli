import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { GRAHAS, NAKSHATRAS } from '../../vedic/constants';
import { Reveal } from '../ui';
import { dms } from './parts';

/** Planet position cards: sign, exact degree, dignity, nakshatra pada and its lord. */
export function PlanetsTab() {
  const { theme, t, lang, chart } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const dignityTone = (d: string) =>
    d === 'Exalted' || d === 'Own sign' || d === 'Moolatrikona'
      ? { fg: theme.green, bg: theme.greenSoft }
      : d === 'Debilitated' || d === 'Enemy'
        ? { fg: theme.rose, bg: theme.roseSoft }
        : d === 'Friendly'
          ? { fg: theme.accentBlue, bg: theme.accentBlueSoft }
          : { fg: theme.textMuted, bg: theme.bgSubtle };

  const rows = chart.placements;
  const exalted = rows.filter((p) => p.dignity === 'Exalted').length;
  const own = rows.filter((p) => p.dignity === 'Own sign' || p.dignity === 'Moolatrikona').length;
  const debil = rows.filter((p) => p.dignity === 'Debilitated').length;
  const retro = rows.filter((p) => p.retrograde && p.id !== 'Ra' && p.id !== 'Ke').length;
  const combust = rows.filter((p) => p.combust).length;
  const chips = [
    { n: exalted, ta: 'உச்சம்', en: 'Exalted', fg: theme.green, bg: theme.greenSoft },
    { n: own, ta: 'ஆட்சி', en: 'Own sign', fg: theme.green, bg: theme.greenSoft },
    { n: debil, ta: 'நீசம்', en: 'Debilitated', fg: theme.rose, bg: theme.roseSoft },
    { n: retro, ta: 'வக்ரம்', en: 'Retrograde', fg: theme.amber, bg: theme.amberSoft },
    { n: combust, ta: 'அஸ்தமனம்', en: 'Combust', fg: theme.rose, bg: theme.roseSoft },
  ].filter((c) => c.n > 0);

  return (
    <Reveal style={{ gap: 14 }}>
      <Text style={[styles.h, { color: theme.textPrimary }]}>{t('கிரக நிலைகள்', 'Planetary positions')}</Text>
      {chips.length ? (
        <View style={styles.chipRow}>
          {chips.map((c) => (
            <View key={c.en} style={[styles.chip, { backgroundColor: c.bg }]}>
              <Text style={{ color: c.fg, fontSize: 12, fontWeight: '800' }}>
                {c.n} {L(c.ta, c.en)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.grid}>
        {rows.map((p, idx) => {
          const nak = NAKSHATRAS[p.nakshatraIndex];
          const lord = GRAHAS[nak.lord];
          const tone = dignityTone(p.dignity);
          const isLagna = p.id === 'La';
          return (
            <Reveal key={p.id} delay={Math.min(idx, 8) * 35} distance={8} duration={300} style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={styles.top}>
                <View style={[styles.pBadge, { backgroundColor: p.color + '26' }]}>
                  <Text style={{ color: p.color, fontSize: 12.5, fontWeight: '800' }}>{L(p.taShort, p.id)}</Text>
                </View>
                <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                  {L(p.ta, p.en)}
                </Text>
                {p.retrograde && !isLagna && p.id !== 'Ra' && p.id !== 'Ke' ? (
                  <View style={[styles.rTag, { borderColor: theme.rose }]}>
                    <Text style={{ color: theme.rose, fontSize: 10, fontWeight: '800' }}>R</Text>
                  </View>
                ) : null}
                <View style={{ flex: 1 }} />
                <View style={[styles.house, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '800' }}>{isLagna ? 1 : p.house}</Text>
                </View>
              </View>
              <Text style={[styles.sign, { color: theme.textMuted }]} numberOfLines={1}>
                {L(p.signTa, p.signEn)}
              </Text>
              <Text style={[styles.deg, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                {dms(p.degInSign)}
              </Text>
              <View style={styles.tagRow}>
                {isLagna ? (
                  <View style={[styles.tag, { backgroundColor: theme.bgSubtle }]}>
                    <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '800' }}>{t('லக்னம்', 'Ascendant')}</Text>
                  </View>
                ) : (
                  <View style={[styles.tag, { backgroundColor: tone.bg }]}>
                    <Text style={{ color: tone.fg, fontSize: 11, fontWeight: '800' }}>{L(p.dignityTa, p.dignity)}</Text>
                  </View>
                )}
                {p.combust ? (
                  <View style={[styles.tag, { backgroundColor: theme.roseSoft }]}>
                    <Text style={{ color: theme.rose, fontSize: 11, fontWeight: '800' }}>{t('அஸ்தமனம்', 'Combust')}</Text>
                  </View>
                ) : null}
              </View>
              <View style={[styles.foot, { borderTopColor: theme.border }]}>
                <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '600' }} numberOfLines={1}>
                  {L(nak.ta, nak.en)} · P{p.pada}
                </Text>
                <Text style={{ color: lord.color, fontSize: 11.5, fontWeight: '800' }} numberOfLines={1}>
                  {L(lord.ta, lord.en)}
                </Text>
              </View>
            </Reveal>
          );
        })}
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 99, paddingHorizontal: 13, paddingVertical: 7 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48.5%', borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pBadge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '800', flexShrink: 1 },
  rTag: { borderWidth: 1.5, borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
  house: { minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  sign: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  deg: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, minHeight: 24 },
  tag: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  foot: { marginTop: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, gap: 1 },
});
