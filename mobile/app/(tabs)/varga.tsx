import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Filter } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { MobileVedicChart } from '../../src/components/MobileVedicChart';
import { RASIS } from '../../src/vedic/constants';

type SubTab = 'strength' | 'varga' | 'ashtakavarga' | 'yogas' | 'dasha';
const CORE_VARGAS = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9'];

export default function AnalysisScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>('strength');
  const [vargaFilter, setVargaFilter] = useState<'core' | 'all'>('core');
  const [selectedVarga, setSelectedVarga] = useState('D1');
  const [selectedMaha, setSelectedMaha] = useState(0);

  const filteredVargas =
    vargaFilter === 'core'
      ? chart.shodasavarga.filter((v) => CORE_VARGAS.includes(v.meta.code))
      : chart.shodasavarga;

  const activeVarga =
    filteredVargas.find((v) => v.meta.code === selectedVarga) || filteredVargas[0];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: theme.textPrimary }]}>
          {t('முழு ஜாதக ஆய்வு', 'Deep Chart Analysis')}
        </Text>

        {/* Sleek Filter Bar */}
        <View style={[styles.filterBar, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={styles.filterHeader}>
            <Filter size={13} color={theme.accentBlue} />
            <Text style={[styles.filterLabel, { color: theme.textMuted }]}>
              {t('பிரிவைத் தேர்ந்தெடுக்கவும்', 'ANALYSIS FILTER')}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip}>
            {(
              [
                { id: 'strength', ta: 'கிரக பலம்', en: 'Strengths' },
                { id: 'varga', ta: 'D1–D9 & 16 வர்க்கம்', en: 'Vargas (D1–D9)' },
                { id: 'ashtakavarga', ta: 'அஷ்டவர்க்கம் (337)', en: 'Ashtakavarga' },
                { id: 'yogas', ta: 'யோகங்கள்', en: 'Yogas & Dosha' },
                { id: 'dasha', ta: 'தசா புத்தி', en: 'Dasha' },
              ] as const
            ).map((item) => {
              const active = subTab === item.id;
              return (
                <Pressable key={item.id} onPress={() => setSubTab(item.id)}>
                  {active ? (
                    <LinearGradient
                      colors={theme.gradientPrimary}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.tabPill}
                    >
                      <Text style={[styles.tabPillText, { color: '#FFF' }]}>{t(item.ta, item.en)}</Text>
                    </LinearGradient>
                  ) : (
                    <View
                      style={[
                        styles.tabPill,
                        { backgroundColor: theme.bgSubtle, borderColor: theme.border, borderWidth: 1 },
                      ]}
                    >
                      <Text style={[styles.tabPillText, { color: theme.textPrimary }]}>{t(item.ta, item.en)}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 1. MODERN STRENGTHS TABLE */}
        {subTab === 'strength' && (
          <View style={styles.section}>
            <View style={styles.row2}>
              <View style={[styles.miniCard, { backgroundColor: theme.greenSoft, borderColor: theme.border }]}>
                <Text style={[styles.miniLabel, { color: theme.green }]}>{t('வலிமையான கிரகம்', 'STRONGEST')}</Text>
                <Text style={[styles.miniVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.strongest.ta : chart.strongest.en} ({chart.strongest.score})
                </Text>
              </View>
              <View style={[styles.miniCard, { backgroundColor: theme.roseSoft, borderColor: theme.border }]}>
                <Text style={[styles.miniLabel, { color: theme.rose }]}>{t('பலவீன கிரகம்', 'WEAKEST')}</Text>
                <Text style={[styles.miniVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.weakest.ta : chart.weakest.en} ({chart.weakest.score})
                </Text>
              </View>
            </View>

            {/* Clean Modern Data Table */}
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
                        backgroundColor: idx % 2 === 1 ? theme.bgSubtle + '55' : 'transparent',
                      },
                    ]}
                  >
                    <View style={{ flex: 1.2 }}>
                      <Text style={[styles.tdBold, { color: p.color }]}>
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
                      <View style={[styles.digPill, { backgroundColor: theme.bgSubtle }]}>
                        <Text style={[styles.digText, { color: theme.textPrimary }]} numberOfLines={1}>
                          {lang === 'ta' ? p.dignityTa : p.dignity}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flex: 0.7, alignItems: 'flex-end' }}>
                      <Text
                        style={[
                          styles.tdBold,
                          { color: p.score >= 30 ? theme.green : p.score >= 0 ? theme.amber : theme.rose },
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

        {/* 2. D1, D2, D3, D4, D7, D9 & ALL 16 VARGAS */}
        {subTab === 'varga' && (
          <View style={styles.section}>
            <View style={[styles.segRow, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
              <Pressable
                onPress={() => setVargaFilter('core')}
                style={[styles.segBtn, vargaFilter === 'core' && { backgroundColor: theme.bgSurface }]}
              >
                <Text style={[styles.segText, { color: theme.textPrimary }]}>
                  {t('முக்கியம் (D1, D2, D3, D4, D7, D9)', 'Core (D1, D2, D3, D4, D7, D9)')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setVargaFilter('all')}
                style={[styles.segBtn, vargaFilter === 'all' && { backgroundColor: theme.bgSurface }]}
              >
                <Text style={[styles.segText, { color: theme.textPrimary }]}>
                  {t('அனைத்தும் (16)', 'All 16')}
                </Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip}>
              {filteredVargas.map((v) => {
                const active = activeVarga.meta.code === v.meta.code;
                return (
                  <Pressable
                    key={v.meta.code}
                    onPress={() => setSelectedVarga(v.meta.code)}
                    style={[
                      styles.vargaChip,
                      {
                        backgroundColor: active ? theme.accentBlueSoft : theme.bgSurface,
                        borderColor: active ? theme.accentBlue : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? theme.accentBlue : theme.textPrimary, fontSize: 12, fontWeight: '700' }}>
                      {v.meta.code} · {lang === 'ta' ? v.meta.ta.split(' ')[0] : v.meta.en}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <MobileVedicChart
              title={lang === 'ta' ? activeVarga.meta.ta : `${activeVarga.meta.en} (${activeVarga.meta.code})`}
              subtitle={lang === 'ta' ? activeVarga.meta.domainTa : activeVarga.meta.domainEn}
              centerTitle={activeVarga.meta.code}
              centerSub={lang === 'ta' ? activeVarga.meta.ta : activeVarga.meta.en}
              lagnaSign={activeVarga.lagnaSign}
              positions={activeVarga.positions}
              placements={activeVarga.meta.code === 'D1' ? chart.placements : undefined}
            />
          </View>
        )}

        {/* 3. ASHTAKAVARGA (337 BINDUS) */}
        {subTab === 'ashtakavarga' && (
          <View style={styles.section}>
            <LinearGradient colors={theme.gradientCard} style={[styles.rowCard, { borderColor: theme.border }]}>
              <Text style={[styles.miniLabel, { color: theme.accentBlue }]}>
                {t('சர்வாஷ்டவர்க்கம் (மொத்த பரல்கள்: 337)', 'SARVASHTAKAVARGA (TOTAL BINDUS: 337)')}
              </Text>
              <Text style={[styles.subInfo, { color: theme.textMuted, marginTop: 4 }]}>
                {t('வலிமையான ராசி:', 'Strongest Sign:')}{' '}
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                  {lang === 'ta' ? chart.ashtakavarga.strongestSign.ta : chart.ashtakavarga.strongestSign.en} (
                  {chart.ashtakavarga.strongestSign.bindus})
                </Text>
              </Text>
            </LinearGradient>

            <View style={styles.savGrid}>
              {chart.ashtakavarga.sav.map((bindus, signIdx) => {
                const strong = bindus >= 28;
                return (
                  <View
                    key={signIdx}
                    style={[
                      styles.savCell,
                      {
                        backgroundColor: strong ? theme.greenSoft : theme.bgSurface,
                        borderColor: strong ? theme.green + '55' : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.savSign, { color: theme.textMuted }]}>
                      {lang === 'ta' ? RASIS[signIdx].ta : RASIS[signIdx].code}
                    </Text>
                    <Text style={[styles.savScore, { color: strong ? theme.green : theme.textPrimary }]}>
                      {bindus}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* 4. YOGAS & DOSHA */}
        {subTab === 'yogas' && (
          <View style={styles.section}>
            {chart.yogas.map((y) => (
              <View
                key={y.id}
                style={[styles.rowCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.planetTitle, { color: theme.textPrimary }]}>
                    {lang === 'ta' ? y.nameTa : y.nameEn}
                  </Text>
                  <Text
                    style={[
                      styles.badge,
                      {
                        backgroundColor: y.category === 'Dosha' && y.present ? theme.roseSoft : theme.accentBlueSoft,
                        color: y.category === 'Dosha' && y.present ? theme.rose : theme.accentBlue,
                      },
                    ]}
                  >
                    {y.present ? t('உள்ளது', 'Active') : t('இல்லை', 'Clear')}
                  </Text>
                </View>
                <Text style={[styles.subInfo, { color: theme.textMuted, marginTop: 4 }]}>
                  {lang === 'ta' ? y.descriptionTa : y.descriptionEn}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* 5. DASHA */}
        {subTab === 'dasha' && (
          <View style={styles.section}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip}>
              {chart.dasha.mahadashas.map((m, idx) => (
                <Pressable
                  key={m.lord + m.startIso}
                  onPress={() => setSelectedMaha(idx)}
                  style={[
                    styles.vargaChip,
                    {
                      backgroundColor: selectedMaha === idx ? theme.accentBlueSoft : theme.bgSurface,
                      borderColor: selectedMaha === idx ? theme.accentBlue : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selectedMaha === idx ? theme.accentBlue : theme.textPrimary,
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
              {chart.dasha.mahadashas[selectedMaha]?.subPeriods?.map((b, idx) => (
                <View
                  key={b.lord + b.startIso}
                  style={[
                    styles.tableRow,
                    {
                      borderBottomColor: theme.border,
                      backgroundColor: idx % 2 === 1 ? theme.bgSubtle + '55' : 'transparent',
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: '700' },
  filterBar: { borderRadius: 18, borderWidth: 1, padding: 12, gap: 10 },
  filterHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  pillStrip: { gap: 8 },
  tabPill: { borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  tabPillText: { fontSize: 12, fontWeight: '700' },
  vargaChip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  segRow: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: 'center' },
  segText: { fontSize: 11, fontWeight: '700' },
  section: { gap: 10 },
  row2: { flexDirection: 'row', gap: 10 },
  miniCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12 },
  miniLabel: { fontSize: 10, fontWeight: '700' },
  miniVal: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  tableCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  th: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 0.5 },
  td: { fontSize: 12, fontWeight: '600' },
  tdBold: { fontSize: 13, fontWeight: '700' },
  tdSub: { fontSize: 11, marginTop: 1 },
  digPill: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  digText: { fontSize: 10, fontWeight: '700' },
  rowCard: { borderRadius: 16, borderWidth: 1, padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planetTitle: { fontSize: 14, fontWeight: '700' },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99 },
  subInfo: { fontSize: 12, marginTop: 4 },
  savGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  savCell: { width: '23%', borderRadius: 14, borderWidth: 1, padding: 10, alignItems: 'center' },
  savSign: { fontSize: 10, fontWeight: '700' },
  savScore: { fontSize: 18, fontWeight: '700', marginTop: 3 },
});
