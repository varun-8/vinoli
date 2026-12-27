import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowUpRight, Bookmark, Briefcase, CalendarRange, Check, ChevronLeft, ChevronRight, Heart, Home, Plane, Sparkles } from 'lucide-react-native';
import { FeatureSkyArt } from '../src/components/jathagam/FeatureSkyArt';
import { addDaysStr } from '../src/vedic/ephemeris';
import { useToday } from '../src/components/calendar/useToday';
import { LinearGradient } from 'expo-linear-gradient';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented, StateView } from '../src/components/ui';
import { ScoreStrip } from '../src/components/muhurtham/ScoreStrip';
import { MuhurthamDetail } from '../src/components/MuhurthamDetail';
import { findMuhurthamDays, MUHURTHAM_RULES, MuhurthamActivity, MuhurthamDay, MuhurthamRating } from '../src/vedic/muhurtham';
import { useRatingMeta } from '../src/components/calendar/ShubhaMuhurtham';
import { shortlistId, useMuhurthamShortlist } from '../src/services/muhurthamShortlist';

type ToneKey = 'bride' | 'groom' | 'venture' | 'journey';

const ACTIVITIES: {
  id: MuhurthamActivity;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  tone: ToneKey;
  subTa: string;
  subEn: string;
}[] = [
  { id: 'marriage', icon: Heart, tone: 'bride', subTa: 'திருமண நாள்', subEn: 'Wedding dates' },
  { id: 'griha', icon: Home, tone: 'groom', subTa: 'புதிய இல்லம்', subEn: 'New home' },
  { id: 'business', icon: Briefcase, tone: 'venture', subTa: 'தொழில் தொடக்கம்', subEn: 'New venture' },
  { id: 'travel', icon: Plane, tone: 'journey', subTa: 'பயணம்', subEn: 'Journey' },
];

const MONTHS_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TAMIL_MONTHS = ['சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி', 'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி'];

const RATING_EMOJI: Record<MuhurthamRating, string> = { excellent: '🌟', good: '👍', fair: '😐', avoid: '⛔' };


function startingDate(value: string | string[] | undefined): string | undefined {
  if (typeof value !== 'string' || !/^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return undefined;
  const day = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value ? value : undefined;
}

export default function MuhurthamScreen() {
  const { date } = useLocalSearchParams<{ date?: string | string[] }>();
  const dateFromCalendar = startingDate(date);
  return <MuhurthamFinder key={dateFromCalendar ?? 'personal'} dateFromCalendar={dateFromCalendar} />;
}

const EMPTY_DAYS: MuhurthamDay[] = [];

function MuhurthamFinder({ dateFromCalendar }: { dateFromCalendar?: string }) {
  const { lang, theme, t, chart, activeInput, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale >= 1.3;

  const [activity, setActivity] = useState<MuhurthamActivity>('marriage');
  const [windowDays, setWindowDays] = useState<'30' | '60' | '90'>('60');
  const [showAll, setShowAll] = useState(Boolean(dateFromCalendar));
  const [openDay, setOpenDay] = useState<MuhurthamDay | null>(null);
  const [picked, setPicked] = useState<string | null>(dateFromCalendar ?? null);
  const [saveError, setSaveError] = useState(false);
  const shortlist = useMuhurthamShortlist();
  const profileId = dateFromCalendar ? undefined : activeInput.id;
  const dayId = openDay ? shortlistId(openDay.dateStr, activity, location, profileId) : null;
  const isSaved = !!dayId && shortlist.entries.some(entry => entry.id === dayId);

  const todayStr = useToday(location.timezone);
  const startDate = dateFromCalendar ?? todayStr;
  const natalMoon = dateFromCalendar ? null : chart.moonSign.index;
  const natalStar = dateFromCalendar ? null : chart.nakshatra.index;

  const request = useMemo(() => ({
    activity, startDate, count: Number(windowDays), lat: location.lat, lng: location.lng,
    timezone: location.timezone, natalMoon, natalStar,
  }), [activity, startDate, windowDays, location.lat, location.lng, location.timezone, natalMoon, natalStar]);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ request: typeof request; attempt: number; days: MuhurthamDay[] | null } | null>(null);
  useEffect(() => {
    const collected: MuhurthamDay[] = [];
    let dateIndex = 0;
    let timer: ReturnType<typeof setTimeout>;
    const calculate = () => {
      try {
        const deadline = Date.now() + 8;
        do {
          collected.push(...findMuhurthamDays(request.activity, addDaysStr(request.startDate, dateIndex), 1,
            request.lat, request.lng, request.timezone, request.natalMoon, request.natalStar));
          dateIndex++;
        } while (dateIndex < request.count && Date.now() < deadline);

        if (dateIndex < request.count) timer = setTimeout(calculate, 1);
        else setResult({ request, attempt, days: collected });
      } catch {
        setResult({ request, attempt, days: null });
      }
    };
    timer = setTimeout(calculate, 24);
    return () => clearTimeout(timer);
  }, [attempt, request]);

  const current = result?.request === request && result.attempt === attempt ? result : null;
  const days = current?.days ?? EMPTY_DAYS;
  const favourable = useMemo(() => days.filter(day => day.rating === 'excellent' || day.rating === 'good'), [days]);
  const shown = showAll ? days : favourable;
  const best = useMemo(() => favourable.reduce<MuhurthamDay | undefined>((top, day) => !top || day.score > top.score ? day : top, undefined), [favourable]);

  const toneFor = (k: ToneKey): [string, string] =>
    k === 'bride' ? theme.brideTone : k === 'groom' ? theme.groomTone : k === 'venture' ? theme.tiles.violet : theme.tiles.orange;
  const act = ACTIVITIES.find((a) => a.id === activity)!;
  const tone = toneFor(act.tone);

  const ratingMeta = useRatingMeta();

  const fmtDate = (dateStr: string) => {
    const mo = Number(dateStr.slice(5, 7)) - 1;
    return `${Number(dateStr.slice(8))} ${lang === 'ta' ? MONTHS_TA[mo] : MONTHS_EN[mo]}`;
  };

  const Icon = act.icon;
  const focus = days.find((d) => d.dateStr === picked) ?? best;
  const focusRm = focus ? ratingMeta(focus.rating) : null;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas }]}>
      <FlatList data={shown} keyExtractor={day => day.dateStr} initialNumToRender={6}
        maxToRenderPerBatch={6} windowSize={5}
        contentContainerStyle={[pageStyles.column, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<>
        <LinearGradient colors={theme.gradientHero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image accessible={false} source={require('../assets/images/muhurtham-lamp.webp')} style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['#090D22', '#090D2240']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </View>
          <FeatureSkyArt kind="finder" compact={compact} />
          <View style={styles.heroNav}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
              <ChevronLeft size={22} color="#FFF" />
            </Pressable>
            <Text style={styles.brandLine}>{t('விண்ணொளி  /  நல்ல நாள்', 'VINNOLI  /  AUSPICIOUS DATES')}</Text>
            <Pressable onPress={() => router.push('/muhurtham-shortlist')} style={styles.backBtn}
              accessibilityRole="button" accessibilityLabel={t('சேமித்த முகூர்த்த நாட்கள்', 'Muhurtham shortlist')}>
              <Bookmark size={20} color="#FFF" fill={shortlist.entries.length ? '#FFF' : 'none'} />
            </Pressable>
          </View>
          <View style={styles.heroCopy}>
            <View style={styles.heroKicker}>
              <Icon size={14} color="#FDE2AD" />
              <Text style={styles.heroKickerText}>{t(act.subTa, act.subEn)}</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heroTitle}>{t('முகூர்த்த நாள் தேடல்', 'Muhurtham Finder')}</Text>
            <Text style={styles.heroIntro}>
              {dateFromCalendar
                ? t(`${fmtDate(startDate)} முதல் · பொதுவான முகூர்த்தம்`, `From ${fmtDate(startDate)} · general Muhurtham`)
                : t(`${chart.input.name} · ${chart.nakshatra.ta} நட்சத்திரம் · ${chart.moonSign.ta} ராசி`, `${chart.input.name} · ${chart.nakshatra.en} star · ${chart.moonSign.en} rasi`)}
            </Text>
          </View>
          <View style={[styles.statRow, compact && styles.statRowCompact]}>
            <View style={styles.stat}>
              <View style={styles.statHead}>
                <Text style={styles.statLabel}>{t('நல்ல நாட்கள்', 'Favourable')}</Text>
              </View>
              <Text style={styles.statNum}>{favourable.length}</Text>
            </View>
            <Pressable
              style={[styles.stat, { flex: 1.4 }]}
              disabled={!best}
              onPress={() => best && setOpenDay(best)}
              accessibilityRole="button"
              accessibilityLabel={t('சிறந்த நாள் விவரம்', 'Best day details')}
            >
              <View style={styles.statHead}>
                <Text style={styles.statLabel}>{t('சிறந்த நாள்', 'Best day')}</Text>
              </View>
              <Text style={styles.statNum}>
                {best ? fmtDate(best.dateStr) : '—'}
              </Text>
            </Pressable>
            <View style={styles.stat}>
              <View style={styles.statHead}>
                <Text style={styles.statLabel}>{t('காலம்', 'Range')}</Text>
              </View>
              <Text style={styles.statNum}>{windowDays} <Text style={styles.statUnit}>{t('நாள்', 'days')}</Text></Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Reveal delay={60} style={{ gap: 10 }}>
            <View style={styles.sectionHead}>
              <Sparkles size={18} color={theme.accentBlue} />
              <Text accessibilityRole="header" style={[styles.cap, { color: theme.textPrimary }]}>{t('எதற்காக?', 'Choose the occasion')}</Text>
            </View>
            <View style={styles.actGrid}>
              {ACTIVITIES.map((a) => {
                const active = a.id === activity;
                const tones = toneFor(a.tone);
                const ActIcon = a.icon;
                return (
                  <View key={a.id} style={[styles.actCell, compact && styles.actCellCompact]}>
                  <PressScale
                    onPress={() => {
                      setActivity(a.id);
                      setShowAll(false);
                    }}
                    scaleTo={0.96}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <View
                      style={[
                        styles.actChip,
                        { backgroundColor: active ? theme.accentBlueSoft : theme.bgSurface, borderColor: active ? theme.accentBlue : theme.border, borderWidth: 1 },
                      ]}
                    >
                      <LinearGradient colors={tones} style={styles.actIcon}>
                        <ActIcon size={20} strokeWidth={2.1} color="#FFFFFF" />
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.actText, { color: theme.textPrimary }]} numberOfLines={2}>
                          {t(MUHURTHAM_RULES[a.id].nameTa, MUHURTHAM_RULES[a.id].nameEn)}
                        </Text>
                        <Text style={[styles.actSub, { color: theme.textMuted }]} numberOfLines={1}>
                          {t(a.subTa, a.subEn)}
                        </Text>
                      </View>
                      {active ? <Check size={16} color={theme.accentBlue} /> : null}
                    </View>
                  </PressScale>
                  </View>
                );
              })}
            </View>
          </Reveal>

          <Reveal delay={100} style={{ gap: 10 }}>
            <View style={styles.sectionHead}>
              <CalendarRange size={18} color={theme.accentBlue} />
              <Text accessibilityRole="header" style={[styles.cap, { color: theme.textPrimary }]}>{t('எவ்வளவு நாட்கள்?', 'Search window')}</Text>
            </View>
            <Segmented
              options={[
                { id: '30', label: t('30 நாள்', '30 days') },
                { id: '60', label: t('60 நாள்', '60 days') },
                { id: '90', label: t('90 நாள்', '90 days') },
              ]}
              value={windowDays}
              onChange={setWindowDays}
            />
          </Reveal>

          <Reveal key={`rhythm-${activity}-${windowDays}`} delay={120} distance={10}>
            <Card style={[styles.rhythm, { borderTopWidth: 2, borderTopColor: theme.accentBlue }]}>
              <View style={styles.rhythmHead}>
                <Text style={[styles.rhythmTitle, { color: theme.textPrimary }]}>{t('நாட்களின் தாளம்', 'Rhythm of the days')}</Text>
                <View style={styles.legend}>
                  {([['excellent', t('உத்தமம்', 'Best')], ['good', t('நன்று', 'Good')], ['fair', t('மத்திமம்', 'Fair')], ['avoid', t('தவிர்', 'Avoid')]] as [MuhurthamRating, string][]).map(([r, label]) => (
                    <View key={r} style={styles.lg}>
                      <View style={[styles.lgDot, { backgroundColor: ratingMeta(r).color }]} />
                      <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '700' }}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <ScoreStrip days={days} selected={focus?.dateStr ?? null} onSelect={(d) => setPicked(d.dateStr)} colorFor={(r) => ratingMeta(r).color} />
              {focus && focusRm ? (
                <PressScale onPress={() => setOpenDay(focus)} scaleTo={0.98} accessibilityRole="button">
                  <View style={[styles.focus, { backgroundColor: focusRm.soft }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.focusDate, { color: focusRm.color }]}>
                        {fmtDate(focus.dateStr)} · {lang === 'ta' ? focus.weekdayTa : focus.weekdayEn}
                      </Text>
                      <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '600' }} numberOfLines={2}>
                        {(lang === 'ta' ? focus.goodTa[0] ?? focus.cautionTa[0] : focus.goodEn[0] ?? focus.cautionEn[0]) ?? ''}
                      </Text>
                    </View>
                    <View style={styles.focusScore}>
                      <Text style={{ color: focusRm.color, fontSize: 22, fontWeight: '800' }}>{focus.score}</Text>
                      <Text style={{ color: focusRm.color, fontSize: 10, fontWeight: '800' }}>{t(focusRm.ta, focusRm.en)}</Text>
                    </View>
                    <ArrowUpRight size={19} color={focusRm.color} />
                  </View>
                </PressScale>
              ) : null}
            </Card>
          </Reveal>

          <View style={{ gap: 10 }}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('நாட்கள்', 'Dates')}</Text>
            <Segmented<'fav' | 'all'>
              value={showAll ? 'all' : 'fav'}
              onChange={(v) => setShowAll(v === 'all')}
              options={[
                { id: 'fav', label: t(`நல்ல நாட்கள் · ${favourable.length}`, `Favourable · ${favourable.length}`) },
                { id: 'all', label: t(`அனைத்தும் · ${days.length}`, `All days · ${days.length}`) },
              ]}
            />
          </View>

          {!current ? (
            <StateView kind="loading" title={t('சுப நாட்கள் கணக்கிடப்படுகின்றன…', 'Calculating auspicious days…')} />
          ) : current.days === null ? (
            <StateView kind="error" title={t('கணக்கிட முடியவில்லை', 'Could not calculate days')}
              actionLabel={t('மீண்டும் முயல்', 'Retry')} onAction={() => setAttempt(value => value + 1)} />
          ) : shown.length === 0 ? (
            <StateView
              kind="empty"
              title={t('சுப நாள் இல்லை', 'No favourable days')}
              message={t('இந்த காலத்தில் சுப நாள் இல்லை. கால அளவை அதிகரிக்கவும்.', 'No favourable day in this window. Try a longer range.')}
              actionLabel={showAll ? undefined : t('அனைத்தும் காட்டு', 'Show all days')}
              onAction={() => setShowAll(true)}
            />
          ) : null}

        </View>
        </>}
        renderItem={({ item: d }) => {
            const rm = ratingMeta(d.rating);
            const mo = Number(d.dateStr.slice(5, 7)) - 1;
            const goods = lang === 'ta' ? d.goodTa : d.goodEn;
            const cautions = lang === 'ta' ? d.cautionTa : d.cautionEn;
            return (
              <View style={styles.resultRow}>
                <PressScale
                  onPress={() => setOpenDay(d)}
                  scaleTo={0.985}
                  accessibilityRole="button"
                  accessibilityLabel={`${fmtDate(d.dateStr)}, ${t(rm.ta, rm.en)}, ${d.score}`}
                >
                  <Card style={styles.dayCard}>
                    <View style={styles.dayTop}>
                      <View style={[styles.dateBox, { backgroundColor: rm.soft }]}>
                        <Text style={[styles.dateDay, { color: rm.color }]}>{Number(d.dateStr.slice(8))}</Text>
                        <Text style={[styles.dateMon, { color: rm.color }]}>{lang === 'ta' ? MONTHS_TA[mo] : MONTHS_EN[mo]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.dayTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                          {lang === 'ta' ? d.weekdayTa : d.weekdayEn} · {lang === 'ta' ? d.nakshatraTa : d.nakshatraEn}
                        </Text>
                        <Text style={[styles.daySub, { color: theme.textMuted }]} numberOfLines={2}>
                          {lang === 'ta' ? `${d.pakshaTa} ${d.tithiTa}` : `${d.pakshaEn} ${d.tithiEn}`} · {TAMIL_MONTHS[d.tamilMonthIdx]}
                        </Text>
                        <View style={styles.pillLine}>
                          <View style={[styles.ratePill, { backgroundColor: rm.soft }]}>
                            <Text style={{ color: rm.color, fontSize: 11, fontWeight: '800' }}>{RATING_EMOJI[d.rating]} {t(rm.ta, rm.en)}</Text>
                          </View>
                          <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '700' }}>{d.score}/100</Text>
                        </View>
                      </View>
                      <ChevronRight size={20} color={theme.textMuted} />
                    </View>

                    <View style={[styles.scoreTrack, { backgroundColor: theme.bgSubtle }]}>
                      <View style={[styles.scoreFill, { width: `${d.score}%`, backgroundColor: rm.color }]} />
                    </View>

                    <View style={styles.chipWrap}>
                      {goods.slice(0, 2).map((g) => (
                        <View key={g} style={[styles.reasonChip, { backgroundColor: theme.greenSoft }]}>
                          <Text style={{ color: theme.green, fontSize: 11.5, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>
                            ✅ {g}
                          </Text>
                        </View>
                      ))}
                      {cautions.length > 0 ? (
                        <View style={[styles.reasonChip, { backgroundColor: theme.roseSoft }]}>
                          <Text style={{ color: theme.rose, fontSize: 11.5, fontWeight: '700' }} numberOfLines={1}>
                            ⚠️ {t(`${cautions.length} கவனிக்க`, `${cautions.length} to watch`)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Card>
                </PressScale>
              </View>
            );
          }}

          ListFooterComponent={<View style={styles.resultRow}><View style={[styles.note, { backgroundColor: theme.accentBlueSoft }]}>
            <Text style={{ fontSize: 15 }}>ℹ️</Text>
            <Text style={[styles.noteText, { color: theme.textPrimary }]}>
              {t(
                'இது சூரிய உதயத்தை அடிப்படையாகக் கொண்ட நாள் தேர்வு. அதிக மாதத்துடன் ஒட்டும் நாட்கள் திருமணத் தேர்வில் விலக்கப்படும். முகூர்த்த நேரத்தைத் தனியாகச் சரிபார்க்கவும்.',
                'These are sunrise-based date suggestions. The wedding screen excludes days overlapping Adhika Masa. Confirm a specific time separately.'
              )}
            </Text>
          </View></View>}
      />

      <MuhurthamDetail
        day={openDay}
        activity={activity}
        tone={tone}
        rating={openDay ? ratingMeta(openDay.rating) : null}
        onClose={() => { setOpenDay(null); setSaveError(false); }}
        action={openDay && dayId ? <>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: isSaved, disabled: shortlist.status !== 'ready' || shortlist.saving }}
            disabled={shortlist.status !== 'ready' || shortlist.saving}
            style={[styles.saveDay, { backgroundColor: theme.accentBlueSoft }]}
            onPress={async () => {
              setSaveError(false);
              try {
                await shortlist.toggle({ id: dayId, day: openDay, activity, location, profileName: profileId ? chart.input.name : undefined });
              } catch {
                setSaveError(true);
              }
            }}>
            <Bookmark size={17} color={theme.accentBlue} fill={isSaved ? theme.accentBlue : 'none'} />
            <Text style={{ color: theme.accentBlue, fontWeight: '800' }}>{isSaved ? t('பட்டியலிலிருந்து நீக்கு', 'Remove from shortlist') : t('நாளைச் சேமி', 'Save to shortlist')}</Text>
          </Pressable>
          {(saveError || shortlist.status === 'error') && <StateView compact kind="error" title={t('பட்டியலைப் புதுப்பிக்க முடியவில்லை', 'Could not update the shortlist')} />}
        </> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  resultRow: { paddingHorizontal: 16, paddingBottom: 12 },
  hero: { overflow: 'hidden', paddingHorizontal: 16, paddingBottom: 20, gap: 12, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  heroNav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  brandLine: { color: '#FFE7AB', fontSize: 10.5, lineHeight: 16, fontWeight: '800', letterSpacing: 0.8, flex: 1 },
  saveDay: { minHeight: 46, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 8 },
  heroCopy: { gap: 4, paddingVertical: 5 },
  heroKicker: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, borderRadius: 99, backgroundColor: 'rgba(16,18,36,0.28)', paddingHorizontal: 10, paddingVertical: 4 },
  heroKickerText: { color: '#FFE7AB', fontSize: 12, fontWeight: '800' },
  heroTitle: { color: '#FFF', fontSize: 24, lineHeight: 34, fontWeight: '800' },
  heroIntro: { color: 'rgba(255,255,255,0.92)', fontSize: 13.5, lineHeight: 20 },
  statRow: { flexDirection: 'row', gap: 8 },
  statRowCompact: { flexWrap: 'wrap' },
  statHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cap: { fontSize: 15, lineHeight: 22, fontWeight: '800', flexShrink: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 16, padding: 12 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  stat: { flex: 1, minWidth: 78, backgroundColor: 'rgba(12,14,32,0.26)', borderColor: 'rgba(255,232,175,0.28)', borderWidth: 1, borderRadius: 18, padding: 10, gap: 2 },
  statNum: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  statUnit: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },
  statLabel: { color: 'rgba(255,255,255,0.88)', fontSize: 11.5, fontWeight: '700' },
  body: { padding: 16, gap: 14 },
  actGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  actCell: { width: '48.5%' },
  actCellCompact: { width: '100%' },
  actChip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, padding: 12, minHeight: 68 },
  actIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  actText: { fontSize: 13, lineHeight: 18, fontWeight: '800' },
  actSub: { fontSize: 11, lineHeight: 15, fontWeight: '500', marginTop: 1 },
  rhythm: { padding: 14, gap: 12 },
  rhythmHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  rhythmTitle: { fontSize: 15, fontWeight: '800' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lg: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lgDot: { width: 8, height: 8, borderRadius: 4 },
  focus: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 12 },
  focusDate: { fontSize: 15, fontWeight: '800' },
  focusScore: { alignItems: 'center' },
  dayCard: { padding: 14, gap: 10 },
  dayTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateBox: { width: 52, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 20, fontWeight: '900', lineHeight: 22 },
  dateMon: { fontSize: 10, fontWeight: '800' },
  dayTitle: { fontSize: 14.5, fontWeight: '800' },
  daySub: { fontSize: 12, marginTop: 2 },
  pillLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 },
  ratePill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  scoreTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  scoreFill: { height: 5, borderRadius: 3 },
});
