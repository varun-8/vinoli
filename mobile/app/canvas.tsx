import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft } from 'lucide-react-native';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { useVinnoli } from '../src/context/AppContext';
import { MobileVedicChart } from '../src/components/MobileVedicChart';
import { Card, Reveal, Segmented } from '../src/components/ui';
import { GrahaId, NAKSHATRAS } from '../src/vedic/constants';

export default function InteractiveCanvasScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');
  const [selected, setSelected] = useState<GrahaId | null>(null);

  const planets = chart.placements.filter((p) => p.id !== 'La');
  const sel = planets.find((p) => p.id === selected) || null;

  const aspectTargets = sel
    ? sel.drishtiHouses.map((h) => ({
        house: h,
        occupants: planets.filter((p) => p.house === h && p.id !== sel.id),
      }))
    : [];

  const strengthPct = sel ? Math.max(0, Math.min(100, ((sel.score + 20) / 120) * 100)) : 0;
  const strengthColor = sel
    ? sel.score >= 45
      ? theme.green
      : sel.score >= 20
        ? theme.accentBlue
        : sel.score >= 0
          ? theme.amber
          : theme.rose
    : theme.accentBlue;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('ஜாதக பலகை', 'Interactive Canvas')}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Reveal>
          <LinearGradient colors={skyColors('Mo')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
            <SkyCardBackground planet="Mo" />
            <Text style={styles.name} numberOfLines={1}>{chart.input.name}</Text>
            <View style={styles.heroChips}>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>
                  🌅 {lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en} {t('லக்னம்', 'Lagna')}
                </Text>
              </View>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>🌙 {lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en}</Text>
              </View>
            </View>
          </LinearGradient>
        </Reveal>

        <Reveal delay={60}>
          <Segmented
            options={[
              { id: 'south', label: `🧭 ${t('தென்னிந்திய', 'South Indian')}` },
              { id: 'north', label: `💠 ${t('வடஇந்திய', 'North Indian')}` },
            ]}
            value={styleMode}
            onChange={setStyleMode}
          />
        </Reveal>

        <Reveal delay={100}>
          <View style={styles.hintRow}>
            <Text style={{ fontSize: 13 }}>👆</Text>
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {t(
                'கிரகத்தைத் தட்டினால் அதன் பார்வை வீடுகள் ஒளிரும்.',
                'Tap a planet to light up the houses it aspects.'
              )}
            </Text>
          </View>
        </Reveal>

        <Reveal delay={140}>
          <MobileVedicChart
            title={`${t('ராசி', 'Rasi')} (D1)`}
            subtitle={t('உடல், பொதுவான வாழ்க்கை', 'Physical self & overall destiny')}
            centerTitle="D1"
            centerSub={t('ராசி', 'Rasi')}
            lagnaSign={chart.ascendant.index}
            positions={Object.fromEntries(chart.placements.map((p) => [p.id, p.signIndex]))}
            placements={chart.placements}
            styleMode={styleMode}
            selected={selected}
            onSelect={setSelected}
            detailSheet={false}
          />
        </Reveal>

        {/* Planet picker */}
        <Reveal delay={180}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
            {planets.map((p) => {
              const active = p.id === selected;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setSelected(active ? null : (p.id as GrahaId))}
                  style={[
                    styles.pChip,
                    {
                      backgroundColor: active ? p.color : theme.bgSurface,
                      borderColor: active ? p.color : theme.border,
                    },
                  ]}
                >
                  <View style={[styles.pDot, { backgroundColor: active ? '#FFF' : p.color }]} />
                  <Text style={[styles.pText, { color: active ? '#FFF' : theme.textPrimary }]}>
                    {lang === 'ta' ? p.taShort : p.en.slice(0, 3)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Reveal>

        {/* Inspector */}
        <Reveal key={selected ?? 'none'} distance={10} duration={300}>
          {sel ? (
            <Card style={styles.inspector}>
              <View style={styles.inspHead}>
                <View style={[styles.bigDot, { backgroundColor: sel.color }]}>
                  <Text style={styles.bigDotText}>{sel.taShort}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inspName, { color: theme.textPrimary }]}>
                    {lang === 'ta' ? sel.ta : sel.en}
                    {sel.retrograde && sel.id !== 'Ra' && sel.id !== 'Ke' ? ' ℞' : ''}
                  </Text>
                  <Text style={[styles.inspSub, { color: theme.textMuted }]}>
                    {lang === 'ta' ? sel.signTa : sel.signEn} · {sel.degFormatted} · {t('வீடு', 'House')} {sel.house}
                  </Text>
                </View>
                <View style={[styles.verdict, { backgroundColor: strengthColor + '22' }]}>
                  <Text style={[styles.verdictText, { color: strengthColor }]}>
                    {lang === 'ta' ? sel.verdictTa : sel.verdict}
                  </Text>
                </View>
              </View>

              <View style={styles.factGrid}>
                <Fact label={t('நட்சத்திரம்', 'Nakshatra')} value={`${lang === 'ta' ? NAKSHATRAS[sel.nakshatraIndex].ta : NAKSHATRAS[sel.nakshatraIndex].en} (${sel.pada})`} />
                <Fact label={t('நிலை', 'Dignity')} value={lang === 'ta' ? sel.dignityTa : sel.dignity} />
                <Fact label={t('அஸ்தங்கதம்', 'Combust')} value={sel.combust ? t('ஆம்', 'Yes') : t('இல்லை', 'No')} />
                <Fact label={t('பலம் / பாபம்', 'Sub / Pap')} value={`${sel.subhatvam} / ${sel.papatvam}`} />
              </View>

              <View>
                <View style={styles.barLabelRow}>
                  <Text style={[styles.barLabel, { color: theme.textMuted }]}>💪 {t('மொத்த பலம்', 'STRENGTH SCORE')}</Text>
                  <Text style={[styles.barLabel, { color: strengthColor }]}>
                    {sel.score >= 0 ? `+${sel.score}` : sel.score}
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.bgSubtle }]}>
                  <View style={[styles.barFill, { width: `${strengthPct}%`, backgroundColor: strengthColor }]} />
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <View style={styles.aspectTitleRow}>
                  <Text style={[styles.barLabel, { color: theme.textMuted }]}>👁️ {t('பார்வை பெறும் வீடுகள்', 'ASPECTS (DRISHTI)')}</Text>
                </View>
                <View style={styles.aspectWrap}>
                  {aspectTargets.map((a) => (
                    <View key={a.house} style={[styles.aspectPill, { backgroundColor: theme.accentBlueSoft }]}>
                      <Text style={[styles.aspectText, { color: theme.accentBlue }]}>
                        {t('வீடு', 'H')} {a.house}
                        {a.occupants.length > 0
                          ? ` · ${a.occupants.map((o) => (lang === 'ta' ? o.taShort : o.en.slice(0, 2))).join(', ')}`
                          : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Card>
          ) : (
            <Card style={styles.empty}>
              <Text style={{ fontSize: 30 }}>🪐</Text>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {t('ஒரு கிரகத்தைத் தேர்ந்தெடுக்கவும்', 'Select a planet')}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                {t(
                  'கட்டத்தில் உள்ள கிரகத்தையோ மேலே உள்ள பட்டியலையோ தட்டி விவரம் காணலாம்.',
                  'Tap one in the chart or the list above to see its sign, star, dignity, strength and aspects.'
                )}
              </Text>
            </Card>
          )}
        </Reveal>
      </ScrollView>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.fact, { backgroundColor: theme.bgSubtle }]}>
      <Text style={[styles.factLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.factValue, { color: theme.textPrimary }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64, minHeight: 44 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  hero: { borderRadius: 28, padding: 18, gap: 10, overflow: 'hidden' },
  name: { color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  heroChip: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  heroChipText: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hint: { fontSize: 12, flex: 1 },
  strip: { gap: 8, paddingVertical: 2 },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  pDot: { width: 8, height: 8, borderRadius: 4 },
  pText: { fontSize: 12, fontWeight: '700' },
  inspector: { padding: 16, gap: 14 },
  inspHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bigDot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bigDotText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  inspName: { fontSize: 18, fontWeight: '800' },
  inspSub: { fontSize: 12, marginTop: 2 },
  verdict: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  verdictText: { fontSize: 11, fontWeight: '800' },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: { width: '48.5%', borderRadius: 12, padding: 10 },
  factLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  factValue: { fontSize: 13, fontWeight: '700', marginTop: 3 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  barLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  aspectTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aspectWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  aspectPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  aspectText: { fontSize: 12, fontWeight: '700' },
  empty: { padding: 18, gap: 6, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
