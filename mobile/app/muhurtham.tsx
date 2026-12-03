import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertTriangle, Briefcase, CheckCircle2, ChevronLeft, Heart, Home, Plane, Star } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented } from '../src/components/ui';
import { findMuhurthamDays, MUHURTHAM_RULES, MuhurthamActivity, MuhurthamRating } from '../src/vedic/muhurtham';

const ACTIVITIES: {
  id: MuhurthamActivity;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  color: string;
  subTa: string;
  subEn: string;
}[] = [
  { id: 'marriage', icon: Heart, color: '#E5527E', subTa: 'திருமண நாள்', subEn: 'Wedding dates' },
  { id: 'griha', icon: Home, color: '#2FA37A', subTa: 'புதிய இல்லம்', subEn: 'New home' },
  { id: 'business', icon: Briefcase, color: '#5B7CFA', subTa: 'தொழில் தொடக்கம்', subEn: 'New venture' },
  { id: 'travel', icon: Plane, color: '#F29A1F', subTa: 'பயணம்', subEn: 'Journey' },
];

const MONTHS_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TAMIL_MONTHS = ['சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி', 'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி'];

const pad = (n: number) => String(n).padStart(2, '0');

export default function MuhurthamScreen() {
  const { lang, theme, t, activeInput, chart, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activity, setActivity] = useState<MuhurthamActivity>('marriage');
  const [windowDays, setWindowDays] = useState<'30' | '60' | '90'>('60');
  const [showAll, setShowAll] = useState(false);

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

  const shown = showAll ? days : days.filter((d) => d.rating === 'excellent' || d.rating === 'good');
  const best = [...days].sort((a, b) => b.score - a.score)[0];

  const ratingMeta = (r: MuhurthamRating) =>
    r === 'excellent'
      ? { color: theme.green, soft: theme.greenSoft, ta: 'மிக உத்தமம்', en: 'Excellent' }
      : r === 'good'
        ? { color: theme.gold, soft: theme.goldSoft, ta: 'நன்று', en: 'Good' }
        : r === 'fair'
          ? { color: theme.amber, soft: theme.amberSoft, ta: 'மத்திமம்', en: 'Fair' }
          : { color: theme.rose, soft: theme.roseSoft, ta: 'தவிர்க்கவும்', en: 'Avoid' };

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('பின்', 'Back')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('முகூர்த்த நாள் தேடல்', 'Muhurtham Finder')}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Reveal>
          <Text style={[styles.intro, { color: theme.textMuted }]}>
            {t(
              `${chart.input.name} அவர்களின் ${chart.nakshatra.ta} நட்சத்திரம் & ${chart.moonSign.ta} ராசிக்கு ஏற்ற சந்திர பலம், தாரா பலத்துடன் நல்ல நாட்கள்.`,
              `Auspicious days personalised to ${chart.input.name}'s ${chart.nakshatra.en} star and ${chart.moonSign.en} rasi (Chandra Bala & Tarabala).`
            )}
          </Text>
        </Reveal>

        <Reveal delay={60}>
          <View style={styles.actGrid}>
            {ACTIVITIES.map((a) => {
              const active = a.id === activity;
              const Icon = a.icon;
              return (
                <PressScale key={a.id} onPress={() => setActivity(a.id)} scaleTo={0.96} style={styles.actCell}>
                  <View
                    style={[
                      styles.actChip,
                      {
                        backgroundColor: active ? a.color : theme.bgSurface,
                        borderColor: active ? a.color : theme.border,
                      },
                    ]}
                  >
                    <View style={[styles.actIcon, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : a.color + '22' }]}>
                      <Icon size={22} color={active ? '#FFF' : a.color} strokeWidth={2.2} />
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
              );
            })}
          </View>
        </Reveal>

        <Reveal delay={100}>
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

        {best && best.score >= 46 ? (
          <Reveal key={`best-${activity}-${windowDays}`} delay={120}>
            <View style={[styles.bestCard, { backgroundColor: theme.goldSoft, borderColor: theme.gold }]}>
              <View style={[styles.bestIcon, { backgroundColor: theme.gold }]}>
                <Star size={18} color="#FFF" fill="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bestLabel, { color: theme.gold }]}>{t('சிறந்த நாள்', 'BEST DAY')}</Text>
                <Text style={[styles.bestDate, { color: theme.textPrimary }]}>
                  {Number(best.dateStr.slice(8))} {lang === 'ta' ? MONTHS_TA[Number(best.dateStr.slice(5, 7)) - 1] : MONTHS_EN[Number(best.dateStr.slice(5, 7)) - 1]} ·{' '}
                  {lang === 'ta' ? best.weekdayTa : best.weekdayEn} · {lang === 'ta' ? best.nakshatraTa : best.nakshatraEn}
                </Text>
              </View>
              <Text style={[styles.bestScore, { color: theme.gold }]}>{best.score}</Text>
            </View>
          </Reveal>
        ) : null}

        <View style={styles.listHead}>
          <Text style={[styles.listTitle, { color: theme.textMuted }]}>
            {showAll
              ? t('அனைத்து நாட்கள்', 'ALL DAYS')
              : t(`${shown.length} நல்ல நாட்கள்`, `${shown.length} FAVOURABLE DAYS`)}
          </Text>
          <Pressable onPress={() => setShowAll((v) => !v)} hitSlop={8}>
            <Text style={{ color: theme.accentBlue, fontSize: 12, fontWeight: '700' }}>
              {showAll ? t('நல்ல நாட்கள் மட்டும்', 'Show favourable only') : t('அனைத்தும் காட்டு', 'Show all days')}
            </Text>
          </Pressable>
        </View>

        {shown.length === 0 ? (
          <Card style={{ padding: 18, alignItems: 'center' }}>
            <Text style={{ color: theme.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 }}>
              {t('இந்த காலத்தில் சுப நாள் இல்லை. கால அளவை அதிகரிக்கவும்.', 'No favourable day in this window. Try a longer range.')}
            </Text>
          </Card>
        ) : null}

        {shown.map((d, i) => {
          const rm = ratingMeta(d.rating);
          const mo = Number(d.dateStr.slice(5, 7)) - 1;
          return (
            <Reveal key={`${activity}-${d.dateStr}`} delay={Math.min(i, 6) * 50} distance={10} duration={300}>
              <Card style={styles.dayCard}>
                <View style={styles.dayTop}>
                  <View style={[styles.dateBox, { backgroundColor: rm.soft }]}>
                    <Text style={[styles.dateDay, { color: rm.color }]}>{Number(d.dateStr.slice(8))}</Text>
                    <Text style={[styles.dateMon, { color: rm.color }]}>{lang === 'ta' ? MONTHS_TA[mo] : MONTHS_EN[mo]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dayTitle, { color: theme.textPrimary }]}>
                      {lang === 'ta' ? d.weekdayTa : d.weekdayEn} · {lang === 'ta' ? d.nakshatraTa : d.nakshatraEn}
                    </Text>
                    <Text style={[styles.daySub, { color: theme.textMuted }]}>
                      {lang === 'ta' ? `${d.pakshaTa} ${d.tithiTa}` : `${d.pakshaEn} ${d.tithiEn}`} · {TAMIL_MONTHS[d.tamilMonthIdx]}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <View style={[styles.ratePill, { backgroundColor: rm.soft }]}>
                      <Text style={{ color: rm.color, fontSize: 11, fontWeight: '800' }}>{t(rm.ta, rm.en)}</Text>
                    </View>
                    <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: '700' }}>{d.score}/100</Text>
                  </View>
                </View>

                <View style={[styles.scoreTrack, { backgroundColor: theme.bgSubtle }]}>
                  <View style={[styles.scoreFill, { width: `${d.score}%`, backgroundColor: rm.color }]} />
                </View>

                {(lang === 'ta' ? d.goodTa : d.goodEn).map((g) => (
                  <View key={g} style={styles.reasonRow}>
                    <CheckCircle2 size={13} color={theme.green} />
                    <Text style={[styles.reasonText, { color: theme.textPrimary }]}>{g}</Text>
                  </View>
                ))}
                {(lang === 'ta' ? d.cautionTa : d.cautionEn).map((c) => (
                  <View key={c} style={styles.reasonRow}>
                    <AlertTriangle size={13} color={theme.rose} />
                    <Text style={[styles.reasonText, { color: theme.textMuted }]}>{c}</Text>
                  </View>
                ))}
              </Card>
            </Reveal>
          );
        })}

        <Text style={[styles.disclaimer, { color: theme.textMuted }]}>
          {t(
            'குறிப்பு: திதி, நட்சத்திரம் ஆகியவை சூரிய உதய நேரத்தை அடிப்படையாகக் கொண்டவை. முக்கிய காரியங்களுக்கு குடும்ப ஜோதிடரை அணுகி ராகு காலம், லக்ன சுத்தி ஆகியவற்றையும் சரிபார்க்கவும்.',
            'Note: tithi and nakshatra are taken at sunrise. For important events, confirm Rahu Kalam and lagna shuddhi with your family astrologer.'
          )}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  intro: { fontSize: 13, lineHeight: 19 },
  actGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  actCell: { width: '48.5%' },
  actChip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 18, padding: 12, minHeight: 68 },
  actIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  actText: { fontSize: 13, fontWeight: '800' },
  actSub: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  bestIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  bestCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 14 },
  bestLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  bestDate: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  bestScore: { fontSize: 26, fontWeight: '900' },
  listHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  listTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  dayCard: { padding: 14, gap: 9 },
  dayTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateBox: { width: 50, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 20, fontWeight: '900', lineHeight: 22 },
  dateMon: { fontSize: 10, fontWeight: '800' },
  dayTitle: { fontSize: 14, fontWeight: '800' },
  daySub: { fontSize: 12, marginTop: 2 },
  ratePill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  scoreTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  scoreFill: { height: 5, borderRadius: 3 },
  reasonRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  reasonText: { fontSize: 12, lineHeight: 17, flex: 1 },
  disclaimer: { fontSize: 11, lineHeight: 17, marginTop: 4, textAlign: 'center' },
});
