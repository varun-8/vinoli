import { pageStyles } from '../src/components/pageStyles';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { useVinnoli } from '../src/context/AppContext';
import { MobileVedicChart } from '../src/components/MobileVedicChart';
import { NAKSHATRAS, RASIS } from '../src/vedic/constants';
import { FamilyMatch } from '../src/components/chart/FamilyMatch';
import { GlowPulse } from '../src/components/chart/GlowPulse';
import { SwipeDeck } from '../src/components/SwipeDeck';
import { Card, NavHeader, Reveal, SectionLabel, Segmented } from '../src/components/ui';

const MAIN_CODES = ['D1', 'D9'];
const EXTENDED_CODES = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11'];

export default function DedicatedChartsScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');
  const [filterMode, setFilterMode] = useState<'main' | 'extended' | 'all'>('main');
  const [selectedCode, setSelectedCode] = useState('D1');
  const [compare, setCompare] = useState(false);
  const [glowOn, setGlowOn] = useState(true);
  const endGlow = React.useCallback(() => setGlowOn(false), []);

  const vargaList =
    filterMode === 'main'
      ? chart.shodasavarga.filter((v) => MAIN_CODES.includes(v.meta.code))
      : filterMode === 'extended'
        ? chart.shodasavarga.filter((v) => EXTENDED_CODES.includes(v.meta.code))
        : chart.shodasavarga;

  const activeVarga = vargaList.find((v) => v.meta.code === selectedCode) || vargaList[0];
  const aIndex = Math.max(0, vargaList.findIndex((v) => v.meta.code === activeVarga.meta.code));
  const d9 = chart.shodasavarga.find((v) => v.meta.code === 'D9')!;

  const d1 = chart.shodasavarga.find(v => v.meta.code === 'D1')!;

  const facts = [
    { emoji: '🌅', label: t('லக்னம்', 'Lagna'), value: L(chart.ascendant.ta, chart.ascendant.en) },
    { emoji: '🌙', label: t('ராசி', 'Rasi'), value: L(chart.moonSign.ta, chart.moonSign.en) },
    { emoji: '⭐', label: t('நட்சத்திரம்', 'Star'), value: `${L(chart.nakshatra.ta, chart.nakshatra.en)} · ${chart.nakshatra.pada}` },
  ];

  const dignityTone = (d: string) =>
    d === 'Exalted' || d === 'Own sign' || d === 'Moolatrikona'
      ? theme.green
      : d === 'Debilitated' || d === 'Enemy'
        ? theme.rose
        : theme.textMuted;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <NavHeader title={t('ஜாதக கட்டம்', 'Kattam · Birth Chart')} backLabel={t('பின்', 'Back')} />

      <ScrollView contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <Reveal>
          <LinearGradient colors={skyColors('Mo')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
            <SkyCardBackground planet="Mo" />
            <Text style={styles.heroName} numberOfLines={1}>
              {chart.input.name}
            </Text>
            <View style={styles.factRow}>
              {facts.map((f) => (
                <View key={f.label} style={styles.fact}>
                  <Text style={styles.factLabel}>{f.emoji} {f.label}</Text>
                  <Text style={styles.factValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                    {f.value}
                  </Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </Reveal>

        {/* Controls */}
        <Reveal delay={60} style={{ gap: 10 }}>
          <Segmented
            options={[
              { id: 'south', label: `🧭 ${t('தென் இந்திய', 'South Indian')}` },
              { id: 'north', label: `💠 ${t('வட இந்திய', 'North Indian')}` },
            ]}
            value={styleMode}
            onChange={setStyleMode}
          />
          <Segmented
            options={[
              { id: 'main', label: t('முக்கியம்', 'Main') },
              { id: 'extended', label: 'D1 – D11' },
              { id: 'all', label: t('அனைத்தும்', 'All 20') },
            ]}
            value={filterMode}
            onChange={(m) => {
              setFilterMode(m);
              setSelectedCode('D1');
            }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip} style={{ marginHorizontal: -16 }}>
            {vargaList.map((v) => {
              const active = activeVarga.meta.code === v.meta.code;
              return (
                <Pressable
                  key={v.meta.code}
                  onPress={() => setSelectedCode(v.meta.code)}
                  style={[
                    styles.vargaPill,
                    { backgroundColor: active ? theme.accentBlue : theme.bgSurface, borderColor: active ? theme.accentBlue : theme.border },
                  ]}
                >
                  <Text style={[styles.vargaCode, { color: active ? '#FFF' : theme.accentBlue }]}>{v.meta.code}</Text>
                  <Text style={[styles.vargaName, { color: active ? 'rgba(255,255,255,0.9)' : theme.textPrimary }]}>
                    {L(v.meta.ta.split(' ')[0], v.meta.en)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Reveal>

        {/* Chart */}
        <Reveal key={`${styleMode}-${filterMode}`} distance={12} duration={320} style={{ gap: 14 }}>
          <View>
          {glowOn ? <GlowPulse color={theme.gold} onDone={endGlow} /> : null}
          <SwipeDeck index={aIndex} count={vargaList.length} onIndexChange={(i) => setSelectedCode(vargaList[i].meta.code)}>
          <MobileVedicChart
            title={`${activeVarga.meta.code} · ${L(activeVarga.meta.ta, activeVarga.meta.en)}`}
            subtitle={L(activeVarga.meta.domainTa, activeVarga.meta.domainEn)}
            centerTitle={chart.input.name}
            centerSub={`${L(chart.moonSign.ta, chart.moonSign.en)} · ${L(chart.nakshatra.ta, chart.nakshatra.en)}`}
            centerLines={[`${chart.input.date} · ${chart.input.time}`, chart.input.place]}
            lagnaDeg={activeVarga.meta.code === 'D1' ? chart.lagna.degFormatted : undefined}
            lagnaSign={activeVarga.lagnaSign}
            positions={activeVarga.positions}
            placements={activeVarga.meta.code === 'D1' ? chart.placements : undefined}
            styleMode={styleMode}
          />
          </SwipeDeck>
          </View>

          {/* How to read */}
          <View style={[styles.hint, { backgroundColor: theme.accentBlueSoft }]}>
            <Text style={{ fontSize: 15 }}>💡</Text>
            <Text style={[styles.hintText, { color: theme.textPrimary }]}>
              {t(
                'அடுத்த கட்டத்திற்கு இழுக்கவும்; மூலையில் உள்ள சிறிய எண் = பாவம்; கிரகத்தைத் தொட்டால் அதன் பார்வை வீடுகள் ஒளிரும்; ℞ = வக்ரம்.',
                'Swipe the chart for the next kattam. Small corner number = house. Tap a planet to light its aspects. ℞ = retrograde.'
              )}
            </Text>
          </View>
        </Reveal>

        <Pressable accessibilityRole="button" accessibilityState={{ expanded: compare }}
          onPress={() => setCompare(value => !value)}
          style={{ minHeight: 48, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: theme.accentBlueSoft }}>
          <Text style={{ color: theme.accentBlue, fontWeight: '700', textAlign: 'center' }}>
            {compare ? t('ஒப்பீட்டை மூடு', 'Hide comparison') : t('ராசி – நவாம்சம் ஒப்பீடு', 'Compare Rasi and Navamsa')}
          </Text>
        </Pressable>
        {compare && (
          <Reveal duration={200}>
            <Card style={{ padding: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[t('கிரகம்', 'Planet'), t('ராசி · D1', 'Rasi · D1'), t('நவாம்சம் · D9', 'Navamsa · D9')].map(label => (
                  <Text key={label} style={{ flex: 1, color: theme.accentBlue, fontWeight: '800' }}>{label}</Text>
                ))}
              </View>
              {chart.placements.map(planet => (
                <View key={planet.id} style={{ flexDirection: 'row', gap: 8, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }}>
                  <Text style={{ flex: 1, color: theme.textPrimary, fontWeight: '700' }}>{planet[lang]}</Text>
                  <Text style={{ flex: 1, color: theme.textPrimary }}>{RASIS[d1.positions[planet.id] ?? d1.lagnaSign][lang]}</Text>
                  <Text style={{ flex: 1, color: theme.textPrimary }}>{RASIS[d9.positions[planet.id] ?? d9.lagnaSign][lang]}</Text>
                </View>
              ))}
            </Card>
          </Reveal>
        )}

        {activeVarga.meta.code === 'D1' ? (
          <>
            <Reveal delay={40}>
              <MobileVedicChart
                title={t('நவாம்சம் (D9)', 'NAVAMSA (D9)')}
                subtitle={t('திருமணம் & தர்மம்', 'MARRIAGE & DHARMA')}
                centerTitle={t('நவாம்சம்', 'Navamsa')}
                lagnaSign={d9.lagnaSign}
                positions={d9.positions}
                styleMode={styleMode}
              />
            </Reveal>

            <SectionLabel>{t('🪐 கிரக நிலைகள்', '🪐 PLANET POSITIONS')}</SectionLabel>
            <Reveal delay={60}>
              <Card style={{ overflow: 'hidden' }}>
                {chart.placements.map((p, i) => (
                  <View
                    key={p.id}
                    style={[
                      styles.pRow,
                      { borderBottomColor: theme.border, borderBottomWidth: i === chart.placements.length - 1 ? 0 : StyleSheet.hairlineWidth },
                    ]}
                  >
                    <View style={styles.pDot}>
                      <Text style={{ color: p.color, fontWeight: '900', fontSize: 17 }}>{L(p.taShort, p.id)}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.pName, { color: theme.textPrimary }]}>
                        {L(p.ta, p.en)}
                        {p.retrograde && p.id !== 'Ra' && p.id !== 'Ke' ? ' ℞' : ''}
                        {p.combust ? ` · ${t('அஸ்தங்கம்', 'Combust')}` : ''}
                      </Text>
                      <Text style={[styles.pSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {L(p.signTa, p.signEn)} · {p.degFormatted} · {L(NAKSHATRAS[p.nakshatraIndex]?.ta ?? '', NAKSHATRAS[p.nakshatraIndex]?.en ?? '')} {p.pada}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 3 }}>
                      <Text style={[styles.pHouse, { color: theme.textPrimary }]}>
                        {t('பாவம்', 'House')} {p.house}
                      </Text>
                      <View style={{ backgroundColor: dignityTone(p.dignity) + '1F', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: dignityTone(p.dignity) }}>{L(p.dignityTa, p.dignity)}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </Card>
            </Reveal>
          </>
        ) : null}

        <Reveal delay={80}>
          <FamilyMatch />
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14 },
  hero: { borderRadius: 28, padding: 18, gap: 12, overflow: 'hidden' },
  heroName: { color: '#FFF', fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  factRow: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 10, gap: 3 },
  factLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 10.5, fontWeight: '700' },
  factValue: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  pillStrip: { gap: 8, paddingHorizontal: 16 },
  vargaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  vargaCode: { fontSize: 12, fontWeight: '800' },
  vargaName: { fontSize: 12.5, fontWeight: '600' },
  hint: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 16, padding: 12 },
  hintText: { flex: 1, fontSize: 12.5, lineHeight: 19 },
  pRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  pDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  pName: { fontSize: 14.5, fontWeight: '800' },
  pSub: { fontSize: 11.5, fontWeight: '500' },
  pHouse: { fontSize: 12.5, fontWeight: '800' },
});
