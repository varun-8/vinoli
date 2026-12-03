import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVinnoli } from '../../src/context/AppContext';
import { RASIS } from '../../src/vedic/constants';

type SubTab = 'strength' | 'ashtakavarga' | 'yogas' | 'dasha';

export default function AnalysisScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>('strength');
  const [selectedMaha, setSelectedMaha] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fadeAnim.setValue(0.35);
    Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [subTab, fadeAnim]);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: theme.textPrimary }]}>
          {t('முழு ஜாதக ஆய்வு', 'Deep Analysis')}
        </Text>

        {/* Single Clean iOS Segmented Control */}
        <View style={[styles.segWrap, { backgroundColor: theme.bgSubtle }]}>
          {(
            [
              { id: 'strength', ta: 'பலம்', en: 'Strengths' },
              { id: 'ashtakavarga', ta: 'அஷ்டவர்க்கம்', en: 'SAV 337' },
              { id: 'yogas', ta: 'யோகம்', en: 'Yogas' },
              { id: 'dasha', ta: 'தசை', en: 'Dasha' },
            ] as const
          ).map((item) => {
            const active = subTab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSubTab(item.id)}
                style={[styles.segBtn, active && { backgroundColor: theme.bgSurface }]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? theme.accentBlue : theme.textMuted },
                  ]}
                >
                  {t(item.ta, item.en)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 1. STRENGTHS TABLE */}
        <Animated.View style={{ opacity: fadeAnim }}>
        {subTab === 'strength' && (
          <View style={styles.section}>
            <View style={[styles.summaryStrip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={styles.summaryHalf}>
                <Text style={[styles.miniLabel, { color: theme.textMuted }]}>{t('வலிமையானது', 'STRONGEST')}</Text>
                <Text style={[styles.miniVal, { color: theme.green }]}>
                  {lang === 'ta' ? chart.strongest.ta : chart.strongest.en} (+{chart.strongest.score})
                </Text>
              </View>
              <View style={[styles.vDivider, { backgroundColor: theme.border }]} />
              <View style={styles.summaryHalf}>
                <Text style={[styles.miniLabel, { color: theme.textMuted }]}>{t('பலவீனமானது', 'WEAKEST')}</Text>
                <Text style={[styles.miniVal, { color: theme.rose }]}>
                  {lang === 'ta' ? chart.weakest.ta : chart.weakest.en} ({chart.weakest.score})
                </Text>
              </View>
            </View>

            <View style={[styles.tableCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={[styles.tableHead, { backgroundColor: theme.bgSubtle, borderBottomColor: theme.border }]}>
                <Text style={[styles.th, { flex: 1.2, color: theme.textMuted }]}>{t('கிரகம்', 'GRAHA')}</Text>
                <Text style={[styles.th, { flex: 1.6, color: theme.textMuted }]}>{t('ராசி · பாகை', 'SIGN · DEG')}</Text>
                <Text style={[styles.th, { flex: 1.2, color: theme.textMuted }]}>{t('நிலை', 'DIGNITY')}</Text>
                <Text style={[styles.th, { flex: 0.7, textAlign: 'right', color: theme.textMuted }]}>{t('பலம்', 'PTS')}</Text>
              </View>

              {chart.placements
                .filter((p) => p.id !== 'La')
                .map((p, idx) => (
                  <View
                    key={p.id}
                    style={[
                      styles.tableRow,
                      {
                        borderBottomColor: theme.border,
                        borderBottomWidth: idx === 8 ? 0 : 0.5,
                      },
                    ]}
                  >
                    <View style={{ flex: 1.2 }}>
                      <Text style={[styles.tdBold, { color: theme.textPrimary }]}>
                        {lang === 'ta' ? p.ta : p.en}
                        {p.retrograde && p.id !== 'Ra' && p.id !== 'Ke' ? ' ℞' : ''}
                      </Text>
                      <Text style={[styles.tdSub, { color: theme.textMuted }]}>H{p.house}</Text>
                    </View>
                    <View style={{ flex: 1.6 }}>
                      <Text style={[styles.td, { color: theme.textPrimary }]}>
                        {lang === 'ta' ? p.signTa : p.signEn}
                      </Text>
                      <Text style={[styles.tdSub, { color: theme.textMuted }]}>{p.degFormatted}</Text>
                    </View>
                    <View style={{ flex: 1.2 }}>
                      <Text style={[styles.digText, { color: theme.textMuted }]} numberOfLines={1}>
                        {lang === 'ta' ? p.dignityTa : p.dignity}
                      </Text>
                    </View>
                    <View style={{ flex: 0.7, alignItems: 'flex-end' }}>
                      <Text
                        style={[
                          styles.tdBold,
                          { color: p.score >= 30 ? theme.green : p.score >= 0 ? theme.textPrimary : theme.rose },
                        ]}
                      >
                        {p.score >= 0 ? `+${p.score}` : p.score}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          </View>
        )}

        {/* 2. ASHTAKAVARGA (337 BINDUS) */}
        {subTab === 'ashtakavarga' && (
          <View style={styles.section}>
            <View style={[styles.rowCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <Text style={[styles.miniLabel, { color: theme.textMuted }]}>
                {t('சர்வாஷ்டவர்க்கம் (மொத்த பரல்கள்: 337)', 'SARVASHTAKAVARGA · 337 BINDUS')}
              </Text>
              <Text style={[styles.miniVal, { color: theme.textPrimary, marginTop: 4 }]}>
                {t('உச்ச ராசி:', 'Peak Sign:')}{' '}
                {lang === 'ta' ? chart.ashtakavarga.strongestSign.ta : chart.ashtakavarga.strongestSign.en} (
                {chart.ashtakavarga.strongestSign.bindus})
              </Text>
            </View>

            <View style={styles.savGrid}>
              {chart.ashtakavarga.sav.map((bindus, signIdx) => {
                const strong = bindus >= 28;
                return (
                  <View
                    key={signIdx}
                    style={[
                      styles.savCell,
                      {
                        backgroundColor: theme.bgSurface,
                        borderColor: strong ? theme.accentBlue : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.savSign, { color: theme.textMuted }]}>
                      {lang === 'ta' ? RASIS[signIdx].ta : RASIS[signIdx].code}
                    </Text>
                    <Text style={[styles.savScore, { color: strong ? theme.accentBlue : theme.textPrimary }]}>
                      {bindus}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* 3. YOGAS & DOSHA */}
        {subTab === 'yogas' && (
          <View style={[styles.tableCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            {chart.yogas.map((y, idx) => (
              <View
                key={y.id}
                style={[
                  styles.yogaRow,
                  {
                    borderBottomColor: theme.border,
                    borderBottomWidth: idx === chart.yogas.length - 1 ? 0 : 0.5,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.tdBold, { color: theme.textPrimary }]}>
                    {lang === 'ta' ? y.nameTa : y.nameEn}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: y.category === 'Dosha' && y.present ? theme.rose : y.present ? theme.green : theme.textMuted,
                    }}
                  >
                    {y.present ? t('உள்ளது', 'Active') : t('இல்லை', 'Clear')}
                  </Text>
                </View>
                <Text style={[styles.tdSub, { color: theme.textMuted, marginTop: 3 }]}>
                  {lang === 'ta' ? y.descriptionTa : y.descriptionEn}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* 4. DASHA */}
        {subTab === 'dasha' && (
          <View style={styles.section}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip}>
              {chart.dasha.mahadashas.map((m, idx) => (
                <Pressable
                  key={m.lord + m.startIso}
                  onPress={() => setSelectedMaha(idx)}
                  style={[
                    styles.mahaChip,
                    {
                      backgroundColor: selectedMaha === idx ? theme.accentBlue : theme.bgSurface,
                      borderColor: selectedMaha === idx ? theme.accentBlue : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selectedMaha === idx ? '#FFF' : theme.textPrimary,
                    }}
                  >
                    {lang === 'ta' ? m.lordTa : m.lordEn} ({m.startIso.slice(0, 4)}–{m.endIso.slice(0, 4)})
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={[styles.tableCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={[styles.tableHead, { backgroundColor: theme.bgSubtle, borderBottomColor: theme.border }]}>
                <Text style={[styles.th, { flex: 1, color: theme.textMuted }]}>{t('புத்தி', 'BHUKTI')}</Text>
                <Text style={[styles.th, { flex: 1, textAlign: 'right', color: theme.textMuted }]}>{t('காலம்', 'PERIOD')}</Text>
              </View>
              {chart.dasha.mahadashas[selectedMaha]?.subPeriods?.map((b, idx, arr) => (
                <View
                  key={b.lord + b.startIso}
                  style={[
                    styles.tableRow,
                    {
                      borderBottomColor: theme.border,
                      borderBottomWidth: idx === arr.length - 1 ? 0 : 0.5,
                    },
                  ]}
                >
                  <Text style={[styles.tdBold, { flex: 1, color: theme.textPrimary }]}>
                    {lang === 'ta' ? `${b.lordTa} புத்தி` : `${b.lordEn} Bhukti`}
                  </Text>
                  <Text style={[styles.tdSub, { flex: 1, textAlign: 'right', color: theme.textMuted }]}>
                    {b.startIso.slice(0, 10)} → {b.endIso.slice(0, 10)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 100 },
  heading: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  segWrap: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segText: { fontSize: 12, fontWeight: '700' },
  section: { gap: 12 },
  summaryStrip: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 0.5,
    padding: 14,
    alignItems: 'center',
  },
  summaryHalf: { flex: 1, alignItems: 'center', gap: 3 },
  vDivider: { width: 0.5, height: 32 },
  miniLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  miniVal: { fontSize: 15, fontWeight: '700' },
  tableCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 0.5 },
  th: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11 },
  td: { fontSize: 12, fontWeight: '600' },
  tdBold: { fontSize: 13, fontWeight: '700' },
  tdSub: { fontSize: 11, marginTop: 1 },
  digText: { fontSize: 11, fontWeight: '600' },
  rowCard: { borderRadius: 16, borderWidth: 0.5, padding: 14 },
  yogaRow: { paddingHorizontal: 14, paddingVertical: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  savGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  savCell: { width: '23%', borderRadius: 14, borderWidth: 0.5, padding: 10, alignItems: 'center' },
  savSign: { fontSize: 10, fontWeight: '700' },
  savScore: { fontSize: 18, fontWeight: '700', marginTop: 3 },
  pillStrip: { gap: 8 },
  mahaChip: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
});
