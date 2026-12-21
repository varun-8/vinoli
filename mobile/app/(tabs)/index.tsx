import { recentChart } from '../../src/services/recentChartNavigation';
import { addDaysStr } from '../../src/vedic/ephemeris';
import { PAGE_MAX_WIDTH, pageStyles } from '../../src/components/pageStyles';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Compass,
  HeartHandshake,
  NotebookText,
  ChevronRight,
  MapPin,
  Navigation,
  Plus,
  Settings,
  Share2,
  WandSparkles,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, useVinnoli } from '../../src/context/AppContext';
import { castBirthChart } from '../../src/vedic/chart';
import { PressScale, Reveal, Skeleton } from '../../src/components/ui';
import { DailyShieldCard } from '../../src/components/DailyShieldCard';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeTamilFestivals } from '../../src/vedic/dayDetails';
import { VRATAM_META, VratamType } from '../../src/components/calendar/meta';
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
  subTa?: string;
  subEn?: string;
}

const QUICK: Tile[] = [
  { ta: 'நாட்காட்டி', en: 'Calendar', icon: CalendarDays, route: '/(tabs)/calendar', subTa: 'தமிழ் நாட்கள்', subEn: 'Tamil days' },
  { ta: 'முகூர்த்தம்', en: 'Muhurtham', icon: CalendarCheck, route: '/muhurtham', subTa: 'நல்ல நேரம்', subEn: 'Auspicious' },
  { ta: 'பலகை', en: 'Palagai', icon: Compass, route: '/canvas', subTa: 'வரைபலகை', subEn: 'Chart board' },
  { ta: 'குறிப்புகள்', en: 'Notes', icon: NotebookText, route: '/notes', subTa: 'தசை குறிப்பு', subEn: 'Dasha notes' },
  { ta: 'திசைகாட்டி', en: 'Compass', icon: Navigation, route: '/compass', subTa: 'திசை · வாஸ்து', subEn: 'Direction · Vastu' },
  // Opens the in-app AI astrologer when a key is set, otherwise the copy-prompt builder (see the route override below).
  { ta: 'AI ஜோதிடர்', en: 'AI reading', icon: WandSparkles, route: '/ai-prompt', subTa: 'கேள்வி கேளுங்கள்', subEn: 'Ask your chart' },
];

export default function HomeScreen() {
  const { lang, theme, t, location, openLocationPicker, activeInput, savedProfiles, lastOpenedChartId, selectProfile, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const lastOpened = recentChart(savedProfiles, lastOpenedChartId);
  const resumeProfile = lastOpened ?? activeInput;
  const resumeChart = () => {
    if (resumeProfile.id !== activeInput.id) selectProfile(resumeProfile);
    router.push('/jathagam-detail' as Href);
  };

  const { width, fontScale } = useWindowDimensions();

  const pad = width < 380 ? 14 : 18;
  const gap = width < 380 ? 10 : 14;
  // Two comfortable columns on narrow phones and at larger system text sizes.
  const columns = width < 360 || fontScale > 1.2 ? 2 : 3;
  const [gridW, setGridW] = useState(0);
  const idealGridW = Math.min(width, PAGE_MAX_WIDTH) - pad * 2;
  const tileW = Math.max(0, Math.floor((Math.min(gridW || idealGridW, idealGridW) - gap * (columns - 1)) / columns));

  // Today's almanac highlights for the current location; recomputed when the date rolls over.
  const todayStr = useToday(location.timezone);
  const today = useMemo(() => {
    try {
      const p = computePanchangam(todayStr, location.lat, location.lng, location.timezone);
      const x = getTamilCalendarExtras(todayStr, location.lat, location.lng, location.timezone);
      const festival = computeTamilFestivals(todayStr, location.lat, location.lng, location.timezone, x)[0];
      // Yesterday's panchangam: before sunrise the night Gowri slots still follow it.
      const prev = computePanchangam(addDaysStr(todayStr, -1), location.lat, location.lng, location.timezone);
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
      ? `${lang === 'ta' ? VRATAM_META[today.x.vratamType as VratamType].nameTa : VRATAM_META[today.x.vratamType as VratamType].nameEn}`
      : today.festival
        ? `${lang === 'ta' ? today.festival.ta : today.festival.en}`
        : ''
    : '';

  const { config: aiConfig } = useAiConfig();
  const aiRoute = isAiEnabled(aiConfig) ? '/ai-chat' : '/ai-prompt';
  const nowH = useNowHours(location.timezone);
  const nowSt = today ? nowStatus(today.p, nowH, today.prev) : null;
  const now = nowSt ? describeNow(nowSt, lang) : null;
  const nowTone = nowSt?.tone ?? 'neutral';

  const greeting = (() => {
    const h = nowH;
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
          pageStyles.column,
          styles.container,
          { paddingHorizontal: pad, paddingBottom: 64 + Math.max(insets.bottom, 12) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Reveal>
          <View style={styles.topRow}>
            <PressScale onPress={() => router.push('/(tabs)/jathagam' as Href)} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={t('என் ஜாதகங்கள்', 'My charts')}>
              <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.meAvatar}>
                <Text style={styles.meInitial}>{activeInput.name.trim().charAt(0).toUpperCase() || '?'}</Text>
              </LinearGradient>
            </PressScale>
            <View style={{ flex: 1 }}>
              <Text style={[styles.greet, { color: theme.textMuted }]} numberOfLines={1}>
                {greeting}
              </Text>
              <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                {activeInput.name.split(' ')[0]}
              </Text>
            </View>
            <PressScale
              onPress={() => router.push('/settings' as Href)}
              scaleTo={0.92}
              accessibilityRole="button"
              accessibilityLabel={t('அமைப்புகள்', 'Settings')}
              style={[styles.circleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
            >
              <Settings size={19} color={theme.textPrimary} strokeWidth={2} />
            </PressScale>
          </View>
          <Pressable onPress={openLocationPicker} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('இடத்தை மாற்று', 'Change location')} style={[styles.locChip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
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
            <View style={[styles.today, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={styles.todayHead}>
                <View style={[styles.todayIcon, { backgroundColor: theme.accentBlueSoft }]}>
                  <CalendarDays size={20} color={theme.accentBlue} strokeWidth={1.9} />
                </View>
                <View style={styles.todayIdentity}>
                  <Text style={[styles.todayCap, { color: theme.accentBlue }]} accessibilityRole="header">
                    {t('இன்று', 'Today')} · {lang === 'ta' ? today.p.vara.ta : today.p.vara.en}
                  </Text>
                  <Text style={[styles.todayDate, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                    {new Date(todayStr + 'T12:00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </Text>
                  <Text style={[styles.todayTamil, { color: theme.textMuted }]} numberOfLines={1}>
                    {lang === 'ta' ? today.x.tamilMonthTa : today.x.tamilMonthEn} {today.x.tamilDay}
                  </Text>
                </View>
                <Pressable
                  onPress={() => Share.share({ message: dayShareText(today.p, today.x, { lang, place: location.label, special: special || undefined }) }).catch(() => {})}
                  accessibilityRole="button"
                  accessibilityLabel={t('இன்றைய பஞ்சாங்கத்தைப் பகிர்', "Share today's panchangam")}
                  style={[styles.shareBtn, { backgroundColor: theme.bgSubtle }]}
                >
                  <Share2 size={17} color={theme.accentBlue} strokeWidth={1.9} />
                </Pressable>
              </View>
              <View style={[styles.todayFacts, { borderColor: theme.border }]}>
                {panchang.map(([label, value]) => (
                  <View style={styles.todayFact} key={label}>
                    <Text style={[styles.todayKey, { color: theme.textMuted }]}>{label}</Text>
                    <Text style={[styles.todayVal, { color: theme.textPrimary }]} numberOfLines={2}>{value}</Text>
                  </View>
                ))}
                <View style={styles.todayFact}>
                  <Text style={[styles.todayKey, { color: theme.textMuted }]}>{t('ராகு காலம்', 'Rahu Kalam')}</Text>
                  <Text style={[styles.todayVal, { color: theme.textPrimary }]}>{today.p.rahuKalam.start} – {today.p.rahuKalam.end}</Text>
                </View>
                <View style={styles.todayFact}>
                  <Text style={[styles.todayKey, { color: theme.textMuted }]}>{t('எமகண்டம்', 'Yamagandam')}</Text>
                  <Text style={[styles.todayVal, { color: theme.textPrimary }]}>{today.p.yamagandam.start} – {today.p.yamagandam.end}</Text>
                </View>
              </View>
              {special ? (
                <Text style={[styles.todayBadgeTxt, { color: theme.textPrimary }]} numberOfLines={2}>{special}</Text>
              ) : null}
              {now ? (
                <View style={[styles.nowPill, { backgroundColor: nowTone === 'good' ? theme.greenSoft : nowTone === 'avoid' ? theme.roseSoft : theme.bgSubtle }]}>
                  <View style={[styles.nowDot, { backgroundColor: nowTone === 'good' ? theme.green : nowTone === 'avoid' ? theme.rose : theme.textMuted }]} />
                  <Text style={[styles.nowTxt, { color: theme.textPrimary }]} numberOfLines={2}>{now.main}</Text>
                </View>
              ) : null}
              <Pressable
                onPress={() => router.navigate('/(tabs)/panchangam' as Href)}
                accessibilityRole="button"
                accessibilityLabel={t('இன்றைய பஞ்சாங்கம்', "Today's almanac")}
                style={styles.todayLink}
              >
                <Text style={[styles.viewAll, { color: theme.accentBlue }]}>{t('முழு பஞ்சாங்கம்', 'View almanac')}</Text>
                <ChevronRight size={16} color={theme.accentBlue} strokeWidth={2} />
              </Pressable>
            </View>
          </Reveal>
        ) : null}

        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textMuted }]}>
            {t('உங்கள் ஜாதகம்', 'Your chart')}
          </Text>
          <PressScale onPress={resumeChart} scaleTo={0.985} accessibilityRole="button"
            accessibilityLabel={t(`${resumeProfile.name} ஜாதகத்தைத் திற`, `Open ${resumeProfile.name}'s chart`)}>
            <View style={[styles.resumeCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={[styles.resumeIcon, { backgroundColor: theme.accentBlueSoft }]}>
                <ChartNoAxesCombined size={21} strokeWidth={1.9} color={theme.accentBlue} />
              </View>
              <View style={styles.resumeText}>
                <Text style={[styles.resumeCaption, { color: theme.textMuted }]}>
                  {lastOpened ? t('கடைசியா பார்த்த ஜாதகம்', 'Last opened chart') : t('ஜாதகத்தைத் திற', 'Open chart')}
                </Text>
                <Text style={[styles.resumeName, { color: theme.textPrimary }]} numberOfLines={2}>{resumeProfile.name}</Text>
              </View>
              <ChevronRight size={20} color={theme.accentBlue} />
            </View>
          </PressScale>
          <Pressable onPress={() => router.push('/(tabs)/porutham' as Href)} accessibilityRole="button"
            style={[styles.matchLink, { borderColor: theme.border }]}>
            <HeartHandshake size={18} strokeWidth={1.8} color={theme.accentBlue} />
            <Text style={[styles.matchLabel, { color: theme.textPrimary }]}>{t('திருமணப் பொருத்தம்', 'Marriage matching')}</Text>
            <ChevronRight size={17} color={theme.textMuted} />
          </Pressable>
        </View>

        <DailyShieldCard />

        {/* Tools */}
        <View style={{ gap: 12 }}>
          <Reveal delay={140}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textMuted }]}>{t('கருவிகள்', 'Explore')}</Text>
          </Reveal>
          <View style={[styles.grid, { columnGap: gap, rowGap: gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
            {QUICK.map((tile) => (
                <PressScale key={tile.en} onPress={() => router.push((tile.route === '/ai-prompt' ? aiRoute : tile.route) as Href)} scaleTo={0.95} accessibilityRole="button" accessibilityLabel={t(tile.ta, tile.en)}>
                  <View style={[styles.quick, { width: tileW, backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                    <View style={[styles.quickIcon, { backgroundColor: theme.bgSubtle }]}>
                      <tile.icon size={21} color={theme.accentBlue} strokeWidth={1.9} />
                    </View>
                    <View style={{ alignItems: 'center', gap: 1, width: '100%' }}>
                      <Text style={[styles.quickLabel, { color: theme.textPrimary }]} numberOfLines={2}>
                        {t(tile.ta, tile.en)}
                      </Text>
                      <Text style={[styles.quickSub, { color: theme.textMuted }]} numberOfLines={2}>
                        {t(tile.subTa ?? '', tile.subEn ?? '')}
                      </Text>
                    </View>
                  </View>
                </PressScale>
            ))}
          </View>
        </View>

        {/* Recent charts */}
        <Reveal delay={420}>
          <View style={styles.sectionHead}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textMuted }]}>{t('சமீப ஜாதகங்கள்', 'Recent charts')}</Text>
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
  container: { paddingTop: 12, gap: 26 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  meAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  meInitial: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  greet: { fontSize: 12.5, fontWeight: '600' },
  name: { fontSize: 26, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  locChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 12, minHeight: 36, marginTop: 12, maxWidth: '100%' },
  locLine: { fontSize: 12.5, fontWeight: '600', flexShrink: 1 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  today: { borderRadius: 24, padding: 16, gap: 12, borderWidth: StyleSheet.hairlineWidth },
  todayHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  todayIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  todayIdentity: { flex: 1, minWidth: 0 },
  todayCap: { fontSize: 12, fontWeight: '800' },
  shareBtn: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  todayDate: { fontSize: 22, lineHeight: 29, fontWeight: '800' },
  todayTamil: { fontSize: 12, lineHeight: 17, fontWeight: '600' },
  todayFacts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  todayFact: { width: '50%', paddingRight: 8, gap: 2 },
  todayBadgeTxt: { fontSize: 12, fontWeight: '800' },
  nowPill: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, paddingVertical: 9, paddingHorizontal: 11 },
  nowDot: { width: 7, height: 7, borderRadius: 4 },
  nowTxt: { flex: 1, fontSize: 12, lineHeight: 17, fontWeight: '700' },
  todayKey: { fontSize: 11, fontWeight: '700' },
  todayVal: { fontSize: 13, lineHeight: 17, fontWeight: '800' },
  todayLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, minHeight: 44, marginVertical: -5 },
  resumeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 72, borderRadius: 19, borderWidth: 1 },
  resumeIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
  resumeText: { flex: 1, minWidth: 0, gap: 3 },
  resumeCaption: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  resumeName: { fontSize: 18, lineHeight: 23, fontWeight: '800' },
  matchLink: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  matchLabel: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '700' },
  quick: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, gap: 10 },
  quickIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '800', textAlign: 'center' },
  quickSub: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, lineHeight: 22, fontWeight: '800' },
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
