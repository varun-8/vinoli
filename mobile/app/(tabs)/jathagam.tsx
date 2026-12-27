import { chartProfileRoster } from '../../src/services/profileRoster';
import { pageStyles } from '../../src/components/pageStyles';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  Check,
  Clock,
  Compass,
  Grid,
  GitCompareArrows,
  Hourglass,
  NotebookText,
  Moon,
  Sparkles,
  Star,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, useVinnoli } from '../../src/context/AppContext';
import { Card, PressScale, Reveal, ScreenTitle } from '../../src/components/ui';
import { AiExportCard } from '../../src/components/AiExportCard';
import { ConfirmSheet } from '../../src/components/ConfirmSheet';
import { ActionSheet } from '../../src/components/ActionSheet';
import { castBirthChart } from '../../src/vedic/chart';
import { ChartOverview } from '../../src/components/jathagam/ChartOverview';
import { SkyCardBackground } from '../../src/components/jathagam/SkyCardBackground';
import { fmtDate } from '../../src/components/chart/parts';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export default function JathagamScreen() {
  const { theme, t, lang, activeInput, chart, savedProfiles, selectProfile, deleteProfile, addFamilyProfile, setChartFavourite, ayanamsa } = useVinnoli();
  const roster = useMemo(() => chartProfileRoster([...savedProfiles].sort((a, b) => Number(!!b.favourite) - Number(!!a.favourite))), [savedProfiles]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 370;
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const [nowMs] = useState(() => Date.now());

  // ---- delete workflow: confirm sheet -> delete -> undo toast ----
  const [search, setSearch] = useState('');
  const query = savedProfiles.length > 3 ? search.trim().toLowerCase() : '';
  const filtered = query ? roster.profiles.filter(p => [p.name, p.place].some(value => value?.toLowerCase().includes(query))) : roster.profiles;
  const [menuFor, setMenuFor] = useState<SavedProfile | null>(null);
  const [pending, setPending] = useState<SavedProfile | null>(null);
  const [removed, setRemoved] = useState<SavedProfile | null>(null);
  const toast = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const summary = (p: SavedProfile | null) => {
    if (!p) return [];
    const c = p.id === activeInput.id ? chart : castBirthChart({ ...p, ayanamsa });
    return [
      `${t('ராசி', 'Rasi')}: ${L(c.moonSign.ta, c.moonSign.en)}`,
      `${t('லக்னம்', 'Lagna')}: ${L(c.ascendant.ta, c.ascendant.en)}`,
      L(c.nakshatra.ta, c.nakshatra.en),
    ];
  };
  const menuChips = useMemo(() => summary(menuFor), [menuFor, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const pendingChips = useMemo(() => summary(pending), [pending, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const askDelete = (target: SavedProfile) => {
    if (savedProfiles.length <= 1) {
      Alert.alert(t('நீக்க முடியாது', 'Cannot delete'), t('குறைந்தது ஒரு ஜாதகம் தேவை', 'At least one chart is required'));
      return;
    }
    setPending(target);
  };
  const hideToast = () => {
    Animated.timing(toast, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setRemoved(null));
  };
  const doDelete = () => {
    if (!pending) return;
    const gone = pending;
    setPending(null);
    deleteProfile(gone.id);
    setRemoved(gone);
    toast.setValue(0);
    Animated.spring(toast, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(hideToast, 6000);
  };
  const undoDelete = () => {
    if (!removed) return;
    addFamilyProfile(removed, removed.relation);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    hideToast();
  };
  const editChart = (id: string) => router.push({ pathname: '/newchart', params: { id } } as Href);

  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const facts: { icon: typeof Moon; label: string; value: string; sub: string }[] = [
    { icon: Moon, label: t('ராசி', 'Rasi'), value: L(chart.moonSign.ta, chart.moonSign.en), sub: chart.placements.find((p) => p.id === 'Mo')?.degFormatted ?? t('சந்திரன்', 'Moon') },
    { icon: Sparkles, label: t('லக்னம்', 'Lagna'), value: L(chart.ascendant.ta, chart.ascendant.en), sub: chart.lagna.degFormatted },
    { icon: Star, label: t('நட்சத்திரம்', 'Star'), value: L(chart.nakshatra.ta, chart.nakshatra.en), sub: t(`பாதம் ${chart.nakshatra.pada}`, `Pada ${chart.nakshatra.pada}`) },
  ];
  const actions: { icon: IconType; ta: string; en: string; subTa: string; subEn: string; route: string; tone: 'blue' | 'orange' | 'red' }[] = [
    { icon: Grid, ta: 'கட்டம்', en: 'Kattam', subTa: 'ராசி & நவாம்சம்', subEn: 'Rasi & Navamsa', route: '/charts', tone: 'blue' },
    { icon: Compass, ta: 'பலகை', en: 'Palagai', subTa: 'கிரகங்களைத் தொடு', subEn: 'Tap planets', route: '/canvas', tone: 'orange' },
    { icon: NotebookText, ta: 'குறிப்புகள்', en: 'Notes', subTa: 'தசை ஆலோசனை', subEn: 'Dasha advice', route: '/notes', tone: 'red' },
  ];

  const dm = chart.dasha.currentMahadasha;
  const dashaProgress = Math.min(1, Math.max(0, (nowMs - Date.parse(dm.startIso)) / (Date.parse(dm.endIso) - Date.parse(dm.startIso))));
  const yearsLeft = Math.max(0, (Date.parse(dm.endIso) - nowMs) / (365.25 * 864e5)).toFixed(1);
  const placeShort = activeInput.place.split(',')[0];
  const until = (iso: string) => new Date(iso).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-GB', { month: 'short', year: 'numeric' });
  const nextDasha = chart.dasha.mahadashas.find((m) => Date.parse(m.startIso) >= Date.parse(dm.endIso) - 864e5);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: 64 + Math.max(insets.bottom, 12) + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenTitle
          title={t('என் ஜாதகம்', 'My Jathagam')}
          subtitle={t(`${savedProfiles.length} சேமித்த ஜாதகங்கள்`, `${savedProfiles.length} saved charts`)}
          right={
            <PressScale onPress={() => router.push('/newchart' as Href)} scaleTo={0.92} accessibilityRole="button" accessibilityLabel={t('புதிய ஜாதகம் சேர்', 'Add new chart')}>
              <LinearGradient colors={theme.gradientPrimary} style={styles.addFab}>
                <Plus size={20} color="#FFF" strokeWidth={2.8} />
              </LinearGradient>
            </PressScale>
          }
        />

        {/* Profile switcher */}
        <Reveal delay={40}>
          <View style={[styles.roster, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <View style={styles.rosterHeader}>
              <View style={[styles.rosterBadge, { backgroundColor: theme.accentBlueSoft }]}><Sparkles size={14} color={theme.accentBlue} /></View>
              <Text accessibilityRole="header" style={[styles.rosterTitle, { color: theme.textPrimary, flex: 1 }]}>{t('சேமித்த ஜாதகங்கள்', 'Saved charts')}</Text>
              {activeInput.id !== 'sample-aditya' && (
                <Pressable accessibilityRole="button" accessibilityState={{ selected: !!activeInput.favourite }}
                  accessibilityLabel={activeInput.favourite ? t('விருப்பத்திலிருந்து நீக்கு', 'Remove favourite') : t('விருப்பத்தில் சேர்', 'Favourite selected chart')}
                  onPress={() => setChartFavourite(activeInput.id, !activeInput.favourite)}
                  style={{ minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
                  <Star size={21} color={activeInput.favourite ? theme.gold : theme.textMuted} fill={activeInput.favourite ? theme.gold : 'none'} />
                </Pressable>
              )}
            </View>
          {savedProfiles.length > 3 && (
            <TextInput value={search} onChangeText={setSearch} autoCorrect={false}
              placeholder={t('பெயர் அல்லது பிறந்த இடம்', 'Search by name or birthplace')}
              accessibilityLabel={t('ஜாதகங்களைத் தேடு', 'Search charts')}
              clearButtonMode="while-editing" placeholderTextColor={theme.textMuted}
              style={{ backgroundColor: theme.bgSubtle, color: theme.textPrimary, borderRadius: 14, paddingHorizontal: 14, marginHorizontal: 12, marginBottom: 12, minHeight: 46, fontSize: 15 }} />
          )}
          {!filtered.length && <Text style={{ color: theme.textMuted, paddingHorizontal: 16 }}>{t('ஜாதகம் கிடைக்கவில்லை', 'No matching charts')}</Text>}
          <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.switcher}>
            {filtered.map((p) => {
              const active = p.id === activeInput.id;
              const owner = p.id === roster.owner?.id;
              const role = RELATION_LABELS[p.relation] || RELATION_LABELS.other;
              const relation = owner ? t('என் ஜாதகம்', 'My chart')
                : p.id === 'sample-aditya' ? t('மாதிரி', 'Sample')
                : L(role.ta, role.en);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => selectProfile(p)}
                  onLongPress={() => setMenuFor(p)}
                  delayLongPress={450}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${p.name}, ${relation}`}
                  accessibilityHint={t('திருத்த அல்லது நீக்க நீண்ட நேரம் அழுத்தவும்', 'Hold for edit and delete')}
                  style={styles.switchItem}
                >
                  <LinearGradient colors={owner ? [theme.gold, ...theme.gradientPrimary] : active ? theme.gradientPrimary : [theme.border, theme.border]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ring}>
                    <View style={[styles.ringGap, { backgroundColor: theme.bgSurface }]}>
                      <LinearGradient colors={owner || active ? theme.gradientPrimary : [theme.bgSubtle, theme.bgSubtle]}
                        style={styles.switchAvatar}>
                        <Text style={[styles.switchInitial, { color: owner || active ? '#FFF' : theme.textPrimary }]}>{p.name.trim().charAt(0).toUpperCase() || '?'}</Text>
                      </LinearGradient>
                    </View>
                  </LinearGradient>
                  {owner || p.favourite ? <View pointerEvents="none" style={[styles.ownerStar, { backgroundColor: theme.goldSoft }]}><Star size={10} color={theme.gold} fill={theme.gold} /></View> : null}
                  {active ? <View pointerEvents="none" style={[styles.activeCheck, { backgroundColor: theme.accentBlue, borderColor: theme.bgSurface }]}><Check size={10} color="#FFF" strokeWidth={3} /></View> : null}
                  <Text
                    style={[styles.switchName, { color: active ? theme.textPrimary : theme.textMuted, fontWeight: active ? '800' : '600' }]}
                    numberOfLines={1}
                  >
                    {p.name.split(' ')[0]}
                  </Text>
                  <Text style={[styles.switchRel, { color: owner ? theme.accentBlue : theme.textMuted }]} numberOfLines={2}>
                    {relation}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/newchart' as Href)} accessibilityRole="button" accessibilityLabel={t('புதிய ஜாதகம் சேர்', 'Add new chart')} style={styles.switchItem}>
              <View style={[styles.ring, { borderColor: 'transparent' }]}>
                <View style={[styles.switchAvatar, { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.textMuted }]}>
                  <Plus size={20} color={theme.textMuted} />
                </View>
              </View>
              <Text style={[styles.switchName, { color: theme.textMuted }]}>{t('புதிது', 'Add')}</Text>
            </Pressable>
          </ScrollView>
          {savedProfiles.length > 1 && <Pressable accessibilityRole="button" onPress={() => router.push('/jathagam-compare')}
            style={[styles.compare, { backgroundColor: theme.accentBlueSoft }]}>
            <GitCompareArrows size={18} color={theme.accentBlue} />
            <Text style={{ flex: 1, color: theme.accentBlue, fontWeight: '800' }}>{t('ஜாதகங்களை ஒப்பிடு', 'Compare Jathagams')}</Text>
            <ChevronRight size={17} color={theme.accentBlue} />
          </Pressable>}
          </View>
        </Reveal>

        <Text style={[styles.switchHint, { color: theme.textMuted }]}>{t('விருப்பங்களுக்கு ஜாதகத்தை அழுத்திப் பிடிக்கவும்', 'Hold a chart for options')}</Text>

        {/* Active chart hero */}
        <Reveal key={activeInput.id} delay={60} distance={14}>
          <PressScale onPress={() => router.push('/jathagam-detail' as Href)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={t('முழு விவரங்கள்', 'Full details')}>
            <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <SkyCardBackground />
              <View style={styles.topRow}>
                <View style={styles.heroTag}>
                  <Text style={styles.heroTagText}>{L(rel.ta, rel.en)}</Text>
                </View>
                <View style={styles.heroRight}>
                  <View style={styles.ayanamsaPill}>
                    <Text style={styles.ayanamsaTxt}>{ayanamsa.toUpperCase()}</Text>
                  </View>
                  <ChevronRight size={18} color="rgba(255,255,255,0.85)" />
                </View>
              </View>

              <View>
                <Text style={[styles.heroName, isCompact && { fontSize: 24 }]} numberOfLines={2}>
                  {activeInput.name}
                </Text>
                <View style={styles.metaRow}>
                  {[
                    { Icon: CalendarDays, text: fmtDate(activeInput.date, lang === 'ta') },
                    { Icon: Clock, text: activeInput.unknownTime ? t('நேரம் தெரியவில்லை', 'Time unknown') : activeInput.time },
                    { Icon: MapPin, text: placeShort },
                  ].map(({ Icon, text }) => (
                    <View key={text} style={styles.metaChip}>
                      <Icon size={12} color="rgba(255,255,255,0.9)" />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {text}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.factRow}>
                {facts.map((f, i) => (
                  <React.Fragment key={f.label}>
                    {i > 0 ? <View style={styles.factSep} /> : null}
                    <View style={styles.fact}>
                      <f.icon size={18} color="#FFE9A8" strokeWidth={1.8} />
                      <Text style={styles.factLabel}>{f.label}</Text>
                      <Text style={styles.factValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                        {f.value}
                      </Text>
                      <Text style={styles.factSub} numberOfLines={1}>
                        {f.sub}
                      </Text>
                    </View>
                  </React.Fragment>
                ))}
              </View>
              {activeInput.unknownTime && <Text style={styles.factSub}>{t(
                'பிறந்த நேரம் இல்லாததால் இவை மதிப்பீடுகள்.', 'Chart placements are estimates without a birth time.',
              )}</Text>}

              <View style={styles.openRow}>
                <Text style={styles.openTxt}>{t('முழு ஜாதகம் காண', 'Open full Jathagam')}</Text>
                <ChevronRight size={14} color="#FFE9A8" />
              </View>
            </LinearGradient>
          </PressScale>
        </Reveal>

        {/* Running dasha, on its own */}
        {!activeInput.unknownTime && <Reveal key={`d-${activeInput.id}`} delay={90} distance={12}>
          <Card style={[styles.dashaCard, { borderLeftWidth: 4, borderLeftColor: theme.accentBlue }]}>
            <View style={styles.dashaHead}>
              <View style={[styles.dashaIcon, { backgroundColor: theme.accentBlueSoft }]}>
                <Hourglass size={16} color={theme.accentBlue} />
              </View>
              <Text style={[styles.dashaCap, { color: theme.textMuted }]}>{t('நடப்பு தசை', 'RUNNING DASHA')}</Text>
              <View style={{ flex: 1 }} />
              <View style={[styles.leftPill, { backgroundColor: theme.accentBlueSoft }]}>
                <Text style={[styles.leftText, { color: theme.accentBlue }]}>{t(`${yearsLeft} ஆண்டு மீதம்`, `${yearsLeft} yrs left`)}</Text>
              </View>
            </View>
            <View style={styles.dashaLevels}>
              {[
                { cap: t('மகா தசை', 'MAHA'), val: L(dm.lordTa, dm.lordEn), until: until(dm.endIso), active: true },
                { cap: t('புக்தி', 'BHUKTI'), val: L(chart.dasha.currentBhukti.lordTa, chart.dasha.currentBhukti.lordEn), until: until(chart.dasha.currentBhukti.endIso), active: false },
                { cap: t('அந்தரம்', 'ANTARAM'), val: L(chart.dasha.currentAntaram.lordTa, chart.dasha.currentAntaram.lordEn), until: until(chart.dasha.currentAntaram.endIso), active: false },
              ].map((lv) => (
                <View key={lv.cap} style={[styles.dashaLevelBox, { backgroundColor: lv.active ? theme.accentBlueSoft : theme.bgSubtle }]}>
                  <Text style={[styles.dashaLevelCap, { color: lv.active ? theme.accentBlue : theme.textMuted }]}>{lv.cap}</Text>
                  <Text style={[styles.dashaLevelVal, { color: theme.textPrimary }]} numberOfLines={1}>
                    {lv.val}
                  </Text>
                  <Text style={[styles.dashaLevelUntil, { color: theme.textMuted }]}>
                    {t('வரை', 'until')} {lv.until}
                  </Text>
                </View>
              ))}
            </View>
            <View style={[styles.dashaTrack, { backgroundColor: theme.bgSubtle }]}>
              <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.dashaFill, { width: `${Math.round(dashaProgress * 100)}%` }]} />
            </View>
            <View style={styles.yearsRow}>
              <Text style={[styles.yearTxt, { color: theme.textMuted }]}>{new Date(dm.startIso).getFullYear()}</Text>
              <Text style={[styles.yearPct, { color: theme.textPrimary }]}>{Math.round(dashaProgress * 100)}%</Text>
              <Text style={[styles.yearTxt, { color: theme.textMuted }]}>{new Date(dm.endIso).getFullYear()}</Text>
            </View>
            {nextDasha ? (
              <View style={[styles.nextRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.nextTxt, { color: theme.textMuted }]}>
                  ⏭️ {t('அடுத்த தசை', 'Next dasha')}: <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{L(nextDasha.lordTa, nextDasha.lordEn)}</Text>
                </Text>
                <Text style={[styles.nextTxt, { color: theme.textMuted }]}>{new Date(nextDasha.startIso).getFullYear()}</Text>
              </View>
            ) : null}
          </Card>
        </Reveal>}

        {/* Quick tools */}
        <Reveal key={`a-${activeInput.id}`} delay={130} distance={12} style={{ gap: 10 }}>
          <Text style={[styles.sectionCap, { color: theme.textMuted }]}>{t('கருவிகள்', 'TOOLS')}</Text>
          <View style={styles.toolRow}>
            {actions.map((a) => (
              <View key={a.route} style={styles.toolCell}>
                <PressScale onPress={() => router.push(a.route as Href)} scaleTo={0.95}>
                  <Card style={styles.tool}>
                    <LinearGradient colors={theme.tiles[a.tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.toolIcon}>
                      <a.icon size={22} color="#FFF" strokeWidth={2.2} />
                    </LinearGradient>
                    <Text style={[styles.toolTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                      {L(a.ta, a.en)}
                    </Text>
                    <Text style={[styles.toolSub, { color: theme.textMuted }]} numberOfLines={2}>
                      {L(a.subTa, a.subEn)}
                    </Text>
                  </Card>
                </PressScale>
              </View>
            ))}
          </View>
        </Reveal>

        {/* Overview + 3D strength map */}
        {!activeInput.unknownTime && <Reveal key={`ov-${activeInput.id}`} delay={170} distance={12}>
          <ChartOverview />
        </Reveal>}

        {/* AI prompt */}
        <Reveal key={`ai-${activeInput.id}`} delay={210} distance={12} style={{ gap: 10 }}>
          <Text style={[styles.sectionCap, { color: theme.textMuted }]}>{t('AI உதவி', 'ASK AI')}</Text>
          <AiExportCard />
        </Reveal>

      </ScrollView>

      <ActionSheet
        visible={menuFor !== null}
        initial={menuFor?.name.trim().charAt(0).toUpperCase() ?? ''}
        title={menuFor?.name ?? ''}
        subtitle={menuFor ? `${menuFor.date} · ${menuFor.time} · ${menuFor.place.split(',')[0]}` : undefined}
        chips={menuChips}
        cancelLabel={t('மூடு', 'Close')}
        onClose={() => setMenuFor(null)}
        actions={[
          {
            key: 'edit',
            icon: Pencil,
            label: t('திருத்து', 'Edit details'),
            desc: t('பெயர், பாலினம், பிறந்த விவரங்கள்', 'Name, gender and birth details'),
            onPress: () => menuFor && editChart(menuFor.id),
          },
          {
            key: 'delete',
            icon: Trash2,
            tone: 'danger',
            label: t('நீக்கு', 'Delete chart'),
            desc: t('இந்தச் சாதனத்திலிருந்து நீக்கு', 'Remove it from this device'),
            onPress: () => menuFor && askDelete(menuFor),
          },
        ]}
      />

      {/* Delete confirmation */}
      <ConfirmSheet
        visible={pending !== null}
        tone="danger"
        icon={Trash2}
        title={t('இந்த ஜாதகத்தை நீக்கவா?', 'Delete this chart?')}
        message={t('சேமித்த விவரங்கள் இந்தச் சாதனத்திலிருந்து நீக்கப்படும்.', 'Its saved details will be removed from this device.')}
        subject={
          pending
            ? {
                initial: pending.name.trim().charAt(0).toUpperCase(),
                line1: pending.name,
                line2: `${pending.date} · ${pending.time} · ${pending.place.split(',')[0]}`,
                chips: pendingChips,
              }
            : undefined
        }
        notes={[
          t('நீக்கிய பின் 6 விநாடிகள் "செயல்தவிர்" செய்யலாம்.', 'You can undo for 6 seconds after deleting.'),
          ...(pending?.id === activeInput.id ? [t('மற்றொரு ஜாதகம் செயலில் வரும்.', 'Another chart will become active.')] : []),
        ]}
        confirmLabel={t('நீக்கு', 'Delete')}
        cancelLabel={t('வேண்டாம்', 'Keep it')}
        onConfirm={doDelete}
        onCancel={() => setPending(null)}
      />

      {/* Undo toast */}
      {removed ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.toastWrap,
            {
              bottom: 64 + Math.max(insets.bottom, 12) + 16,
              opacity: toast,
              transform: [{ translateY: toast.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
            },
          ]}
        >
          <View style={[styles.toast, { backgroundColor: theme.textPrimary }]}>
            <Trash2 size={16} color={theme.bgSurface} />
            <Text style={[styles.toastText, { color: theme.bgSurface }]} numberOfLines={1}>
              {t(`"${removed.name}" நீக்கப்பட்டது`, `"${removed.name}" deleted`)}
            </Text>
            <Pressable onPress={undoDelete} style={styles.undoBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('செயல்தவிர்', 'Undo')}>
              <Undo2 size={14} color={theme.accentBlue} />
              <Text style={{ color: theme.accentBlue, fontSize: 13, fontWeight: '800' }}>{t('செயல்தவிர்', 'Undo')}</Text>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 20, gap: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,233,168,0.22)' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ayanamsaPill: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  ayanamsaTxt: { color: '#FDE68A', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroName: { color: '#FFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  factRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderRadius: 20, paddingVertical: 14 },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 },
  factSep: { width: StyleSheet.hairlineWidth, height: 38, backgroundColor: 'rgba(255,255,255,0.3)' },
  openRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, alignSelf: 'center', backgroundColor: 'rgba(255,233,168,0.14)', borderWidth: 1, borderColor: 'rgba(255,233,168,0.28)', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6 },
  openTxt: { color: '#FFE9A8', fontSize: 12, fontWeight: '800' },
  nextRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  nextTxt: { fontSize: 12.5, fontWeight: '600' },
  factLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  factValue: { color: '#FFF', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  factSub: { color: 'rgba(255,255,255,0.72)', fontSize: 10.5, fontWeight: '600' },
  dashaCard: { padding: 18, gap: 14 },
  dashaHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dashaIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dashaCap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  leftPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
  leftText: { fontSize: 11.5, fontWeight: '800' },
  dashaLevels: { flexDirection: 'row', gap: 8 },
  dashaLevelBox: { flex: 1, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 10, gap: 2 },
  dashaLevelCap: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.7 },
  dashaLevelVal: { fontSize: 14.5, fontWeight: '800' },
  dashaLevelUntil: { fontSize: 10.5, fontWeight: '600' },
  dashaTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  dashaFill: { height: 8, borderRadius: 4 },
  yearsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  yearTxt: { fontSize: 11, fontWeight: '700' },
  yearPct: { fontSize: 12, fontWeight: '800' },
  root: { flex: 1 },
  container: { padding: 16, gap: 16 },
  addFab: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  roster: { borderWidth: 1, borderRadius: 24, paddingVertical: 12, gap: 12 },
  rosterHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  rosterBadge: { width: 26, height: 26, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rosterTitle: { fontSize: 13, fontWeight: '800', flexShrink: 1 },
  compare: { minHeight: 44, marginHorizontal: 12, paddingHorizontal: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  switcher: { paddingHorizontal: 12, gap: 9 },
  switchItem: { alignItems: 'center', gap: 6, width: 76 },
  activeCheck: { position: 'absolute', left: 5, top: 43, width: 21, height: 21, borderWidth: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ownerStar: { position: 'absolute', right: 6, top: 44, width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 64, height: 64, borderRadius: 32, padding: 2.5 },
  ringGap: { flex: 1, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  switchRel: { fontSize: 10.5, fontWeight: '700', marginTop: -2, textAlign: 'center' },
  switchAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  switchInitial: { fontSize: 20, fontWeight: '800' },
  switchName: { fontSize: 12, maxWidth: 74, textAlign: 'center' },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,233,168,0.2)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
  heroTagText: { color: '#FFF', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.4 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%' },
  metaText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  sectionCap: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, paddingHorizontal: 4 },
  switchHint: { fontSize: 11.5, textAlign: 'center', marginTop: -6 },
  toolRow: { flexDirection: 'row', gap: 10 },
  toolCell: { flex: 1 },
  tool: { padding: 14, alignItems: 'flex-start', gap: 6, minHeight: 132 },
  toolIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  toolSub: { fontSize: 11, fontWeight: '500', lineHeight: 15 },
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, paddingVertical: 10, paddingLeft: 16, paddingRight: 10, maxWidth: '100%' },
  toastText: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
});
