import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVinnoli } from '../../src/context/AppContext';
import { RASIS } from '../../src/vedic/constants';
import { Card, Reveal, ScreenTitle, Segmented } from '../../src/components/ui';

type SubTab = 'strength' | 'ashtakavarga' | 'yogas' | 'dasha';

export default function AnalysisScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>('strength');
  const [selectedMaha, setSelectedMaha] = useState(0);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenTitle
          title={t('முழு ஜாதக ஆய்வு', 'Deep Analysis')}
          subtitle={`${chart.input.name} · ${lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en} ${t('லக்னம்', 'Lagna')}`}
        />

        <Reveal delay={60}>
          <Segmented
            options={[
              { id: 'strength', label: t('பலம்', 'Strengths') },
              { id: 'ashtakavarga', label: t('அஷ்டவர்க்கம்', 'SAV 337') },
              { id: 'yogas', label: t('யோகம்', 'Yogas') },
              { id: 'dasha', label: t('தசை', 'Dasha') },
            ]}
            value={subTab}
            onChange={setSubTab}
          />
        </Reveal>

        {/* 1. STRENGTHS TABLE */}
        <Reveal key={subTab} distance={12} duration={320}>
        {subTab === 'strength' && (
          <View style={styles.section}>
            <Card style={styles.summaryStrip}>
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
            </Card>

            <Card style={styles.tableCard}>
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
                        borderBottomWidth: idx === 8 ? 0 : StyleSheet.hairlineWidth,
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
            </Card>
          </View>
        )}

        {/* 2. ASHTAKAVARGA (337 BINDUS) */}
        {subTab === 'ashtakavarga' && (
          <View style={styles.section}>
            <Card style={styles.rowCard}>
              <Text style={[styles.miniLabel, { color: theme.textMuted }]}>
                {t('சர்வாஷ்டவர்க்கம் (மொத்த பரல்கள்: 337)', 'SARVASHTAKAVARGA · 337 BINDUS')}
              </Text>
              <Text style={[styles.miniVal, { color: theme.textPrimary, marginTop: 4 }]}>
                {t('உச்ச ராசி:', 'Peak Sign:')}{' '}
                {lang === 'ta' ? chart.ashtakavarga.strongestSign.ta : chart.ashtakavarga.strongestSign.en} (
                {chart.ashtakavarga.strongestSign.bindus})
              </Text>
            </Card>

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
                    <View style={[styles.savBarTrack, { backgroundColor: theme.bgSubtle }]}>
                      <View
                        style={[
                          styles.savBar,
                          {
                            width: `${Math.min(100, (bindus / 40) * 100)}%`,
                            backgroundColor: strong ? theme.accentBlue : theme.textMuted,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* 3. YOGAS & DOSHA */}
        {subTab === 'yogas' && (
          <Card style={styles.tableCard}>
            {chart.yogas.map((y, idx) => (
              <View
                key={y.id}
                style={[
                  styles.yogaRow,
                  {
                    borderBottomColor: theme.border,
                    borderBottomWidth: idx === chart.yogas.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={[styles.tdBold, { color: theme.textPrimary }]}>
                      {lang === 'ta' ? y.nameTa : y.nameEn}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.yogaPill,
                      {
                        backgroundColor: !y.present
                          ? theme.bgSubtle
                          : y.category === 'Dosha' || y.category === 'Combustion'
                            ? theme.roseSoft
                            : theme.greenSoft,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: !y.present
                          ? theme.textMuted
                          : y.category === 'Dosha' || y.category === 'Combustion'
                            ? theme.rose
                            : theme.green,
                      }}
                    >
                      {y.present ? t('உள்ளது', 'Active') : t('இல்லை', 'Clear')}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.tdSub, { color: theme.textMuted, marginTop: 5, lineHeight: 17 }]}>
                  {lang === 'ta' ? y.descriptionTa : y.descriptionEn}
                </Text>
              </View>
            ))}
          </Card>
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

            <Card style={styles.tableCard}>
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
                      borderBottomWidth: idx === arr.length - 1 ? 0 : StyleSheet.hairlineWidth,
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
            </Card>
          </View>
        )}
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 150 },
  heading: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  segWrap: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segText: { fontSize: 12, fontWeight: '700' },
  section: { gap: 12 },
  summaryStrip: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  summaryHalf: { flex: 1, alignItems: 'center', gap: 3 },
  vDivider: { width: 0.5, height: 32 },
  miniLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  miniVal: { fontSize: 15, fontWeight: '700' },
  tableCard: { overflow: 'hidden' },
  tableHead: { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  th: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11 },
  td: { fontSize: 12, fontWeight: '600' },
  tdBold: { fontSize: 13, fontWeight: '700' },
  tdSub: { fontSize: 11, marginTop: 1 },
  digText: { fontSize: 11, fontWeight: '600' },
  rowCard: { padding: 16 },
  yogaRow: { paddingHorizontal: 14, paddingVertical: 12 },
  yogaPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  savGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  savCell: { width: '23.2%', borderRadius: 14, borderWidth: 0.5, padding: 10, alignItems: 'center' },
  savBarTrack: { height: 4, borderRadius: 2, width: '100%', marginTop: 6, overflow: 'hidden' },
  savBar: { height: 4, borderRadius: 2 },
  savSign: { fontSize: 10, fontWeight: '700' },
  savScore: { fontSize: 18, fontWeight: '700', marginTop: 3 },
  pillStrip: { gap: 8 },
  mahaChip: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
});
