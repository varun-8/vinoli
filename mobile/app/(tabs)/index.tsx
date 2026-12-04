import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarDays,
  Compass,
  HeartHandshake,
  NotebookText,
  ChevronRight,
  MapPin,
  Navigation,
  Settings,
  Sparkles,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, TileKey, useVinnoli } from '../../src/context/AppContext';
import { castBirthChart } from '../../src/vedic/chart';
import { PressScale, Reveal } from '../../src/components/ui';
import { SkyCardBackground } from '../../src/components/jathagam/SkyCardBackground';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Tile {
  ta: string;
  en: string;
  icon: IconType;
  route: string;
  tone: TileKey;
  subTa?: string;
  subEn?: string;
}

const FEATURED: (Tile & { subTa: string; subEn: string })[] = [
  { ta: 'ஜாதகம்', en: 'Jathagam', subTa: 'கட்டம், தசை, பலம்', subEn: 'Chart, dasha, strengths', icon: Sparkles, route: '/jathagam-detail', tone: 'blue' },
  { ta: 'பொருத்தம்', en: 'Porutham', subTa: 'திருமணப் பொருத்தம்', subEn: 'Marriage matching', icon: HeartHandshake, route: '/(tabs)/porutham', tone: 'pink' },
];

const QUICK: Tile[] = [
  { ta: 'நாட்காட்டி', en: 'Calendar', icon: CalendarDays, route: '/(tabs)/calendar', tone: 'orange', subTa: 'தமிழ் நாட்கள்', subEn: 'Tamil days' },
  { ta: 'முகூர்த்தம்', en: 'Muhurtham', icon: CalendarCheck, route: '/muhurtham', tone: 'purple', subTa: 'நல்ல நேரம்', subEn: 'Auspicious' },
  { ta: 'பலகை', en: 'Palagai', icon: Compass, route: '/canvas', tone: 'sky', subTa: 'வரைபலகை', subEn: 'Chart board' },
  { ta: 'குறிப்புகள்', en: 'Notes', icon: NotebookText, route: '/notes', tone: 'red', subTa: 'தசை குறிப்பு', subEn: 'Dasha notes' },
  { ta: 'திசைகாட்டி', en: 'Compass', icon: Navigation, route: '/compass', tone: 'violet', subTa: 'வாஸ்து திசை', subEn: 'Direction' },
];

export default function HomeScreen() {
  const { lang, theme, t, location, openLocationPicker, activeInput, savedProfiles, selectProfile, ayanamsa, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const pad = width < 380 ? 14 : 18;
  const gap = width < 380 ? 10 : 14;
  // measure the real grid width so the 3 columns always fit exactly, whatever the screen
  const [gridW, setGridW] = useState(0);
  const tileW = Math.floor(((gridW || width - pad * 2) - gap * 2) / 3);

  const [nowMs] = useState(() => Date.now());
  const dm = chart.dasha.currentMahadasha;
  const dashaPct = Math.min(1, Math.max(0, (nowMs - Date.parse(dm.startIso)) / (Date.parse(dm.endIso) - Date.parse(dm.startIso))));
  const heroFacts = [
    { k: t('ராசி', 'RASI'), v: lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en },
    { k: t('லக்னம்', 'LAGNA'), v: lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en },
    { k: t('நட்சத்திரம்', 'STAR'), v: lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? t('காலை வணக்கம்', 'Good morning') : h < 17 ? t('மதிய வணக்கம்', 'Good afternoon') : t('மாலை வணக்கம்', 'Good evening');
  })();

  // Moon / Lagna for the recent charts (computed once per list)
  const recent = useMemo(() => {
    return savedProfiles.slice(0, 6).map((p) => {
      try {
        const c = castBirthChart({ ...p, ayanamsa });
        return { p, moon: lang === 'ta' ? c.moonSign.ta : c.moonSign.en, lagna: lang === 'ta' ? c.ascendant.ta : c.ascendant.en };
      } catch {
        return { p, moon: '—', lagna: '—' };
      }
    });
  }, [savedProfiles, lang, ayanamsa]);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: pad, paddingBottom: 64 + Math.max(insets.bottom, 12) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Reveal>
          <View style={styles.topRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.greet, { color: theme.textMuted }]} numberOfLines={1}>
                {greeting}, {activeInput.name.split(' ')[0]}
              </Text>
              <Text style={[styles.brand, { color: theme.accentBlue }]} numberOfLines={1}>
                {t('விண்ணொளி', 'Vinnoli')}
              </Text>
              <Text style={[styles.brandSub, { color: theme.textMuted }]} numberOfLines={1}>
                {t('VINNOLI · வேத ஜோதிடம்', 'விண்ணொளி · VEDIC ASTROLOGY')}
              </Text>
            </View>
            <PressScale
              onPress={() => router.push('/settings' as Href)}
              scaleTo={0.92}
              accessibilityRole="button"
              accessibilityLabel={t('அமைப்புகள்', 'Settings')}
              style={[styles.circleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
            >
              <Settings size={19} color={theme.textPrimary} strokeWidth={2.2} />
            </PressScale>
          </View>
          <Pressable
            onPress={openLocationPicker}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t('இடத்தை மாற்று', 'Change location')}
            style={[styles.locChip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
          >
            <MapPin size={13} color={theme.accentBlue} />
            <Text style={[styles.locLine, { color: theme.textPrimary }]} numberOfLines={1}>
              {location.label}
            </Text>
            <ChevronRight size={13} color={theme.textMuted} />
          </Pressable>
        </Reveal>

        {/* Active chart hero */}
        <Reveal delay={40} distance={14}>
          <PressScale onPress={() => router.push('/jathagam-detail' as Href)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={t('ஜாதகம் திற', 'Open chart')}>
            <LinearGradient colors={['#17122E', '#2C2460', '#14102B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <SkyCardBackground />
              <View style={styles.heroTop}>
                <View style={styles.heroTag}>
                  <View style={styles.heroLive} />
                  <Text style={styles.heroTagTxt}>{t('செயலில் உள்ள ஜாதகம்', 'ACTIVE CHART')}</Text>
                </View>
                <ChevronRight size={18} color="rgba(255,255,255,0.8)" />
              </View>
              <Text style={styles.heroName} numberOfLines={1}>
                {activeInput.name}
              </Text>
              <View style={styles.heroFacts}>
                {heroFacts.map((f) => (
                  <View key={f.k} style={styles.heroFact}>
                    <Text style={styles.heroKey}>{f.k}</Text>
                    <Text style={styles.heroVal} numberOfLines={1} adjustsFontSizeToFit>
                      {f.v}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.heroDasha}>
                <View style={styles.heroDashaRow}>
                  <Text style={styles.heroDashaTxt}>
                    ⏳ {lang === 'ta' ? dm.lordTa : dm.lordEn} {t('தசை', 'Dasha')} · {t('புக்தி', 'Bhukti')} {lang === 'ta' ? chart.dasha.currentBhukti.lordTa : chart.dasha.currentBhukti.lordEn}
                  </Text>
                  <Text style={styles.heroDashaPct}>{Math.round(dashaPct * 100)}%</Text>
                </View>
                <View style={styles.heroTrack}>
                  <LinearGradient colors={['#FDE68A', '#F59E0B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.heroFill, { width: `${Math.round(dashaPct * 100)}%` }]} />
                </View>
              </View>
            </LinearGradient>
          </PressScale>
        </Reveal>

        {/* Featured */}
        <View style={styles.featRow}>
          {FEATURED.map((f, i) => (
            <Reveal key={f.en} delay={60 + i * 60} distance={14} duration={340} style={{ flex: 1 }}>
              <PressScale onPress={() => router.push(f.route as Href)} scaleTo={0.96} accessibilityRole="button" accessibilityLabel={t(f.ta, f.en)}>
                <LinearGradient colors={theme.tiles[f.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.feat}>
                  <View pointerEvents="none" style={styles.featMark}>
                    <f.icon size={96} color="rgba(255,255,255,0.14)" strokeWidth={1.6} />
                  </View>
                  <View style={styles.featIcon}>
                    <f.icon size={22} color="#FFF" strokeWidth={2.2} />
                  </View>
                  <View>
                    <Text style={styles.featTitle} numberOfLines={1}>
                      {t(f.ta, f.en)}
                    </Text>
                    <Text style={styles.featSub} numberOfLines={1}>
                      {t(f.subTa, f.subEn)}
                    </Text>
                  </View>
                </LinearGradient>
              </PressScale>
            </Reveal>
          ))}
        </View>

        {/* Quick tools */}
        <View style={{ gap: 12 }}>
          <Reveal delay={140}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('கருவிகள்', 'Explore')}</Text>
          </Reveal>
          <View style={[styles.grid, { columnGap: gap, rowGap: gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
            {QUICK.map((tile, i) => (
              <Reveal key={tile.en} delay={180 + i * 45} distance={12} duration={320}>
                <PressScale onPress={() => router.push(tile.route as Href)} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={t(tile.ta, tile.en)}>
                  <View style={[styles.quick, { width: tileW, backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                    <LinearGradient colors={theme.tiles[tile.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quickIcon}>
                      <tile.icon size={22} color="#FFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <View style={{ alignItems: 'center', gap: 1 }}>
                      <Text style={[styles.quickLabel, { color: theme.textPrimary }]} numberOfLines={1}>
                        {t(tile.ta, tile.en)}
                      </Text>
                      <Text style={[styles.quickSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {t(tile.subTa ?? '', tile.subEn ?? '')}
                      </Text>
                    </View>
                  </View>
                </PressScale>
              </Reveal>
            ))}
          </View>
        </View>

        {/* Recent charts */}
        <Reveal delay={420}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('சமீப ஜாதகங்கள்', 'Recent charts')}</Text>
            <Pressable onPress={() => router.push('/(tabs)/jathagam' as Href)} hitSlop={12} accessibilityRole="link">
              <Text style={[styles.viewAll, { color: theme.accentBlue }]}>{t('அனைத்தும்', 'View all')}</Text>
            </Pressable>
          </View>
        </Reveal>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingHorizontal: pad }}
          style={{ marginHorizontal: -pad }}
        >
          {recent.map(({ p, moon, lagna }) => {
            const active = p.id === activeInput.id;
            const rel = RELATION_LABELS[p.relation] || RELATION_LABELS.other;
            return (
              <ProfileCard
                key={p.id}
                p={p}
                moon={moon}
                lagna={lagna}
                active={active}
                relLabel={lang === 'ta' ? rel.ta.split(' ')[0] : rel.en}
                onPress={() => {
                  selectProfile(p);
                  router.push('/jathagam-detail' as Href);
                }}
              />
            );
          })}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

function ProfileCard({
  p,
  moon,
  lagna,
  active,
  relLabel,
  onPress,
}: {
  p: SavedProfile;
  moon: string;
  lagna: string;
  active: boolean;
  relLabel: string;
  onPress: () => void;
}) {
  const { theme, t } = useVinnoli();
  return (
    <PressScale onPress={onPress} scaleTo={0.97}>
      <View style={[styles.pCard, { backgroundColor: theme.bgSurface, borderColor: active ? theme.accentBlue : theme.border, borderWidth: active ? 1.5 : StyleSheet.hairlineWidth }]}>
        <View style={styles.pTop}>
          <LinearGradient colors={active ? theme.gradientPrimary : [theme.bgSubtle, theme.bgSubtle]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pAvatar}>
            <Text style={[styles.pInitial, { color: active ? '#FFF' : theme.textPrimary }]}>{p.name.trim().charAt(0).toUpperCase()}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pName, { color: theme.textPrimary }]} numberOfLines={1}>
              {p.name}
            </Text>
            <View style={styles.pRelRow}>
              {active ? <View style={[styles.pLive, { backgroundColor: theme.green }]} /> : null}
              <Text style={[styles.pRel, { color: active ? theme.accentBlue : theme.textMuted }]} numberOfLines={1}>
                {active ? `${t('செயலில்', 'Active')} · ${relLabel}` : relLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.pTiles}>
          <View style={[styles.pTile, { backgroundColor: theme.bgSubtle }]}>
            <Text style={[styles.pKey, { color: theme.textMuted }]}>{t('ராசி', 'MOON')}</Text>
            <Text style={[styles.pVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
              {moon}
            </Text>
          </View>
          <View style={[styles.pTile, { backgroundColor: theme.bgSubtle }]}>
            <Text style={[styles.pKey, { color: theme.textMuted }]}>{t('லக்னம்', 'LAGNA')}</Text>
            <Text style={[styles.pVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
              {lagna}
            </Text>
          </View>
        </View>

        <View style={styles.pFoot}>
          <MapPin size={13} color={theme.textMuted} />
          <Text style={[styles.pPlaceText, { color: theme.textMuted }]} numberOfLines={1}>
            {p.place.split(',')[0]}
          </Text>
          <View style={[styles.pGo, { backgroundColor: theme.accentBlueSoft }]}>
            <ChevronRight size={14} color={theme.accentBlue} strokeWidth={2.6} />
          </View>
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingTop: 12, gap: 18 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  greet: { fontSize: 13, fontWeight: '600' },
  brand: { fontSize: 32, lineHeight: 42, fontWeight: '800', letterSpacing: -0.5, paddingTop: 2 },
  brandSub: { fontSize: 10.5, lineHeight: 15, fontWeight: '800', letterSpacing: 1.2 },
  locChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7, marginTop: 10, maxWidth: '100%' },
  locLine: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 28, padding: 16, gap: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,233,168,0.16)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  heroLive: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80' },
  heroTagTxt: { color: '#FFE9A8', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  heroName: { color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heroFacts: { flexDirection: 'row', gap: 8 },
  heroFact: { flex: 1, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, gap: 2, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)' },
  heroKey: { color: 'rgba(255,255,255,0.65)', fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8 },
  heroVal: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  heroDasha: { gap: 6 },
  heroDashaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroDashaTxt: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '700', flex: 1 },
  heroDashaPct: { color: '#FDE68A', fontSize: 12, fontWeight: '800' },
  heroTrack: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' },
  heroFill: { height: 5, borderRadius: 3 },
  featRow: { flexDirection: 'row', gap: 12 },
  feat: { borderRadius: 26, padding: 16, minHeight: 116, justifyContent: 'space-between', overflow: 'hidden' },
  featMark: { position: 'absolute', right: -14, bottom: -14 },
  featIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  featTitle: { color: '#FFF', fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  featSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 1 },
  quick: { borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6, gap: 9 },
  quickIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '800' },
  quickSub: { fontSize: 10.5, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  pCard: { width: 232, borderRadius: 24, padding: 14, gap: 14 },
  pTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  pInitial: { fontSize: 19, fontWeight: '800' },
  pName: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
  pRelRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  pLive: { width: 6, height: 6, borderRadius: 3 },
  pRel: { fontSize: 12, fontWeight: '700' },
  pTiles: { flexDirection: 'row', gap: 8 },
  pTile: { flex: 1, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 11, gap: 2 },
  pKey: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  pVal: { fontSize: 14.5, fontWeight: '800' },
  pFoot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pPlaceText: { fontSize: 12, fontWeight: '600', flex: 1 },
  pGo: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  viewAll: { fontSize: 13, fontWeight: '700' },
});
