import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Filter } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { MobileVedicChart } from '../src/components/MobileVedicChart';

const MAIN_CODES = ['D1', 'D9'];
const EXTENDED_CODES = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11'];

export default function DedicatedChartsScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');
  const [filterMode, setFilterMode] = useState<'main' | 'extended' | 'all'>('extended');
  const [selectedCode, setSelectedCode] = useState('D1');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    fadeAnim.setValue(0.35);
    slideAnim.setValue(8);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 90, useNativeDriver: true }),
    ]).start();
  }, [selectedCode, styleMode, filterMode, fadeAnim, slideAnim]);

  const vargaList =
    filterMode === 'main'
      ? chart.shodasavarga.filter((v) => MAIN_CODES.includes(v.meta.code))
      : filterMode === 'extended'
        ? chart.shodasavarga.filter((v) => EXTENDED_CODES.includes(v.meta.code))
        : chart.shodasavarga;

  const activeVarga = vargaList.find((v) => v.meta.code === selectedCode) || vargaList[0];
  const d9 = chart.shodasavarga.find((v) => v.meta.code === 'D9')!;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      {/* iOS Back Header */}
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          {t('ஜாதக கட்டங்கள்', 'Birth Charts')}
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Native Summary Strip */}
        <View style={[styles.summaryCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <Text style={[styles.nativeName, { color: theme.textPrimary }]}>{chart.input.name}</Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en} {t('லக்னம்', 'Lagna')} ·{' '}
            {lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en} ·{' '}
            {lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en} ({chart.nakshatra.pada})
          </Text>
        </View>

        {/* Well-Formatted Filter Section */}
        <View style={[styles.filterCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={styles.filterHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Filter size={13} color={theme.accentBlue} />
              <Text style={[styles.filterTitle, { color: theme.textMuted }]}>
                {t('கட்ட வடிவம் & வர்க்கம்', 'CHART FILTERS')}
              </Text>
            </View>
            <View style={[styles.styleSwitch, { backgroundColor: theme.bgSubtle }]}>
              <Pressable
                onPress={() => setStyleMode('south')}
                style={[styles.styleBtn, styleMode === 'south' && { backgroundColor: theme.bgSurface }]}
              >
                <Text style={[styles.styleText, { color: styleMode === 'south' ? theme.accentBlue : theme.textMuted }]}>
                  {t('தென்னிந்திய', 'South')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStyleMode('north')}
                style={[styles.styleBtn, styleMode === 'north' && { backgroundColor: theme.bgSurface }]}
              >
                <Text style={[styles.styleText, { color: styleMode === 'north' ? theme.accentBlue : theme.textMuted }]}>
                  {t('வடஇந்திய', 'North')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Category Filter */}
          <View style={[styles.catSeg, { backgroundColor: theme.bgSubtle }]}>
            {(
              [
                { id: 'main', ta: 'முக்கியம் (D1, D9)', en: 'Main (D1, D9)' },
                { id: 'extended', ta: 'D1 – D11', en: 'D1 – D11' },
                { id: 'all', ta: 'அனைத்தும் (20)', en: 'All 20' },
              ] as const
            ).map((cat) => {
              const active = filterMode === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setFilterMode(cat.id)}
                  style={[styles.catBtn, active && { backgroundColor: theme.bgSurface }]}
                >
                  <Text
                    style={[
                      styles.catText,
                      { color: active ? theme.textPrimary : theme.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {t(cat.ta, cat.en)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Clean Horizontal Varga Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillStrip}>
            {vargaList.map((v) => {
              const active = activeVarga.meta.code === v.meta.code;
              return (
                <Pressable
                  key={v.meta.code}
                  onPress={() => setSelectedCode(v.meta.code)}
                  style={[
                    styles.vargaPill,
                    {
                      backgroundColor: active ? theme.accentBlue : theme.bgSubtle,
                      borderColor: active ? theme.accentBlue : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.vargaCode, { color: active ? '#FFF' : theme.accentBlue }]}>
                    {v.meta.code}
                  </Text>
                  <Text style={[styles.vargaName, { color: active ? '#E0E7FF' : theme.textPrimary }]}>
                    {lang === 'ta' ? v.meta.ta.split(' ')[0] : v.meta.en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Animated Chart Container */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], gap: 14 }}>
          <MobileVedicChart
            title={lang === 'ta' ? activeVarga.meta.ta : `${activeVarga.meta.en} (${activeVarga.meta.code})`}
            subtitle={lang === 'ta' ? activeVarga.meta.domainTa : activeVarga.meta.domainEn}
            centerTitle={activeVarga.meta.code}
            centerSub={lang === 'ta' ? activeVarga.meta.ta : activeVarga.meta.en}
            lagnaSign={activeVarga.lagnaSign}
            positions={activeVarga.positions}
            placements={activeVarga.meta.code === 'D1' ? chart.placements : undefined}
            styleMode={styleMode}
          />

          {activeVarga.meta.code === 'D1' && (
            <MobileVedicChart
              title={t('நவாம்சம் (D9)', 'NAVAMSA (D9)')}
              subtitle={t('திருமணம் & தர்மம்', 'MARRIAGE & DHARMA')}
              centerTitle={t('நவாம்சம்', 'Navamsa')}
              lagnaSign={d9.lagnaSign}
              positions={d9.positions}
              styleMode={styleMode}
            />
          )}
        </Animated.View>
      </ScrollView>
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
    borderBottomWidth: 0.5,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  summaryCard: { borderRadius: 16, borderWidth: 0.5, padding: 14 },
  nativeName: { fontSize: 18, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },
  filterCard: { borderRadius: 18, borderWidth: 0.5, padding: 13, gap: 11 },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filterTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  styleSwitch: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  styleBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7 },
  styleText: { fontSize: 11, fontWeight: '700' },
  catSeg: { flexDirection: 'row', borderRadius: 11, padding: 3, gap: 4 },
  catBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  catText: { fontSize: 11, fontWeight: '700' },
  pillStrip: { gap: 8, paddingTop: 2 },
  vargaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 0.5,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  vargaCode: { fontSize: 11, fontWeight: '800' },
  vargaName: { fontSize: 12, fontWeight: '600' },
});
