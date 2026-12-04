import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUpRight, Eye, Flame, Home, RotateCcw, Sparkles, Star, X } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { GRAHAS, GrahaId, NAKSHATRAS, PlanetId, RASIS } from '../../vedic/constants';
import { GrahaPlacement } from '../../vedic/strengths';
import { GRAHA_NOTES, HOUSE_AREA } from '../notes/content';

interface Props {
  id: GrahaId | null;
  onClose: () => void;
  /** D1 placements of the person (strength, dignity, aspects come from here). */
  placements: GrahaPlacement[];
  /** Set when the open chart is a divisional chart: where the planet falls in it. */
  varga?: { title: string; sign: number; house: number };
}

/** Darken a #RRGGBB colour for the second stop of a gradient. */
function shade(hex: string, f = 0.62): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function Fact({ theme, icon, cap, value, sub }: { theme: ReturnType<typeof useVinnoli>['theme']; icon: React.ReactNode; cap: string; value: string; sub?: string }) {
  return (
    <View style={[styles.fact, { backgroundColor: theme.bgSubtle }]}>
      <View style={styles.factCapRow}>
        {icon}
        <Text style={[styles.factCap, { color: theme.textMuted }]}>{cap}</Text>
      </View>
      <Text style={[styles.factVal, { color: theme.textPrimary }]} numberOfLines={2}>{value}</Text>
      {sub ? <Text style={[styles.factSub, { color: theme.textMuted }]} numberOfLines={2}>{sub}</Text> : null}
    </View>
  );
}

export function PlanetSheet({ id, onClose, placements, varga }: Props) {
  const { theme, t, lang } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const p = id ? placements.find((x) => x.id === id) : undefined;
  const open = !!id && !!p;

  const prog = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!open) return;
    prog.setValue(0);
    Animated.timing(prog, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open, id, prog]);

  if (!p || !id) return <Modal visible={false} transparent />;

  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const g = GRAHAS[p.id];
  const isNode = p.id === 'Ra' || p.id === 'Ke';
  const lagnaSign = placements.find((x) => x.id === 'La')?.signIndex ?? 0;
  const nak = NAKSHATRAS[p.nakshatraIndex];
  const note = p.id !== 'La' ? GRAHA_NOTES[p.id as PlanetId] : undefined;

  const ruled = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => RASIS[(lagnaSign + h - 1) % 12].lord === p.id);
  const targets = p.drishtiHouses.map((h) => ({
    house: h,
    who: placements.filter((x) => x.house === h && x.id !== 'La' && x.id !== p.id).map((x) => (lang === 'ta' ? x.taShort : x.id)),
  }));

  const good = p.dignity === 'Exalted' || p.dignity === 'Own sign' || p.dignity === 'Moolatrikona';
  const bad = p.dignity === 'Debilitated' || p.dignity === 'Enemy';
  const dignityColor = good ? theme.green : bad ? theme.rose : theme.textMuted;
  const scoreColor = p.score >= 45 ? theme.green : p.score >= 20 ? theme.accentBlue : p.score < 0 ? theme.rose : theme.textMuted;
  const pct = Math.max(4, Math.min(100, ((p.score + 30) / 110) * 100));

  const sheetY = prog.interpolate({ inputRange: [0, 1], outputRange: [60, 0] });
  const chips: { label: string; icon?: React.ReactNode }[] = [
    { label: L(p.dignityTa, p.dignity) },
    ...(p.retrograde && !isNode ? [{ label: L('வக்ரம்', 'Retrograde'), icon: <RotateCcw size={11} color="#FFF" /> }] : []),
    ...(p.combust ? [{ label: L('அஸ்தங்கதம்', 'Combust'), icon: <Flame size={11} color="#FFF" /> }] : []),
  ];

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')} />
        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: theme.bgSurface, maxHeight: height * 0.78, opacity: prog, transform: [{ translateY: sheetY }] },
          ]}
        >
          <LinearGradient colors={[g.color, shade(g.color)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <View style={styles.headGlow} pointerEvents="none" />
            <View style={styles.grab} />
            <View style={styles.headRow}>
              <View style={styles.glyphRing}>
                <View style={styles.glyph}>
                  <Text style={[styles.glyphTxt, { color: g.color }]}>{g.taShort}</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{L(g.ta, g.en)}{p.retrograde && !isNode ? ' ℞' : ''}</Text>
                <Text style={styles.nameSub} numberOfLines={1}>
                  {L(p.signTa, p.signEn)} · {p.degFormatted}
                </Text>
                {note ? <Text style={styles.nick} numberOfLines={1}>{L(note.nick[0], note.nick[1])}</Text> : null}
              </View>
              <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
                <X size={18} color="#FFF" />
              </Pressable>
            </View>
            <View style={styles.chipRow}>
              {chips.map((c) => (
                <View key={c.label} style={styles.hChip}>
                  {c.icon}
                  <Text style={styles.hChipTxt}>{c.label}</Text>
                </View>
              ))}
              <View style={styles.hChip}>
                <Text style={styles.hChipTxt}>{t('வீடு', 'House')} {p.house}</Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 18 }]} showsVerticalScrollIndicator={false}>
            {/* Strength */}
            <View style={[styles.strength, { backgroundColor: theme.bgSubtle }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('பலம்', 'STRENGTH')}</Text>
                <Text style={[styles.verdict, { color: scoreColor }]}>
                  {L(p.verdictTa, p.verdict)} · {p.score >= 0 ? '+' : ''}{p.score}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: theme.border }]}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: scoreColor }]} />
              </View>
              <Text style={[styles.factSub, { color: theme.textMuted }]}>
                {t('சுபம்', 'Benefic')} {p.subhatvam} · {t('பாபம்', 'Malefic')} {p.papatvam}
              </Text>
            </View>

            {/* Facts */}
            <View style={styles.grid}>
              <Fact
                theme={theme}
                icon={<Star size={12} color={theme.textMuted} />}
                cap={t('நட்சத்திரம்', 'STAR')}
                value={`${L(nak.ta, nak.en)} · ${p.pada}`}
                sub={`${t('அதிபதி', 'Lord')}: ${L(GRAHAS[nak.lord].ta, GRAHAS[nak.lord].en)}`}
              />
              <Fact
                theme={theme}
                icon={<Sparkles size={12} color={dignityColor} />}
                cap={t('நிலை', 'DIGNITY')}
                value={L(p.dignityTa, p.dignity)}
                sub={`${t('வீட்டு அதிபதி', 'Sign lord')}: ${L(GRAHAS[RASIS[p.signIndex].lord].ta, GRAHAS[RASIS[p.signIndex].lord].en)}`}
              />
            </View>
            <View style={styles.grid}>
              <Fact
                theme={theme}
                icon={<Home size={12} color={theme.textMuted} />}
                cap={t('பாவம்', 'HOUSE')}
                value={`${p.house}`}
                sub={L(HOUSE_AREA[p.house - 1][0], HOUSE_AREA[p.house - 1][1])}
              />
              <Fact
                theme={theme}
                icon={<ArrowUpRight size={12} color={theme.textMuted} />}
                cap={t('ஆளும் பாவங்கள்', 'RULES HOUSES')}
                value={ruled.length ? ruled.join(' · ') : '—'}
                sub={ruled.length ? L(HOUSE_AREA[ruled[0] - 1][0].split(',')[0], HOUSE_AREA[ruled[0] - 1][1].split(',')[0]) : t('சாயா கிரகம்', 'Shadow planet')}
              />
            </View>

            {varga ? (
              <View style={[styles.varga, { backgroundColor: theme.accentBlueSoft }]}>
                <Text style={[styles.cap, { color: theme.accentBlue }]}>{varga.title}</Text>
                <Text style={[styles.factVal, { color: theme.textPrimary }]}>
                  {L(RASIS[varga.sign].ta, RASIS[varga.sign].en)} · {t('வீடு', 'House')} {varga.house}
                </Text>
              </View>
            ) : null}

            {/* Aspects */}
            <View style={{ gap: 8 }}>
              <View style={styles.factCapRow}>
                <Eye size={13} color={theme.accentBlue} />
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('பார்வை (திருஷ்டி)', 'ASPECTS (DRISHTI)')}</Text>
              </View>
              <View style={styles.pillWrap}>
                {targets.map((a) => (
                  <View key={a.house} style={[styles.pill, { backgroundColor: theme.accentBlueSoft }]}>
                    <Text style={[styles.pillTxt, { color: theme.accentBlue }]}>
                      {t('வீடு', 'House')} {a.house}
                      {a.who.length ? ` · ${a.who.join(' ')}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Meaning */}
            {note ? (
              <View style={[styles.about, { borderColor: g.color + '55', backgroundColor: g.color + '12' }]}>
                <Text style={[styles.aboutTxt, { color: theme.textPrimary }]}>{L(note.who[0], note.who[1])}</Text>
                <Text style={[styles.aboutSub, { color: theme.textMuted }]}>{L(note.rules[0], note.rules[1])}</Text>
              </View>
            ) : null}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(6,8,20,0.55)' },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  head: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16, gap: 12, overflow: 'hidden' },
  headGlow: { position: 'absolute', top: -70, right: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.16)' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.4)', marginBottom: 4 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  glyphRing: { width: 66, height: 66, borderRadius: 33, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  glyph: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  glyphTxt: { fontSize: 22, fontWeight: '900' },
  name: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  nameSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14.5, fontWeight: '700', marginTop: 1 },
  nick: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 },
  hChipTxt: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  body: { padding: 16, gap: 12 },
  strength: { borderRadius: 18, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cap: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  verdict: { fontSize: 14, fontWeight: '900' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  grid: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, borderRadius: 18, padding: 13, gap: 3 },
  factCapRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  factCap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  factVal: { fontSize: 16, fontWeight: '800', lineHeight: 21 },
  factSub: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  varga: { borderRadius: 16, padding: 12, gap: 2 },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  pillTxt: { fontSize: 13, fontWeight: '800' },
  about: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 6 },
  aboutTxt: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  aboutSub: { fontSize: 12.5, lineHeight: 18, fontWeight: '600' },
});
