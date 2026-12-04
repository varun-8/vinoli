import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { Card, Reveal } from '../src/components/ui';
import {
  BIRDS,
  BIRD_INFO,
  PakshiBird,
  PakshiState,
  STATE_INFO,
  bestWindow,
  birthPaksha,
  computePakshiTimeline,
  currentSegment,
  janmaPakshi,
  nextAvoid,
} from '../src/vedic/panchaPakshi';

const pad = (n: number) => String(n).padStart(2, '0');
const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
};

/** Pancha Pakshi: the birth bird, what it is doing this minute, and the next good window for important things. */
export default function PanchaPakshiScreen() {
  const { theme, t, lang, chart, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const paksha = useMemo(() => birthPaksha(chart), [chart]);
  const janma = janmaPakshi(chart.nakshatra.index, paksha);
  const [bird, setBird] = useState<PakshiBird>(janma);
  useEffect(() => setBird(janma), [janma]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const build = (ms: number) => computePakshiTimeline(bird, new Date(ms), location.lat, location.lng, location.timezone);
  const [tl, setTl] = useState(() => build(now));
  const [built, setBuilt] = useState({ bird, lat: location.lat, lng: location.lng });
  // Rebuild when the bird or place changes, or when the Pancha Pakshi day (sunrise to sunrise) rolls over.
  useEffect(() => {
    const stale = built.bird !== bird || built.lat !== location.lat || built.lng !== location.lng || (tl.available && (now >= tl.nextSunrise || now < tl.sunrise));
    if (stale) {
      setTl(build(now));
      setBuilt({ bird, lat: location.lat, lng: location.lng });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, bird, location.lat, location.lng]);

  const stateColor = (s: PakshiState) => ({ ruling: theme.gold, eating: theme.green, walking: theme.accentBlue, sleeping: theme.textMuted, dying: theme.rose })[s];
  const clock = (ms: number) => new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { timeZone: location.timezone, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(ms));
  const stateName = (s: PakshiState) => L(STATE_INFO[s].ta, STATE_INFO[s].en);
  const info = BIRD_INFO[bird];

  const seg = currentSegment(tl, now);
  const win = bestWindow(tl, now);
  const avoid = nextAvoid(tl, now);
  const inWindow = win && win.start <= now;
  const dayStart = tl.available ? tl.sunrise : 0;
  const dayEnd = tl.available ? tl.nextSunrise : 1;
  const yamaSegs = tl.available && seg ? tl.segments.filter((s) => s.yama === seg.yama) : [];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')} style={styles.barBtn}>
          <ChevronLeft size={26} color={theme.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{t('பஞ்ச பட்சி', 'Pancha Pakshi')}</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, 12) + 28 }]} showsVerticalScrollIndicator={false}>
        <Reveal>
          <LinearGradient colors={skyColors('Mo')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
            <SkyCardBackground planet="Mo" />
            <Text style={styles.heroEmoji}>{info.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroCap}>{bird === janma ? t('ஜன்ம பட்சி', 'YOUR BIRTH BIRD') : t('பார்க்கும் பட்சி', 'VIEWING')}</Text>
              <Text style={styles.heroName}>{L(info.ta, info.en)}</Text>
              <Text style={styles.heroMeta} numberOfLines={1}>
                {L(chart.nakshatra.ta, chart.nakshatra.en)} · {paksha === 'shukla' ? t('வளர்பிறை', 'Shukla') : t('தேய்பிறை', 'Krishna')}
              </Text>
            </View>
          </LinearGradient>
        </Reveal>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -14 }}>
          {BIRDS.map((b) => {
            const on = b === bird;
            return (
              <Pressable key={b} onPress={() => setBird(b)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, { backgroundColor: on ? theme.textPrimary : theme.bgSurface, borderColor: on ? theme.textPrimary : theme.border }]}>
                <Text style={{ color: on ? theme.bgCanvas : theme.textPrimary, fontSize: 13, fontWeight: '700' }}>
                  {BIRD_INFO[b].emoji} {L(BIRD_INFO[b].ta, BIRD_INFO[b].en)}
                  {b === janma ? ' ★' : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {!tl.available ? (
          <Card style={styles.card}>
            <Text style={[styles.h, { color: theme.textPrimary }]}>{t('இன்றைய அட்டவணை இல்லை', 'No verified table for today')}</Text>
            <Text style={[styles.note, { color: theme.textMuted }]}>
              {t('இந்த கிழமை & பட்சத்திற்கான நேர அட்டவணை சரிபார்க்கப்படவில்லை, அதனால் ஊகிக்கவில்லை.', 'The timing table for this weekday and paksha did not pass the app’s consistency check, so nothing is guessed.')}
            </Text>
          </Card>
        ) : (
          <>
            {/* Live state */}
            <Card style={styles.card}>
              {seg ? (
                <>
                  <View style={styles.liveTop}>
                    <View style={[styles.dot, { backgroundColor: stateColor(seg.sub) }]} />
                    <Text style={[styles.cap, { color: theme.textMuted }]}>{t('இப்போது', 'RIGHT NOW')}</Text>
                    <View style={{ flex: 1 }} />
                    <Text style={[styles.cap, { color: theme.textMuted }]}>{seg.night ? t('இரவு', 'NIGHT') : t('பகல்', 'DAY')}</Text>
                  </View>
                  <Text style={[styles.big, { color: stateColor(seg.sub) }]}>{stateName(seg.sub)}</Text>
                  <View style={[styles.track, { backgroundColor: theme.bgSubtle }]}>
                    <View style={{ width: `${Math.min(100, Math.max(2, ((now - seg.start) / (seg.end - seg.start)) * 100))}%`, height: '100%', borderRadius: 4, backgroundColor: stateColor(seg.sub) }} />
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.note, { color: theme.textMuted }]}>{clock(seg.start)}</Text>
                    <Text style={[styles.count, { color: theme.textPrimary }]}>{t('மாற்றம்', 'changes in')} {mmss(seg.end - now)}</Text>
                    <Text style={[styles.note, { color: theme.textMuted }]}>{clock(seg.end)}</Text>
                  </View>
                  <Text style={[styles.note, { color: theme.textMuted }]}>
                    {t('இந்த யாமம்', 'This yama')}: <Text style={{ color: stateColor(seg.main), fontWeight: '800' }}>{stateName(seg.main)}</Text> · {clock(yamaSegs[0].start)}–{clock(yamaSegs[yamaSegs.length - 1].end)}
                  </Text>
                </>
              ) : (
                <Text style={[styles.note, { color: theme.textMuted }]}>
                  {t('இந்த நேரத்திற்கான அட்டவணை சரிபார்க்கப்படவில்லை (அதனால் ஊகிக்கவில்லை).', 'The table for this part of the day did not pass the app’s consistency check, so nothing is shown for it.')}
                </Text>
              )}
            </Card>

            {/* Best next window */}
            <Card style={[styles.card, { borderColor: theme.green, borderWidth: 1 }]}>
              <Text style={[styles.cap, { color: theme.green }]}>{t('சிறந்த அடுத்த நேரம்', 'BEST NEXT WINDOW')}</Text>
              {win ? (
                <>
                  <Text style={[styles.h, { color: theme.textPrimary }]}>
                    {clock(win.start)} – {clock(win.end)}
                  </Text>
                  <Text style={[styles.count, { color: theme.textPrimary }]}>
                    {inWindow ? `${t('இப்போது நல்ல நேரம் · முடிய', 'Open now · ends in')} ${mmss(win.end - now)}` : `${t('தொடங்க', 'Starts in')} ${mmss(win.start - now)}`}
                  </Text>
                  <Text style={[styles.note, { color: theme.textMuted }]}>
                    {t('முக்கிய அழைப்பு, பயணம், முடிவுகளுக்கு: யாமம்', 'For key calls, travel and decisions: yama')} {stateName(win.main)} · {stateName(win.sub)}
                  </Text>
                </>
              ) : (
                <Text style={[styles.note, { color: theme.textMuted }]}>{t('இன்று மேலும் நல்ல நேரம் இல்லை; நாளை சூரிய உதயத்தில் புதிய கணக்கு.', 'No further good window before sunrise; a fresh day starts then.')}</Text>
              )}
              {avoid ? (
                <Text style={[styles.note, { color: theme.rose }]}>
                  {t('தவிர்க்க', 'Avoid starting')}: {clock(avoid.start)} – {clock(avoid.end)}
                </Text>
              ) : null}
            </Card>

            {/* Day timeline */}
            <Card style={styles.card}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>{t('இந்த நாள் (சூரிய உதயம் → உதயம்)', 'THIS DAY (SUNRISE → SUNRISE)')}</Text>
              <View style={styles.strip}>
                {tl.segments.map((s, i) => (
                  <View key={i} style={{ flex: s.end - s.start, backgroundColor: stateColor(s.sub), opacity: s === seg ? 1 : 0.55 }} />
                ))}
                {seg ? <View pointerEvents="none" style={[styles.nowMark, { left: `${((now - dayStart) / (dayEnd - dayStart)) * 100}%`, backgroundColor: theme.textPrimary }]} /> : null}
              </View>
              <View style={styles.rowBetween}>
                <Text style={[styles.note, { color: theme.textMuted }]}>{clock(tl.sunrise)}</Text>
                <Text style={[styles.note, { color: theme.textMuted }]}>{clock(tl.sunset)}</Text>
                <Text style={[styles.note, { color: theme.textMuted }]}>{clock(tl.nextSunrise)}</Text>
              </View>
              {tl.missing.day || tl.missing.night ? (
                <Text style={[styles.note, { color: theme.amber }]}>
                  {tl.missing.day ? t('பகல் அட்டவணை சரிபார்க்கப்படவில்லை.', 'The day table is not verified, so it is left blank.') : t('இரவு அட்டவணை சரிபார்க்கப்படவில்லை.', 'The night table is not verified, so it is left blank.')}
                </Text>
              ) : null}
              {yamaSegs.length ? (
                <View style={{ gap: 2, marginTop: 4 }}>
                  {yamaSegs.map((s) => {
                    const on = s === seg;
                    return (
                      <View key={s.start} style={[styles.subRow, on && { backgroundColor: theme.bgSubtle }]}>
                        <View style={[styles.dot, { backgroundColor: stateColor(s.sub) }]} />
                        <Text style={[styles.subName, { color: theme.textPrimary, fontWeight: on ? '800' : '600' }]}>{stateName(s.sub)}</Text>
                        <Text style={[styles.note, { color: theme.textMuted }]}>
                          {clock(s.start)} – {clock(s.end)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </Card>
          </>
        )}

        <Text style={[styles.note, { color: theme.textMuted, paddingHorizontal: 4 }]}>
          {t(
            'பஞ்ச பட்சி மரபு வழிகாட்டுதல் மட்டுமே. நூல்களிடையே அட்டவணைகள் வேறுபடுகின்றன; இங்கு பயன்படுத்தியவை சுய-சரிபார்ப்பில் தேர்ந்தவை மட்டும். முக்கிய முடிவுகளுக்கு அனுபவமுள்ள பட்சி ஜோதிடரை அணுகவும்.',
            'Pancha Pakshi is a traditional guide only. Published tables differ between sources; this page uses only tables that pass an internal consistency check and shows blanks otherwise. Confirm important decisions with an experienced practitioner.'
          )}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 6 },
  barBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  body: { paddingHorizontal: 14, paddingTop: 4, gap: 10 },
  hero: { borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' },
  heroEmoji: { fontSize: 44 },
  heroCap: { color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  heroName: { color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  heroMeta: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  chips: { gap: 8, paddingHorizontal: 14 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  card: { padding: 14, gap: 8 },
  liveTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  big: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { fontSize: 14, fontWeight: '800' },
  h: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  note: { fontSize: 12, lineHeight: 18 },
  strip: { height: 14, borderRadius: 7, overflow: 'hidden', flexDirection: 'row' },
  nowMark: { position: 'absolute', top: -2, bottom: -2, width: 3, borderRadius: 2 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 10 },
  subName: { flex: 1, fontSize: 13.5 },
});
