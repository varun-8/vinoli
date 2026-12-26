import AsyncStorage from '@react-native-async-storage/async-storage';
import { recentChart } from '../../src/services/recentChartNavigation';
import { addDaysStr } from '../../src/vedic/ephemeris';
import { PAGE_MAX_WIDTH, pageStyles } from '../../src/components/pageStyles';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  Search,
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
import { getBirthChartSigns } from '../../src/vedic/chart';
import { PressScale, Reveal, Skeleton } from '../../src/components/ui';
import { DailyShieldCard } from '../../src/components/DailyShieldCard';
import { SkyCardBackground, skyColors } from '../../src/components/jathagam/SkyCardBackground';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeTamilFestivals } from '../../src/vedic/dayDetails';
import { moonPhaseEmoji, VRATAM_EMOJI, VRATAM_META, VratamType } from '../../src/components/calendar/meta';
import { useToday } from '../../src/components/calendar/useToday';
import { useNowHours } from '../../src/components/almanac/useNowHours';
import { isAiEnabled, useAiConfig } from '../../src/services/aiConfig';
import { describeNow, nowStatus, toHours } from '../../src/vedic/nowStatus';
import { dayShareText } from '../../src/vedic/shareToday';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Tile {
  ta: string;
  en: string;
  icon: IconType;
  route: string;
  tone: TileKey;
  subTa: string;
  subEn: string;
}

const FEATURED: Tile[] = [
  { ta: 'ஜாதகம்', en: 'Jathagam', subTa: 'கட்டம், தசை, பலம்', subEn: 'Chart, dasha, strengths', icon: Sparkles, route: '/jathagam-detail', tone: 'blue' },
  { ta: 'பொருத்தம்', en: 'Porutham', subTa: 'திருமணப் பொருத்தம்', subEn: 'Marriage matching', icon: HeartHandshake, route: '/(tabs)/porutham', tone: 'pink' },
];

const QUICK: Tile[] = [
  { ta: 'நாட்காட்டி', en: 'Calendar', icon: CalendarDays, route: '/(tabs)/calendar', tone: 'orange', subTa: 'தமிழ் நாட்கள்', subEn: 'Tamil days' },
  { ta: 'முகூர்த்தம்', en: 'Muhurtham', icon: CalendarCheck, route: '/muhurtham', tone: 'purple', subTa: 'நல்ல நேரம்', subEn: 'Auspicious' },
  { ta: 'பலகை', en: 'Chart board', icon: Compass, route: '/canvas', tone: 'sky', subTa: 'வரைபலகை', subEn: 'Chart board' },
  { ta: 'குறிப்புகள்', en: 'Notes', icon: NotebookText, route: '/notes', tone: 'red', subTa: 'தசை குறிப்பு', subEn: 'Dasha notes' },
  { ta: 'திசைகாட்டி', en: 'Compass', icon: Navigation, route: '/compass', tone: 'violet', subTa: 'திசை · வாஸ்து', subEn: 'Direction · Vastu' },
  // Opens the in-app AI astrologer when a key is set, otherwise the copy-prompt builder (see the route override below).
  { ta: 'AI ஜோதிடர்', en: 'AI reading', icon: WandSparkles, route: '/ai-prompt', tone: 'cyan', subTa: 'கேள்வி கேளுங்கள்', subEn: 'Ask your chart' },
];

export default function HomeScreen() {
  const { lang, theme, t, location, openLocationPicker, activeInput, savedProfiles, lastOpenedChartId, selectProfile, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [hiddenTools, setHiddenTools] = useState<string[]>([]);
  const [toolDraft, setToolDraft] = useState<string[] | null>(null);
  const [toolsReady, setToolsReady] = useState(false);
  const [savingTools, setSavingTools] = useState(false);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem('vinnoli_home_hidden_tools').then(value => {
      if (!active || !value) return;
      const stored: unknown = JSON.parse(value);
      if (Array.isArray(stored)) setHiddenTools(QUICK.filter(tile => stored.includes(tile.route)).map(tile => tile.route));
    }).catch(() => {}).finally(() => {
      if (active) setToolsReady(true);
    });
    return () => { active = false; };
  }, []);
  async function saveTools() {
    if (!toolDraft || savingTools) return;
    setSavingTools(true);
    try {
      await AsyncStorage.setItem('vinnoli_home_hidden_tools', JSON.stringify(toolDraft));
      setHiddenTools(toolDraft);
      setToolDraft(null);
    } catch {
      Alert.alert(t('கருவிகளைச் சேமிக்க முடியவில்லை', 'Could not save dashboard tools'));
    } finally {
      setSavingTools(false);
    }
  }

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
      ? `${VRATAM_EMOJI[today.x.vratamType as VratamType]} ${lang === 'ta' ? VRATAM_META[today.x.vratamType as VratamType].nameTa : VRATAM_META[today.x.vratamType as VratamType].nameEn}`
      : today.festival
        ? `🪔 ${lang === 'ta' ? today.festival.ta : today.festival.en}`
        : ''
    : '';

  const { config: aiConfig } = useAiConfig();
  const aiRoute = isAiEnabled(aiConfig) ? '/ai-chat' : '/ai-prompt';
  const nowH = useNowHours(location.timezone);
  const sky = today && (nowH < toHours(today.p.sunrise) || nowH >= toHours(today.p.sunset)) ? 'Mo' : 'Su';
  const nowSt = today ? nowStatus(today.p, nowH, today.prev) : null;
  const now = nowSt ? describeNow(nowSt, lang) : null;
  const nowTone = nowSt?.tone ?? 'neutral';
  const greeting = nowH < 12
    ? t('காலை வணக்கம்', 'Good morning')
    : nowH < 17 ? t('மதிய வணக்கம்', 'Good afternoon') : t('மாலை வணக்கம்', 'Good evening');

  // Moon / Lagna for the recent charts (computed once per list)
  // Computed after the first paint so Home appears instantly; skeleton cards fill the gap.
  const [recent, setRecent] = useState<{ p: SavedProfile; moon: Record<'ta' | 'en', string>; lagna: Record<'ta' | 'en', string> }[] | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      setRecent(
        (lastOpened ? [lastOpened, ...savedProfiles.filter(p => p.id !== lastOpened.id)] : savedProfiles).slice(0, 6).map((p) => {
          try {
            const c = getBirthChartSigns({ ...p, ayanamsa });
            return { p, moon: c.moonSign, lagna: c.ascendant };
          } catch {
            return { p, moon: { ta: '—', en: '—' }, lagna: { ta: '—', en: '—' } };
          }
        })
      );
    }, 60);
    return () => clearTimeout(handle);
  }, [savedProfiles, lastOpened, ayanamsa]);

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
              <Text style={[styles.greet, { color: theme.textMuted }]}>{greeting}</Text>
              <Text accessibilityRole="header" style={[styles.name, { color: theme.textPrimary }]} numberOfLines={2}>
                {activeInput.name.split(' ')[0]}
              </Text>
            </View>
            <PressScale onPress={() => router.push('/search' as Href)} accessibilityRole="button"
              accessibilityLabel={t('தேடல்', 'Search')} style={[styles.circleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <Search size={19} color={theme.textPrimary} />
            </PressScale>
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
              <LinearGradient colors={skyColors(sky)} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.today}>
                {sky === 'Mo' ? (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <Image accessible={false} source={require('../../assets/images/temple-night.webp')} style={StyleSheet.absoluteFill} />
                    <LinearGradient colors={['#070B20', '#070B2030']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                  </View>
                ) : <SkyCardBackground planet={sky} />}
                <View style={styles.todayHead}>
                  <Pressable onPress={() => router.navigate('/(tabs)/panchangam' as Href)}
                    accessibilityRole="button" accessibilityLabel={t('இன்றைய பஞ்சாங்கம்', "Today's almanac")}
                    style={styles.todayAction}>
                    <Text style={styles.todayCap} numberOfLines={2}>
                      {t('இன்று', 'TODAY')} · {lang === 'ta' ? today.p.vara.ta : today.p.vara.en}
                    </Text>
                    <ChevronRight size={16} color="#FFF" />
                  </Pressable>
                  <View style={{ flex: 1 }} />
                  <Pressable
                    onPress={() => Share.share({ message: dayShareText(today.p, today.x, { lang, place: location.label, special: special || undefined }) }).catch(() => {})}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('இன்றைய பஞ்சாங்கத்தைப் பகிர்', "Share today's panchangam")}
                    style={styles.shareBtn}
                  >
                    <Share2 size={15} color="#FFF" strokeWidth={2.2} />
                  </Pressable>
                </View>
                <View style={styles.todayDateRow}>
                  <Text style={styles.todayDay}>{Number(todayStr.slice(8))}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.todayMonth} numberOfLines={1}>
                      {new Date(todayStr + 'T12:00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { month: 'long', year: 'numeric' })}
                    </Text>
                    <Text style={styles.todayTamil} numberOfLines={1}>
                      {lang === 'ta' ? today.x.tamilMonthTa : today.x.tamilMonthEn} {today.x.tamilDay}
                    </Text>
                  </View>
                  <Text style={styles.todayMoon}>{moonPhaseEmoji(today.p.tithi.index, today.p.tithi.pakshaEn.startsWith('Shukla'))}</Text>
                </View>
                <Text style={styles.todayLine} numberOfLines={2}>
                  {panchang.map(([, v]) => v).join('  ·  ')}
                </Text>
                {special ? (
                  <View style={styles.todayBadge}>
                    <Text style={styles.todayBadgeTxt} numberOfLines={1}>
                      {special}
                    </Text>
                  </View>
                ) : null}
                {now ? (
                  <View style={styles.nowPill}>
                    <View style={[styles.nowDot, { backgroundColor: nowTone === 'good' ? '#4ADE80' : nowTone === 'avoid' ? '#FB7185' : 'rgba(255,255,255,0.65)' }]} />
                    <Text style={styles.nowTxt} numberOfLines={1}>
                      {now.main}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.todayRow}>
                  <View style={styles.todayPill}>
                    <Text style={styles.todayKey}>{t('ராகு காலம்', 'Rahu Kalam')}</Text>
                    <Text style={styles.todayVal} numberOfLines={1}>{today.p.rahuKalam.start} – {today.p.rahuKalam.end}</Text>
                  </View>
                  <View style={styles.todayPill}>
                    <Text style={styles.todayKey}>{t('எமகண்டம்', 'Yamagandam')}</Text>
                    <Text style={styles.todayVal} numberOfLines={1}>{today.p.yamagandam.start} – {today.p.yamagandam.end}</Text>
                  </View>
                </View>
              </LinearGradient>
          </Reveal>
        ) : null}

        <DailyShieldCard />

        {/* Your chart */}
        <View style={{ gap: 12 }}>
          <Reveal delay={60}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textMuted }]}>{t('உங்கள் ஜாதகம்', 'Your chart')}</Text>
          </Reveal>
          <View style={styles.featRow}>
            {FEATURED.map((f, i) => (
              <Reveal key={f.en} delay={80 + i * 50} distance={12} duration={320} style={{ flex: 1 }}>
                <PressScale onPress={f.en === 'Jathagam' ? resumeChart : () => router.push(f.route as Href)} scaleTo={0.97}
                  accessibilityRole="button" accessibilityLabel={t(f.ta, f.en)}
                  accessibilityHint={f.en === 'Jathagam' && lastOpened ? resumeProfile.name : undefined}>
                  <View style={[styles.feat, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                    <LinearGradient colors={theme.tiles[f.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.featIcon}>
                      <f.icon size={21} color="#FFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <View style={{ gap: 2 }}>
                      <Text style={[styles.featTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                        {t(f.ta, f.en)}
                      </Text>
                      <Text style={[styles.featSub, { color: theme.textMuted }]} numberOfLines={2}>
                        {f.en === 'Jathagam' && lastOpened ? resumeProfile.name : t(f.subTa, f.subEn)}
                      </Text>
                    </View>
                  </View>
                </PressScale>
              </Reveal>
            ))}
          </View>
        </View>

        {/* Tools */}
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textMuted, flex: 1 }]}>{t('கருவிகள்', 'Explore')}</Text>
            <Pressable accessibilityRole="button" disabled={!toolsReady || savingTools} onPress={() => toolDraft ? void saveTools() : setToolDraft(hiddenTools)}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
              <Text style={{ color: theme.accentBlue, fontWeight: '700' }}>{toolDraft ? t('சேமி', 'Save') : t('மாற்று', 'Customize')}</Text>
            </Pressable>
          </View>
          {toolDraft && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {QUICK.map(tile => {
                const shown = !toolDraft.includes(tile.route);
                return <Pressable key={tile.route} accessibilityRole="checkbox" accessibilityState={{ checked: shown }} disabled={savingTools}
                  onPress={() => setToolDraft(previous => previous && (shown ? [...previous, tile.route] : previous.filter(route => route !== tile.route)))}
                  style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 14, backgroundColor: shown ? theme.accentBlueSoft : theme.bgSubtle }}>
                  <Text style={{ color: shown ? theme.accentBlue : theme.textMuted, fontWeight: '700' }}>
                    {shown ? '✓ ' : ''}{t(tile.ta, tile.en)}
                  </Text>
                </Pressable>;
              })}
            </View>
          )}
          <View style={[styles.grid, { columnGap: gap, rowGap: gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
            {QUICK.filter(tile => !(toolDraft ?? hiddenTools).includes(tile.route)).map((tile, i) => (
              <Reveal key={tile.en} delay={170 + i * 35} distance={10} duration={300}>
                <PressScale onPress={() => router.push((tile.route === '/ai-prompt' ? aiRoute : tile.route) as Href)} scaleTo={0.95} accessibilityRole="button" accessibilityLabel={t(tile.ta, tile.en)}>
                  <View style={[styles.quick, { width: tileW, backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                    <LinearGradient colors={theme.tiles[tile.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quickIcon}>
                      <tile.icon size={21} color="#FFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <View style={styles.quickCopy}>
                      <Text style={[styles.quickLabel, { color: theme.textPrimary }]} numberOfLines={2}>
                        {t(tile.ta, tile.en)}
                      </Text>
                      <Text style={[styles.quickSub, { color: theme.textMuted }]} numberOfLines={2}>
                        {t(tile.subTa, tile.subEn)}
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
                moon={moon[lang]}
                lagna={lagna[lang]}
                active={active}
                relLabel={lang === 'ta' ? rel.ta.split(' ')[0] : rel.en}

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

const ProfileCard = React.memo(function ProfileCard({
  p,
  moon,
  lagna,
  active,
  relLabel,
}: {
  p: SavedProfile;
  moon: string;
  lagna: string;
  active: boolean;
  relLabel: string;
}) {
  const { theme, t, selectProfile } = useVinnoli();
  const router = useRouter();
  const onPress = () => { selectProfile(p); router.push('/jathagam-detail' as Href); };
  return (
    <PressScale onPress={onPress} scaleTo={0.97} accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${relLabel}`} accessibilityState={{ selected: active }}>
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
                {relLabel}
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
});

const styles = StyleSheet.create({
  todayAction: { minHeight: 44, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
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
  today: { borderRadius: 28, padding: 18, gap: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,211,110,0.28)' },
  todayHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayCap: { color: 'rgba(255,255,255,0.88)', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.9 },
  shareBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  todayDateRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  todayDay: { color: '#FFF', fontSize: 56, fontWeight: '800', letterSpacing: -2, lineHeight: 60 },
  todayMonth: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  todayTamil: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '600' },
  todayMoon: { fontSize: 38 },
  todayLine: { color: '#FFF', fontSize: 14.5, fontWeight: '700', lineHeight: 21 },
  todayBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  todayBadgeTxt: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  nowPill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(0,0,0,0.24)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  nowDot: { width: 9, height: 9, borderRadius: 5 },
  nowTxt: { flex: 1, color: '#FFF', fontSize: 13, fontWeight: '700' },
  todayRow: { flexDirection: 'row', gap: 8 },
  todayPill: { flex: 1, backgroundColor: 'rgba(0,0,0,0.24)', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12, gap: 2 },
  todayKey: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '700' },
  todayVal: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  featRow: { flexDirection: 'row', gap: 12 },
  feat: { borderRadius: 24, padding: 16, minHeight: 124, gap: 10, justifyContent: 'space-between', borderWidth: StyleSheet.hairlineWidth },
  featIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  featTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  featSub: { fontSize: 12, fontWeight: '600' },
  quick: { minHeight: 130, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, gap: 10 },
  quickIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  quickCopy: { alignSelf: 'stretch', alignItems: 'center', gap: 1 },
  quickSub: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  quickLabel: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  pNew: { width: 132, minHeight: 148, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 10 },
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
