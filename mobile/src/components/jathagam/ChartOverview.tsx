import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../AppText';
import { Card } from '../ui';
import { useVinnoli } from '../../context/AppContext';
import type { GrahaPlacement } from '../../vedic/strengths';

type Tone = 'green' | 'blue' | 'gold' | 'rose';
// front gradient, side (shaded) and top (lit) faces of each 3D column
const FACES: Record<Tone, { front: [string, string]; side: string; top: string }> = {
  green: { front: ['#34D399', '#10B981'], side: '#047857', top: '#86EFAC' },
  blue: { front: ['#60A5FA', '#3B82F6'], side: '#1D4ED8', top: '#BFDBFE' },
  gold: { front: ['#FBBF24', '#F59E0B'], side: '#B45309', top: '#FDE68A' },
  rose: { front: ['#FB7185', '#E11D48'], side: '#9F1239', top: '#FDA4AF' },
};
const toneOf = (v: GrahaPlacement['verdict']): Tone => (v === 'Strong' ? 'green' : v === 'Stable' ? 'blue' : v === 'Mixed' ? 'gold' : 'rose');

const W = 22; // column front width
const D = 9; // depth of the side / top faces
const MAXH = 112;

/** One isometric column: lit top, shaded side, gradient front. Grows up on mount. */
function Column({ p, ratio, delay }: { p: GrahaPlacement; ratio: number; delay: number }) {
  const { theme, t, lang } = useVinnoli();
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(grow, { toValue: 1, duration: 700, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [grow, delay]);
  const f = FACES[toneOf(p.verdict)];
  const h = grow.interpolate({ inputRange: [0, 1], outputRange: [6, Math.max(14, ratio * MAXH)] });
  const name = lang === 'ta' ? p.taShort || p.ta.slice(0, 2) : p.en.slice(0, 3);
  return (
    <View style={styles.colWrap}>
      <Text style={[styles.score, { color: theme.textPrimary }]}>{p.score}</Text>
      <View style={{ height: MAXH + D, justifyContent: 'flex-end', width: W + D }}>
        <Animated.View style={{ height: h, width: W }}>
          {/* top face */}
          <View style={{ position: 'absolute', left: 0, top: -D, width: W, height: D, backgroundColor: f.top, transform: [{ translateX: D / 2 }, { skewX: '-45deg' }] }} />
          {/* side face */}
          <View style={{ position: 'absolute', left: W, top: 0, bottom: 0, width: D, backgroundColor: f.side, transform: [{ translateY: -D / 2 }, { skewY: '-45deg' }] }} />
          {/* front face */}
          <LinearGradient colors={f.front} style={StyleSheet.absoluteFill} />
          <View style={styles.sheen} />
        </Animated.View>
      </View>
      <View style={[styles.floor, { backgroundColor: theme.border }]} />
      <Text style={[styles.pName, { color: theme.textMuted }]} numberOfLines={1}>
        {name}
        {p.retrograde ? '℞' : ''}
      </Text>
      <Text style={[styles.pHouse, { color: theme.textMuted }]}>{t(`${p.house}ம்`, `H${p.house}`)}</Text>
    </View>
  );
}

function Point({ emoji, title, text, tone }: { emoji: string; title: string; text: string; tone?: Tone }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.point, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
      <Text style={styles.pointEmoji}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.pointTitle, { color: theme.textMuted }]}>{title}</Text>
        <Text style={[styles.pointText, { color: tone ? FACES[tone].front[1] : theme.textPrimary }]}>{text}</Text>
      </View>
    </View>
  );
}

/** Jathagam at a glance: key points, then a 3D strength map with the good and the "watch" lists. */
export function ChartOverview() {
  const { theme, t, lang, chart, dark } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const planets = useMemo(() => chart.placements.filter((p) => p.id !== 'La'), [chart]);
  const byEn = (en: string) => planets.find((p) => p.en === en);

  const dm = chart.dasha.currentMahadasha;
  const dashaLord = byEn(dm.lordEn);
  const goodYogas = chart.yogas.filter((y) => y.present && y.category !== 'Dosha' && y.category !== 'Combustion');
  const doshas = chart.yogas.filter((y) => y.present && (y.category === 'Dosha' || y.category === 'Combustion'));

  const good: string[] = [
    ...goodYogas.map((y) => `${L(y.nameTa, y.nameEn)}`),
    ...planets.filter((p) => p.dignity === 'Exalted' || p.dignity === 'Own sign' || p.dignity === 'Moolatrikona').map((p) => `${L(p.ta, p.en)} · ${L(p.dignityTa, p.dignity)}`),
  ];
  const watch: string[] = [
    ...doshas.map((y) => `${L(y.nameTa, y.nameEn)}`),
    ...planets.filter((p) => p.dignity === 'Debilitated').map((p) => `${L(p.ta, p.en)} · ${L(p.dignityTa, p.dignity)}`),
    ...planets.filter((p) => p.combust).map((p) => `${L(p.ta, p.en)} · ${t('அஸ்தங்கம்', 'Combust')}`),
  ];
  const uniq = (a: string[]) => Array.from(new Set(a));
  const goodList = uniq(good).slice(0, 6);
  const watchList = uniq(watch).slice(0, 6);

  const legend: { tone: Tone; ta: string; en: string }[] = [
    { tone: 'green', ta: 'வலிமை', en: 'Strong' },
    { tone: 'blue', ta: 'நலம்', en: 'Stable' },
    { tone: 'gold', ta: 'சமநிலை', en: 'Mixed' },
    { tone: 'rose', ta: 'பலவீனம்', en: 'Burdened' },
  ];
  const norm = (s: number) => Math.min(1, Math.max(0.08, (s + 40) / 140));

  return (
    <View style={{ gap: 12 }}>
      <Text style={[styles.cap, { color: theme.textMuted }]}>{t('சுருக்கம்', 'AT A GLANCE')}</Text>

      <Card style={{ padding: 14, gap: 10 }}>
        <View style={styles.pointRow}>
          <Point emoji="✨" title={t('லக்னம் · ராசி', 'Lagna · Rasi')} text={`${L(chart.ascendant.ta, chart.ascendant.en)} · ${L(chart.moonSign.ta, chart.moonSign.en)}`} />
          <Point emoji="⭐" title={t('நட்சத்திரம்', 'Star')} text={`${L(chart.nakshatra.ta, chart.nakshatra.en)} · ${t('பாதம்', 'Pada')} ${chart.nakshatra.pada}`} />
        </View>
        <View style={styles.pointRow}>
          <Point
            emoji="💪"
            title={t('பலமான கிரகம்', 'Strongest planet')}
            text={`${L(chart.strongest.ta, chart.strongest.en)} · ${t(`${chart.strongest.house}ம் வீடு`, `House ${chart.strongest.house}`)}`}
            tone="green"
          />
          <Point
            emoji="🎯"
            title={t('கவனம் தேவை', 'Needs care')}
            text={`${L(chart.weakest.ta, chart.weakest.en)} · ${t(`${chart.weakest.house}ம் வீடு`, `House ${chart.weakest.house}`)}`}
            tone="rose"
          />
        </View>
        <View style={styles.pointRow}>
          <Point
            emoji="⏳"
            title={t('நடப்பு தசை', 'Running dasha')}
            text={`${L(dm.lordTa, dm.lordEn)}${dashaLord ? ` · ${L(dashaLord.verdictTa, dashaLord.verdict)}` : ''}`}
            tone={dashaLord ? toneOf(dashaLord.verdict) : undefined}
          />
          <Point
            emoji="🔱"
            title={t('யோகம் / தோஷம்', 'Yogas / Doshas')}
            text={`${goodYogas.length} ${t('யோகம்', 'yogas')} · ${doshas.length} ${t('தோஷம்', 'doshas')}`}
          />
        </View>
      </Card>

      {/* 3D strength map */}
      <Card style={{ padding: 14, gap: 8 }}>
        <View style={styles.mapHead}>
          <Text style={[styles.mapTitle, { color: theme.textPrimary }]}>{t('கிரக வலிமை வரைபடம்', 'Planet strength map')}</Text>
          <Text style={[styles.mapSub, { color: theme.textMuted }]}>{t('உயரம் = வலிமை', 'Taller = stronger')}</Text>
        </View>
        <LinearGradient
          colors={dark ? ['rgba(129,140,248,0.10)', 'rgba(129,140,248,0.02)'] : ['rgba(99,102,241,0.08)', 'rgba(99,102,241,0.01)']}
          style={styles.stage}
        >
          {planets.map((p, i) => (
            <Column key={`${chart.ascendant.index}-${p.id}`} p={p} ratio={norm(p.score)} delay={i * 70} />
          ))}
        </LinearGradient>
        <View style={styles.legend}>
          {legend.map((l) => (
            <View key={l.tone} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: FACES[l.tone].front[1] }]} />
              <Text style={[styles.legendTxt, { color: theme.textMuted }]}>{L(l.ta, l.en)}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Good vs Watch */}
      <View style={styles.gwRow}>
        {([
          { tone: 'green' as Tone, emoji: '🌿', title: t('நன்மைகள்', 'Good'), list: goodList, empty: t('தனிச் சிறப்பு இல்லை', 'Nothing notable') },
          { tone: 'rose' as Tone, emoji: '⚠️', title: t('கவனிக்க', 'Watch'), list: watchList, empty: t('பெரிய தோஷம் இல்லை', 'No major flags') },
        ]).map((g) => (
          <View key={g.title} style={[styles.gw, { backgroundColor: theme.bgSurface, borderColor: FACES[g.tone].front[1] + '55' }]}>
            <LinearGradient colors={[FACES[g.tone].front[1] + '26', 'transparent']} style={StyleSheet.absoluteFill} />
            <Text style={[styles.gwTitle, { color: FACES[g.tone].front[1] }]}>
              {g.emoji} {g.title}
            </Text>
            {g.list.length ? (
              g.list.map((x) => (
                <Text key={x} style={[styles.gwItem, { color: theme.textPrimary }]}>
                  • {x}
                </Text>
              ))
            ) : (
              <Text style={[styles.gwItem, { color: theme.textMuted }]}>{g.empty}</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cap: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  pointRow: { flexDirection: 'row', gap: 10 },
  point: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, padding: 10 },
  pointEmoji: { fontSize: 20 },
  pointTitle: { fontSize: 10, fontWeight: '700' },
  pointText: { fontSize: 13, fontWeight: '800', marginTop: 1 },
  mapHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  mapTitle: { fontSize: 15, fontWeight: '800' },
  mapSub: { fontSize: 11, fontWeight: '600' },
  stage: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderRadius: 16, paddingHorizontal: 4, paddingTop: 10, paddingBottom: 6 },
  colWrap: { alignItems: 'center' },
  score: { fontSize: 10, fontWeight: '800', marginBottom: 2 },
  sheen: { position: 'absolute', left: 3, top: 4, bottom: 4, width: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  floor: { height: 2, width: W + D + 4, borderRadius: 1, marginTop: 1 },
  pName: { fontSize: 10, fontWeight: '800', marginTop: 4 },
  pHouse: { fontSize: 9, fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendTxt: { fontSize: 11, fontWeight: '700' },
  gwRow: { flexDirection: 'row', gap: 10 },
  gw: { flex: 1, borderWidth: 1, borderRadius: 18, padding: 12, gap: 5, overflow: 'hidden' },
  gwTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  gwItem: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
});
