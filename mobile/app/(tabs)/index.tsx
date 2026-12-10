import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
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
  Plus,
  Settings,
  Share2,
  Sparkles,
  WandSparkles,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, TileKey, useVinnoli } from '../../src/context/AppContext';
import { castBirthChart } from '../../src/vedic/chart';
import { PressScale, Reveal, Skeleton } from '../../src/components/ui';
import { DailyShieldCard } from '../../src/components/DailyShieldCard';
import { SkyCardBackground, skyColors } from '../../src/components/jathagam/SkyCardBackground';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeTamilFestivals } from '../../src/vedic/dayDetails';
import { moonPhaseEmoji, VRATAM_EMOJI, VRATAM_META, VratamType } from '../../src/components/calendar/meta';
import { useToday } from '../../src/components/calendar/useToday';
import { useNowHours } from '../../src/components/almanac/useNowHours';
import { isAiEnabled, useAiConfig } from '../../src/services/aiConfig';
import { describeNow, nowStatus } from '../../src/vedic/nowStatus';
import { dayShareText } from '../../src/vedic/shareToday';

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
  { ta: 'திசைகாட்டி', en: 'Compass', icon: Navigation, route: '/compass', tone: 'violet', subTa: 'திசை · வாஸ்து', subEn: 'Direction · Vastu' },
  // Opens the in-app AI astrologer when a key is set, otherwise the copy-prompt builder (see the route override below).
  { ta: 'AI ஜோதிடர்', en: 'AI reading', icon: WandSparkles, route: '/ai-prompt', tone: 'cyan', subTa: 'கேள்வி கேளுங்கள்', subEn: 'Ask your chart' },
];

export default function HomeScreen() {
  const { lang, theme, t, location, openLocationPicker, activeInput, savedProfiles, selectProfile, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const pad = width < 380 ? 14 : 18;
  const gap = width < 380 ? 10 : 14;
  // measure the real grid width so the 3 columns always fit exactly, whatever the screen
  const [gridW, setGridW] = useState(0);
  const tileW = Math.floor(((gridW || width - pad * 2) - gap * 2) / 3);

  // Today's almanac highlights for the current location; recomputed when the date rolls over.
  const todayStr = useToday();
  const today = useMemo(() => {
    try {
      const p = computePanchangam(todayStr, location.lat, location.lng, location.timezone);
      const x = getTamilCalendarExtras(todayStr, location.lat, location.lng, location.timezone);
      const festival = computeTamilFestivals(todayStr, location.lat, location.lng, location.timezone, x)[0];
      // Yesterday's panchangam: before sunrise the night Gowri slots still follow it.
      const y = new Date(todayStr + 'T12:00:00');
      y.setDate(y.getDate() - 1);
      const prev = computePanchangam(`${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`, location.lat, location.lng, location.timezone);
      return { p, x, festival, prev };
    } catch {
      return null;
    }
  }, [todayStr, location.lat, location.lng, location.timezone]);
  // One entry per fact: the tithi/star/yoga/karana grid, plus a single special-day badge (a vratam wins over a festival).
  const panchang: [string, string][] = today
    ? [
        [t('திதி', 'Tithi'), lang === 'ta' ? today.p.tithi.ta : today.p.tithi.en],
        [t('நட்சத்திரம்', 'Star'), lang === 'ta' ? today.p.nakshatra.ta : today.p.nakshatra.en],
      ]
    : [];
  const special = today
    ? today.x.vratamType
      ? `${VRATAM_EMOJI[today.x.vratamType as VratamType]} ${lang === 'ta' ? VRATAM_META[today.x.vratamType as VratamType].nameTa : VRATAM_META[today.x.vratamType as VratamType].nameEn}`
      : today.festival
        ? `🪔 ${lang === 'ta' ? today.festival.ta : today.festival.en}`
        : ''
    : '';

  const { config: aiConfig } = useAiConfig();
  const aiRoute = isAiEnabled(aiConfig) ? '/ai-chat' : '/ai-prompt';
  const nowH = useNowHours(location.timezone);
  const nowSt = today ? nowStatus(today.p, nowH, today.prev) : null;
  const now = nowSt ? describeNow(nowSt, lang) : null;
  const nowTone = nowSt?.tone ?? 'neutral';

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? t('காலை வணக்கம்', 'Good morning') : h < 17 ? t('மதிய வணக்கம்', 'Good afternoon') : t('மாலை வணக்கம்', 'Good evening');
  })();

  // Moon / Lagna for the recent charts (computed once per list)
  // Computed after the first paint so Home appears instantly; skeleton cards fill the gap.
  const [recent, setRecent] = useState<{ p: SavedProfile; moon: string; lagna: string }[] | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      setRecent(
        savedProfiles.slice(0, 6).map((p) => {
          try {
            const c = castBirthChart({ ...p, ayanamsa });
            return { p, moon: lang === 'ta' ? c.moonSign.ta : c.moonSign.en, lagna: lang === 'ta' ? c.ascendant.ta : c.ascendant.en };
          } catch {
            return { p, moon: '—', lagna: '—' };
          }
        })
      );
    }, 60);
    return () => clearTimeout(handle);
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

        {/* Today */}
        {today ? (
          <Reveal delay={30}>
            <PressScale onPress={() => router.push('/(tabs)/calendar' as Href)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={t('இன்றைய பஞ்சாங்கம்', "Today's almanac")}>
              <LinearGradient colors={skyColors('Su')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.today}>
                <SkyCardBackground planet="Su" />
                <View style={styles.todayHead}>
                  <Text style={styles.todayCap}>{t('இன்று', 'TODAY')} · {lang === 'ta' ? today.p.vara.ta : today.p.vara.en}</Text>
                  <View style={{ flex: 1 }} />
                  <Pressable
                    onPress={() => Share.share({ message: dayShareText(today.p, today.x, { lang, place: location.label, special: special || undefined }) }).catch(() => {})}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('இன்றைய பஞ்சாங்கத்தைப் பகிர்', "Share today's panchangam")}
                    style={styles.shareBtn}
                  >
                    <Share2 size={14} color="#FFF" strokeWidth={2.4} />
                  </Pressable>
                  <ChevronRight size={16} color="rgba(255,255,255,0.8)" />
                </View>
                <View style={styles.todayDateRow}>
                  <Text style={styles.todayDay}>{Number(todayStr.slice(8))}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.todayMonth} numberOfLines={1}>
                      {new Date(todayStr + 'T00:00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { month: 'long', year: 'numeric' })}
                    </Text>
                    <Text style={styles.todayTamil} numberOfLines={1}>
                      {lang === 'ta' ? today.x.tamilMonthTa : today.x.tamilMonthEn} {today.x.tamilDay}
                    </Text>
                  </View>
                  <Text style={styles.todayMoon}>{moonPhaseEmoji(today.p.tithi.index, today.p.tithi.pakshaEn.startsWith('Shukla'))}</Text>
                </View>
                {special ? (
                  <View style={styles.todayBadge}>
                    <Text style={styles.todayBadgeTxt} numberOfLines={1}>
                      {special}
                    </Text>
                  </View>
                ) : null}
                <Text style={styles.todayLine} numberOfLines={2}>
                  {panchang.map(([k, v]) => `${k}: ${v}`).join('   ·   ')}
                </Text>
                {now ? (
                  <View style={styles.nowPill}>
                    <View style={[styles.nowDot, { backgroundColor: nowTone === 'good' ? '#4ADE80' : nowTone === 'avoid' ? '#FB7185' : 'rgba(255,255,255,0.6)' }]} />
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={styles.todayVal} numberOfLines={1}>
                        {t('இப்போது', 'Now')} · {now.main}
                      </Text>
                      {now.next ? (
                        <Text style={styles.todayKey} numberOfLines={1}>
                          {now.next}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ) : null}
                <View style={styles.todayRow}>
                  <View style={styles.todayPill}>
                    <Text style={styles.todayKey}>🔴 {t('ராகு காலம்', 'Rahu Kalam')}</Text>
                    <Text style={styles.todayVal}>{today.p.rahuKalam.start} – {today.p.rahuKalam.end}</Text>
                  </View>
                  <View style={styles.todayPill}>
                    <Text style={styles.todayKey}>🟠 {t('எமகண்டம்', 'Yamagandam')}</Text>
                    <Text style={styles.todayVal}>{today.p.yamagandam.start} – {today.p.yamagandam.end}</Text>
                  </View>
                </View>
              </LinearGradient>
            </PressScale>
          </Reveal>
        ) : null}

        <DailyShieldCard />

        {/* Featured */}
        <View style={styles.featRow}>
          {FEATURED.map((f, i) => (
            <Reveal key={f.en} delay={60 + i * 60} distance={14} duration={340} style={{ flex: 1 }}>
              <PressScale onPress={() => router.push(f.route as Href)} scaleTo={0.96} accessibilityRole="button" accessibilityLabel={t(f.ta, f.en)}>
                <LinearGradient colors={theme.tiles[f.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.feat}>
                  <View pointerEvents="none" style={styles.featMark}>
                    <f.icon size={84} color="rgba(255,255,255,0.14)" strokeWidth={1.6} />
                  </View>
                  <View style={styles.featIcon}>
                    <f.icon size={22} color="#FFF" strokeWidth={2.2} />
                  </View>
                  <View style={styles.featFoot}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.featTitle} numberOfLines={1}>
                        {t(f.ta, f.en)}
                      </Text>
                      <Text style={styles.featSub} numberOfLines={1}>
                        {t(f.subTa, f.subEn)}
                      </Text>
                    </View>
                    <View style={styles.featGo}>
                      <ChevronRight size={15} color="#FFF" strokeWidth={2.6} />
                    </View>
                  </View>
                </LinearGradient>
              </PressScale>
            </Reveal>
          ))}
        </View>

        {/* Quick tools */}
        <View style={{ gap: 12 }}>
          <Reveal delay={140}>
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>{t('கருவிகள்', 'Explore')}</Text>
          </Reveal>
          <View style={[styles.grid, { columnGap: gap, rowGap: gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
            {QUICK.map((tile, i) => (
              <Reveal key={tile.en} delay={180 + i * 45} distance={12} duration={320}>
                <PressScale onPress={() => router.push((tile.route === '/ai-prompt' ? aiRoute : tile.route) as Href)} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={t(tile.ta, tile.en)}>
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
            <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>{t('சமீப ஜாதகங்கள்', 'Recent charts')}</Text>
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
          {recent === null
            ? Array.from({ length: Math.min(savedProfiles.length, 3) || 1 }, (_, i) => <Skeleton key={i} style={styles.pSkeleton} />)
            : recent.map(({ p, moon, lagna }) => {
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
          {recent !== null ? (
            <PressScale onPress={() => router.push('/newchart' as Href)} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={t('புதிய ஜாதகம்', 'New chart')}>
              <View style={[styles.pNew, { borderColor: theme.border }]}>
                <View style={[styles.pNewIcon, { backgroundColor: theme.accentBlueSoft }]}>
                  <Plus size={22} color={theme.accentBlue} strokeWidth={2.4} />
                </View>
                <Text style={[styles.pNewTxt, { color: theme.textPrimary }]}>{t('புதிய ஜாதகம்', 'New chart')}</Text>
              </View>
            </PressScale>
          ) : null}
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
            <Text style={[styles.pVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {moon}
            </Text>
          </View>
          <View style={[styles.pTile, { backgroundColor: theme.bgSubtle }]}>
            <Text style={[styles.pKey, { color: theme.textMuted }]}>{t('லக்னம்', 'LAGNA')}</Text>
            <Text style={[styles.pVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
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
  container: { paddingTop: 12, gap: 22 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  greet: { fontSize: 13, fontWeight: '600' },
  brand: { fontSize: 32, lineHeight: 42, fontWeight: '800', letterSpacing: -0.5, paddingTop: 2 },
  brandSub: { fontSize: 10.5, lineHeight: 15, fontWeight: '800', letterSpacing: 1.2 },
  locChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 12, minHeight: 36, marginTop: 10, maxWidth: '100%' },
  locLine: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  today: { borderRadius: 26, padding: 16, gap: 10, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,211,110,0.3)' },
  todayHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shareBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  todayDateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  todayDay: { color: '#FFF', fontSize: 52, fontWeight: '800', letterSpacing: -2, lineHeight: 56 },
  todayMonth: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  todayTamil: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600', marginTop: 2 },
  todayMoon: { fontSize: 38 },
  todayBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  todayBadgeTxt: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  todayCap: { color: 'rgba(255,255,255,0.88)', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8 },
  todayLine: { color: '#FFF', fontSize: 14, fontWeight: '700', lineHeight: 21 },
  todayRow: { flexDirection: 'row', gap: 8 },
  nowPill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12 },
  nowDot: { width: 9, height: 9, borderRadius: 5 },
  todayPill: { flex: 1, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 11, gap: 2 },
  todayKey: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '700' },
  todayVal: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  featRow: { flexDirection: 'row', gap: 12 },
  feat: { borderRadius: 26, padding: 14, minHeight: 100, justifyContent: 'space-between', overflow: 'hidden' },
  featMark: { position: 'absolute', right: -14, bottom: -14 },
  featIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  featFoot: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  featGo: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  featTitle: { color: '#FFF', fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  featSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 1 },
  quick: { borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6, gap: 9 },
  quickIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '800' },
  quickSub: { fontSize: 10.5, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  pNew: { width: 132, height: 148, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 10 },
  pNewIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  pNewTxt: { fontSize: 13, fontWeight: '800' },
  pSkeleton: { width: 232, height: 148, borderRadius: 24 },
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
