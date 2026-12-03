import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Landmark, MapPin, Sparkles } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, Reveal } from '../src/components/ui';
import { getRecommendedTemples } from '../src/vedic/remedies';
import { GRAHAS } from '../src/vedic/constants';

export default function TemplesScreen() {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const temples = getRecommendedTemples(chart);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('பரிகார தலங்கள்', 'Parihara Temples')}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Reveal>
          <Text style={[styles.name, { color: theme.textPrimary }]}>{chart.input.name}</Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {t(
              'உங்கள் ஜாதகத்தின் தசை, சனி நிலை மற்றும் கிரக பலத்தின் அடிப்படையில் பரிந்துரைகள்.',
              'Suggestions based on your running dasha, Saturn phase and planetary strength.'
            )}
          </Text>
        </Reveal>

        {temples.map((tp, i) => {
          const color = GRAHAS[tp.planet].color;
          return (
            <Reveal key={tp.planet} delay={80 + i * 80}>
              <Card style={styles.card}>
                <View style={styles.head}>
                  <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
                    <Landmark size={22} color={color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.temple, { color: theme.textPrimary }]}>{lang === 'ta' ? tp.templeTa : tp.templeEn}</Text>
                    <View style={styles.locRow}>
                      <MapPin size={12} color={theme.textMuted} />
                      <Text style={[styles.loc, { color: theme.textMuted }]}>{lang === 'ta' ? tp.locationTa : tp.locationEn}</Text>
                    </View>
                  </View>
                  <View style={[styles.planetTag, { backgroundColor: color }]}>
                    <Text style={styles.planetTagText}>{lang === 'ta' ? GRAHAS[tp.planet].ta : GRAHAS[tp.planet].en}</Text>
                  </View>
                </View>

                <View style={[styles.reason, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={[styles.reasonLabel, { color: theme.textMuted }]}>{t('காரணம்', 'WHY')}</Text>
                  <Text style={[styles.reasonText, { color: theme.textPrimary }]}>{lang === 'ta' ? tp.reasonTa : tp.reasonEn}</Text>
                </View>

                <View style={[styles.remedy, { backgroundColor: theme.accentBlueSoft }]}>
                  <Sparkles size={14} color={theme.accentBlue} />
                  <Text style={[styles.remedyText, { color: theme.accentBlue }]}>
                    {lang === 'ta' ? tp.simpleRemedyTa : tp.simpleRemedyEn}
                  </Text>
                </View>
              </Card>
            </Reveal>
          );
        })}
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64, minHeight: 44 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  name: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  meta: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  card: { padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  temple: { fontSize: 15, fontWeight: '800', lineHeight: 20 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  loc: { fontSize: 12 },
  planetTag: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  planetTagText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  reason: { borderRadius: 12, padding: 11, gap: 3 },
  reasonLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  reasonText: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  remedy: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, padding: 11 },
  remedyText: { fontSize: 12, fontWeight: '700', flex: 1, lineHeight: 18 },
});
