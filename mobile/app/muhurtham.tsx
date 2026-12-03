import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertTriangle, Briefcase, CalendarRange, CheckCircle2, ChevronLeft, ChevronRight, Heart, Home, Info, Plane, Sparkles, Star } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented, StateView } from '../src/components/ui';
import { ScoreStrip } from '../src/components/muhurtham/ScoreStrip';
import { MuhurthamDetail } from '../src/components/MuhurthamDetail';
import { findMuhurthamDays, MUHURTHAM_RULES, MuhurthamActivity, MuhurthamDay, MuhurthamRating } from '../src/vedic/muhurtham';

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

const pad = (n: number) => String(n).padStart(2, '0');

export default function MuhurthamScreen() {
  const { lang, theme, t, chart, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activity, setActivity] = useState<MuhurthamActivity>('marriage');
  const [windowDays, setWindowDays] = useState<'30' | '60' | '90'>('60');
  const [showAll, setShowAll] = useState(false);
  const [openDay, setOpenDay] = useState<MuhurthamDay | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const days = useMemo(
    () =>
      findMuhurthamDays(
        activity,
        todayStr,
        Number(windowDays),
        location.lat,
        location.lng,
        location.timezone,
        chart.moonSign.index,
        chart.nakshatra.index
      ),
    [activity, windowDays, todayStr, location.lat, location.lng, location.timezone, chart.moonSign.index, chart.nakshatra.index]
  );

  const favourable = days.filter((d) => d.rating === 'excellent' || d.rating === 'good');
  const shown = showAll ? days : favourable;
  const best = [...days].sort((a, b) => b.score - a.score)[0];

  const toneFor = (k: ToneKey): [string, string] =>
    k === 'bride' ? theme.brideTone : k === 'groom' ? theme.groomTone : k === 'venture' ? theme.tiles.violet : theme.tiles.orange;
  const act = ACTIVITIES.find((a) => a.id === activity)!;
  const tone = toneFor(act.tone);

  const ratingMeta = (r: MuhurthamRating) =>
    r === 'excellent'
      ? { color: theme.green, soft: theme.greenSoft, ta: 'மிக உத்தமம்', en: 'Excellent' }
      : r === 'good'
        ? { color: theme.gold, soft: theme.goldSoft, ta: 'நன்று', en: 'Good' }
        : r === 'fair'
          ? { color: theme.amber, soft: theme.amberSoft, ta: 'மத்திமம்', en: 'Fair' }
          : { color: theme.rose, soft: theme.roseSoft, ta: 'தவிர்க்கவும்', en: 'Avoid' };

  const fmtDate = (dateStr: string) => {
    const mo = Number(dateStr.slice(5, 7)) - 1;
    return `${Number(dateStr.slice(8))} ${lang === 'ta' ? MONTHS_TA[mo] : MONTHS_EN[mo]}`;
  };

  const Icon = act.icon;
  const focus = days.find((d) => d.dateStr === picked) ?? best;
  const focusRm = focus ? ratingMeta(focus.rating) : null;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas }]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <SkyCardBackground planet="Ju" />
          <View pointerEvents="none" style={styles.heroMark}>
            <Icon size={170} color="rgba(255,255,255,0.1)" strokeWidth={1.4} />
          </View>
          <View style={styles.heroNav}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
              <ChevronLeft size={22} color="#FFF" />
            </Pressable>
            <Text style={styles.heroTitle}>{t('முகூர்த்த நாள் தேடல்', 'Muhurtham Finder')}</Text>
            <View style={styles.heroIcon}>
              <Icon size={20} color="#FFF" strokeWidth={2.2} />
            </View>
          </View>
          <Text style={styles.heroIntro}>
            {t(
              `${chart.input.name} அவர்களின் ${chart.nakshatra.ta} நட்சத்திரம் & ${chart.moonSign.ta} ராசிக்கு ஏற்ற நல்ல நாட்கள்.`,
              `Auspicious days for ${chart.input.name}'s ${chart.nakshatra.en} star and ${chart.moonSign.en} rasi.`
            )}
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <View style={styles.statHead}>
                <Sparkles size={13} color="#FFF" />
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
                <Star size={13} color="#FFF" fill="#FFF" />
                <Text style={styles.statLabel}>{t('சிறந்த நாள்', 'Best day')}</Text>
              </View>
              <Text style={styles.statNum} numberOfLines={1}>
                {best ? fmtDate(best.dateStr) : '—'}
              </Text>
            </Pressable>
            <View style={styles.stat}>
              <View style={styles.statHead}>
                <CalendarRange size={13} color="#FFF" />
                <Text style={styles.statLabel}>{t('காலம்', 'Range')}</Text>
              </View>
              <Text style={styles.statNum}>{windowDays}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Reveal delay={60} style={{ gap: 10 }}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('எதற்காக?', 'WHAT FOR')}</Text>
            <View style={styles.actGrid}>
              {ACTIVITIES.map((a) => {
                const active = a.id === activity;
                const AIcon = a.icon;
                const [c1] = toneFor(a.tone);
                return (
                  <View key={a.id} style={styles.actCell}>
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
                        { backgroundColor: active ? c1 : theme.bgSurface, borderColor: active ? c1 : theme.border, borderWidth: 1 },
                      ]}
                    >
                      <View style={[styles.actIcon, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : c1 + '1F' }]}>
                        <AIcon size={20} color={active ? '#FFF' : c1} strokeWidth={2.2} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.actText, { color: active ? '#FFF' : theme.textPrimary }]} numberOfLines={2}>
                          {t(MUHURTHAM_RULES[a.id].nameTa, MUHURTHAM_RULES[a.id].nameEn)}
                        </Text>
                        <Text style={[styles.actSub, { color: active ? 'rgba(255,255,255,0.85)' : theme.textMuted }]} numberOfLines={1}>
                          {t(a.subTa, a.subEn)}
                        </Text>
                      </View>
                    </View>
                  </PressScale>
                  </View>
                );
              })}
            </View>
          </Reveal>

          <Reveal delay={100} style={{ gap: 10 }}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('எவ்வளவு நாட்கள்?', 'HOW FAR AHEAD')}</Text>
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
            <Card style={styles.rhythm}>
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
                    <ChevronRight size={18} color={focusRm.color} />
                  </View>
                </PressScale>
              ) : null}
            </Card>
          </Reveal>

          <View style={{ gap: 10 }}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('நாட்கள்', 'DAYS')}</Text>
            <Segmented<'fav' | 'all'>
              value={showAll ? 'all' : 'fav'}
              onChange={(v) => setShowAll(v === 'all')}
              options={[
                { id: 'fav', label: t(`நல்ல நாட்கள் · ${favourable.length}`, `Favourable · ${favourable.length}`) },
                { id: 'all', label: t(`அனைத்தும் · ${days.length}`, `All days · ${days.length}`) },
              ]}
            />
          </View>

          {shown.length === 0 ? (
            <StateView
              kind="empty"
              title={t('சுப நாள் இல்லை', 'No favourable days')}
              message={t('இந்த காலத்தில் சுப நாள் இல்லை. கால அளவை அதிகரிக்கவும்.', 'No favourable day in this window. Try a longer range.')}
              actionLabel={showAll ? undefined : t('அனைத்தும் காட்டு', 'Show all days')}
              onAction={() => setShowAll(true)}
            />
          ) : null}

          {shown.map((d, i) => {
            const rm = ratingMeta(d.rating);
            const mo = Number(d.dateStr.slice(5, 7)) - 1;
            const goods = lang === 'ta' ? d.goodTa : d.goodEn;
            const cautions = lang === 'ta' ? d.cautionTa : d.cautionEn;
            return (
              <Reveal key={`${activity}-${d.dateStr}`} delay={Math.min(i, 6) * 50} distance={10} duration={300}>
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
                        <Text style={[styles.dayTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                          {lang === 'ta' ? d.weekdayTa : d.weekdayEn} · {lang === 'ta' ? d.nakshatraTa : d.nakshatraEn}
                        </Text>
                        <Text style={[styles.daySub, { color: theme.textMuted }]} numberOfLines={1}>
                          {lang === 'ta' ? `${d.pakshaTa} ${d.tithiTa}` : `${d.pakshaEn} ${d.tithiEn}`} · {TAMIL_MONTHS[d.tamilMonthIdx]}
                        </Text>
                        <View style={styles.pillLine}>
                          <View style={[styles.ratePill, { backgroundColor: rm.soft }]}>
                            <Text style={{ color: rm.color, fontSize: 11, fontWeight: '800' }}>{t(rm.ta, rm.en)}</Text>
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
                          <CheckCircle2 size={12} color={theme.green} />
                          <Text style={{ color: theme.green, fontSize: 11.5, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>
                            {g}
                          </Text>
                        </View>
                      ))}
                      {cautions.length > 0 ? (
                        <View style={[styles.reasonChip, { backgroundColor: theme.roseSoft }]}>
                          <AlertTriangle size={12} color={theme.rose} />
                          <Text style={{ color: theme.rose, fontSize: 11.5, fontWeight: '700' }} numberOfLines={1}>
                            {t(`${cautions.length} கவனிக்க`, `${cautions.length} to watch`)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Card>
                </PressScale>
              </Reveal>
            );
          })}

          <View style={[styles.note, { backgroundColor: theme.accentBlueSoft }]}>
            <Info size={15} color={theme.accentBlue} />
            <Text style={[styles.noteText, { color: theme.textPrimary }]}>
              {t(
                'திதி, நட்சத்திரம் சூரிய உதய நேரத்தை அடிப்படையாகக் கொண்டவை. முக்கிய காரியங்களுக்கு குடும்ப ஜோதிடரை அணுகி ராகு காலம், லக்ன சுத்தி ஆகியவற்றையும் சரிபார்க்கவும்.',
                'Tithi and nakshatra are taken at sunrise. For important events, confirm Rahu Kalam and lagna shuddhi with your family astrologer.'
              )}
            </Text>
          </View>
        </View>
      </ScrollView>

      <MuhurthamDetail
        day={openDay}
        activity={activity}
        tone={tone}
        rating={openDay ? ratingMeta(openDay.rating) : null}
        onClose={() => setOpenDay(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {},
  hero: { overflow: 'hidden', paddingHorizontal: 16, paddingBottom: 20, gap: 12, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  heroNav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { flex: 1, color: '#FFF', fontSize: 19, fontWeight: '800', letterSpacing: -0.2 },
  heroIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroIntro: { color: 'rgba(255,255,255,0.92)', fontSize: 13.5, lineHeight: 20 },
  heroMark: { position: 'absolute', right: -20, top: 40 },
  statRow: { flexDirection: 'row', gap: 8 },
  statHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cap: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, paddingHorizontal: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 16, padding: 12 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 18, padding: 12, gap: 2 },
  statNum: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  statLabel: { color: 'rgba(255,255,255,0.88)', fontSize: 11.5, fontWeight: '700' },
  body: { padding: 16, gap: 14 },
  actGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  actCell: { width: '48.5%' },
  actChip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, padding: 12, minHeight: 68 },
  actIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  actText: { fontSize: 13, fontWeight: '800' },
  actSub: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  rhythm: { padding: 14, gap: 12 },
  rhythmHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  rhythmTitle: { fontSize: 15, fontWeight: '800' },
  legend: { flexDirection: 'row', gap: 10 },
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
