import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertTriangle, Ban, CalendarDays, CheckCircle2, Clock, Sparkles, X } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoli } from '../context/AppContext';
import { computePanchangam } from '../vedic/panchangam';
import { MUHURTHAM_RULES, MuhurthamActivity, MuhurthamDay } from '../vedic/muhurtham';

const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
const TAMIL_MONTHS = ['சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி', 'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி'];

export interface RatingMeta {
  color: string;
  soft: string;
  ta: string;
  en: string;
}

type IconType = React.ComponentType<{ size?: number; color?: string }>;

function Section({ icon: Icon, color, title, children }: { icon: IconType; color: string; title: string; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.cardHead}>
        <Icon size={18} color={color} />
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Row({ label, value, dot }: { label: string; value: string; dot?: string }) {
  const { theme } = useVinnoli();
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
        <Text style={[styles.rowLabel, { color: theme.textMuted }]}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, { color: theme.textPrimary }]}>{value}</Text>
    </View>
  );
}

/** Full detail for one candidate day: score, why it was chosen, cautions, the day's times and the rules used. */
export function MuhurthamDetail({
  day,
  activity,
  tone,
  rating,
  onClose,
}: {
  day: MuhurthamDay | null;
  activity: MuhurthamActivity;
  tone: [string, string];
  rating: RatingMeta | null;
  onClose: () => void;
}) {
  const { lang, theme, t, location } = useVinnoli();
  const insets = useSafeAreaInsets();

  const p = useMemo(
    () => (day ? computePanchangam(day.dateStr, location.lat, location.lng, location.timezone) : null),
    [day, location.lat, location.lng, location.timezone]
  );
  const rule = MUHURTHAM_RULES[activity];

  if (!day || !p || !rating) return <Modal visible={false} transparent />;

  const mo = Number(day.dateStr.slice(5, 7)) - 1;
  const dayNum = Number(day.dateStr.slice(8));
  const year = day.dateStr.slice(0, 4);
  const goodSlots = p.gowriNallaNeram.filter((s) => s.quality === 'good');
  const goods = lang === 'ta' ? day.goodTa : day.goodEn;
  const cautions = lang === 'ta' ? day.cautionTa : day.cautionEn;
  const wk = (n: number) => (lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN)[n];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('மூடு', 'Close')} />
        <View style={[styles.sheet, { backgroundColor: theme.bgCanvas }]}>
          <LinearGradient colors={tone} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.grabber} />
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>{t(rule.nameTa, rule.nameEn)}</Text>
                <Text style={styles.heroDate}>
                  {dayNum} {lang === 'ta' ? MONTHS_TA[mo] : MONTHS_EN[mo]} {year}
                </Text>
                <Text style={styles.heroSub}>
                  {lang === 'ta' ? day.weekdayTa : day.weekdayEn} · {TAMIL_MONTHS[day.tamilMonthIdx]}
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.close} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
                <X size={22} color="#FFF" />
              </Pressable>
            </View>
            <View style={styles.scoreRow}>
              <View style={styles.scorePill}>
                <Text style={styles.scoreNum}>{day.score}</Text>
                <Text style={styles.scoreOf}>/100</Text>
              </View>
              <View style={styles.ratingPill}>
                <Text style={styles.ratingText}>{t(rating.ta, rating.en)}</Text>
              </View>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${day.score}%` }]} />
            </View>
          </LinearGradient>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: Math.max(insets.bottom, 16) + 24 }} showsVerticalScrollIndicator={false}>
            <Section icon={CalendarDays} color={theme.accentBlue} title={t('பஞ்சாங்கம்', 'Panchangam')}>
              <Row label={t('திதி', 'Tithi')} value={lang === 'ta' ? `${day.pakshaTa} ${day.tithiTa}` : `${day.pakshaEn} ${day.tithiEn}`} />
              <Row label={t('நட்சத்திரம்', 'Nakshatra')} value={lang === 'ta' ? day.nakshatraTa : day.nakshatraEn} />
              <Row label={t('யோகம்', 'Yogam')} value={lang === 'ta' ? day.yogaTa : day.yogaEn} />
              <Row label={t('தமிழ் மாதம்', 'Tamil month')} value={TAMIL_MONTHS[day.tamilMonthIdx]} />
              <Row label={t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset')} value={`${p.sunrise} / ${p.sunset}`} />
            </Section>

            {goods.length > 0 ? (
              <Section icon={CheckCircle2} color={theme.green} title={t('ஏன் உகந்தது', 'Why this day works')}>
                {goods.map((g) => (
                  <View key={g} style={styles.reason}>
                    <CheckCircle2 size={15} color={theme.green} />
                    <Text style={[styles.reasonText, { color: theme.textPrimary }]}>{g}</Text>
                  </View>
                ))}
              </Section>
            ) : null}

            {cautions.length > 0 ? (
              <Section icon={AlertTriangle} color={theme.rose} title={t('எச்சரிக்கைகள்', 'Cautions')}>
                {cautions.map((c) => (
                  <View key={c} style={styles.reason}>
                    <AlertTriangle size={15} color={theme.rose} />
                    <Text style={[styles.reasonText, { color: theme.textPrimary }]}>{c}</Text>
                  </View>
                ))}
              </Section>
            ) : null}

            <Section icon={Clock} color={theme.gold} title={t('நல்ல நேரங்கள்', 'Best times of the day')}>
              <Row label={t('அபிஜித்', 'Abhijit')} value={`${p.abhijit.start}–${p.abhijit.end}`} dot={theme.gold} />
              {goodSlots.map((s) => (
                <Row key={s.index} label={`${t('கௌரி', 'Gowri')} · ${s.nameTa}`} value={`${s.startTime}–${s.endTime}`} dot={theme.green} />
              ))}
            </Section>

            <Section icon={Ban} color={theme.amber} title={t('தவிர்க்க வேண்டிய நேரங்கள்', 'Times to avoid')}>
              <Row label={t('ராகு காலம்', 'Rahu Kalam')} value={`${p.rahuKalam.start}–${p.rahuKalam.end}`} dot={theme.rose} />
              <Row label={t('எமகண்டம்', 'Yamagandam')} value={`${p.yamagandam.start}–${p.yamagandam.end}`} dot={theme.amber} />
              <Row label={t('குளிகை', 'Kuligai')} value={`${p.kuligai.start}–${p.kuligai.end}`} dot={theme.indigo} />
            </Section>

            <Section icon={Sparkles} color={theme.indigo} title={t('இந்த முகூர்த்த விதிகள்', 'Rules used for this activity')}>
              <Text style={[styles.reasonText, { color: theme.textMuted }]}>
                {t('உகந்த கிழமைகள்', 'Favoured weekdays')}: {rule.goodWeekdays.map(wk).join(', ')}
              </Text>
              <Text style={[styles.reasonText, { color: theme.textMuted }]}>
                {t('தவிர்க்கும் கிழமைகள்', 'Avoided weekdays')}: {rule.badWeekdays.map(wk).join(', ')}
              </Text>
              <Text style={[styles.reasonText, { color: theme.textMuted }]}>
                {t('தவிர்க்கும் மாதங்கள்', 'Avoided Tamil months')}: {rule.avoidMonths.map((m) => TAMIL_MONTHS[m]).join(', ') || '—'}
              </Text>
              <Text style={[styles.note, { color: theme.textMuted }]}>
                {t(
                  'இறுதி முகூர்த்தத்திற்கு உங்கள் குடும்ப ஜோதிடரை அணுகவும்.',
                  'Confirm the final muhurtham and lagna with your family astrologer.'
                )}
              </Text>
            </Section>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { height: '90%', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  hero: { paddingHorizontal: 20, paddingBottom: 18, paddingTop: 10, gap: 12 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)', marginBottom: 6 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  heroEyebrow: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  heroDate: { color: '#FFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600', marginTop: 2 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scorePill: { flexDirection: 'row', alignItems: 'baseline', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  scoreNum: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  scoreOf: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', marginLeft: 2 },
  ratingPill: { backgroundColor: '#FFF', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  ratingText: { color: '#333', fontSize: 12, fontWeight: '800' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#FFF' },
  card: { borderRadius: 22, padding: 16, gap: 12, borderWidth: StyleSheet.hairlineWidth },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { fontSize: 14, fontWeight: '500', flexShrink: 1 },
  rowValue: { fontSize: 14, fontWeight: '800', textAlign: 'right', flexShrink: 1 },
  reason: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  reasonText: { fontSize: 13.5, lineHeight: 20, flex: 1 },
  note: { fontSize: 12, lineHeight: 18, fontStyle: 'italic' },
});
