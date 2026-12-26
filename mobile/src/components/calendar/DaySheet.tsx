import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../jathagam/SkyCardBackground';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, HeartHandshake, MapPin, Share2, X } from 'lucide-react-native';
import { ReminderButton } from '../ReminderButton';
import { localDateTimeToUtc } from '../../vedic/ephemeris';
import { Text } from '../AppText';
import { useVinnoli, useVinnoliAppearance } from '../../context/AppContext';
import type { GowriSlot, HoraiSlot } from '../../vedic/panchangam';
import { dayShareText } from '../../vedic/shareToday';
import { CalIcon, CalIconName, VRATAM_ICON } from './CalIcon';
import { DayData, VratamType } from './meta';
import type { calendarMarriageMuhurtham } from './marriageMuhurtham';

interface Props {
  visible: boolean;
  onClose: () => void;
  day: Omit<DayData, 'tara' | 'details'>;
  details: DayData['details'] | null;
  detailsFailed: boolean;
  onRetryDetails: () => void;
  marriage: ReturnType<typeof calendarMarriageMuhurtham> | null;
  marriagePending: boolean;
  onOpenMuhurtham: () => void;
  onShift: (delta: number) => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
}

function Group({ title, icon, children }: { title: string; icon: CalIconName; children: React.ReactNode }) {
  const { theme } = useVinnoliAppearance();
  const [tone, badge] = icon === 'festival' || icon === 'sunrise' ? [theme.gold, theme.goldSoft] : icon === 'caution' ? [theme.rose, theme.roseSoft] : icon === 'time' ? [theme.green, theme.greenSoft] : [theme.accentBlue, theme.accentBlueSoft];
  return (
    <View style={[styles.group, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.row}>
        <View style={[styles.groupBadge, { backgroundColor: badge }]}><CalIcon name={icon} size={17} color={tone} /></View>
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: theme.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Fact({ label, value, detail, next }: { label: string; value: string; detail?: string; next?: string }) {
  const { theme } = useVinnoliAppearance();
  return <View style={[styles.fact, { backgroundColor: theme.bgSubtle }]}>
    <Text style={[styles.muted, { color: theme.textMuted }]}>{label}</Text>
    <Text style={[styles.value, { color: theme.textPrimary }]}>{value}</Text>
    {detail ? <Text style={[styles.muted, { color: theme.textMuted }]}>{detail}</Text> : null}
    {next ? <Text style={[styles.transition, { color: theme.accentBlue }]}>{next}</Text> : null}
  </View>;
}

function Time({ label, range }: { label: string; range: { start: string; end: string } }) {
  const { theme } = useVinnoliAppearance();
  return <View style={[styles.time, { borderTopColor: theme.border }]}>
    <Text style={[styles.timeLabel, { color: theme.textMuted }]}>{label}</Text>
    <Text style={[styles.timeValue, { color: theme.textPrimary }]}>{range.start} – {range.end}</Text>
  </View>;
}

function TimingTable({ title, entries, initialOpen = false }: {
  title: string; entries: { label: string; start: string; end: string; quality: 'good' | 'neutral' | 'avoid' }[]; initialOpen?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const { theme, t } = useVinnoliAppearance();
  return <View style={[styles.timingTable, { borderColor: theme.border, backgroundColor: theme.bgSurface }]}>
    <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.timingToggle}>
      <View style={[styles.groupBadge, { backgroundColor: theme.accentBlueSoft }]}><CalIcon name="time" size={17} color={theme.accentBlue} /></View>
      <Text style={[styles.groupTitle, { color: theme.textPrimary }]}>{title}</Text>
      {open ? <ChevronUp size={18} color={theme.textMuted} /> : <ChevronDown size={18} color={theme.textMuted} />}
    </Pressable>
    {open ? <View style={styles.timingRows}>
      {entries.map((entry, index) => {
        const color = entry.quality === 'good' ? theme.green : entry.quality === 'avoid' ? theme.rose : theme.textMuted;
        return <View key={index} style={[styles.time, { borderTopColor: theme.border }]}>
          <View style={styles.timingName}>
            <Text style={[styles.value, { color: theme.textPrimary }]}>{entry.label}</Text>
            <Text style={[styles.muted, { color }]}>{entry.quality === 'good' ? t('சாதகம்', 'Favourable') : entry.quality === 'avoid' ? t('தவிர்க்க', 'Avoid') : t('நடுநிலை', 'Neutral')}</Text>
          </View>
          <Text style={[styles.timeValue, { color: theme.textPrimary }]}>{entry.start} – {entry.end}</Text>
        </View>;
      })}
    </View> : null}
  </View>;
}

function MarriageCard({ result, pending, onOpen }: {
  result: Props['marriage']; pending: boolean; onOpen: () => void;
}) {
  const { theme, t } = useVinnoliAppearance();
  const caution = result ? t(result.cautionTa[0] ?? '', result.cautionEn[0] ?? '') : '';
  const status = pending
    ? t('கணக்கிடப்படுகிறது…', 'Checking…')
    : !result
      ? t('முடிவு கிடைக்கவில்லை', 'Could not check this date')
      : result.favourable
        ? t('பொதுவாக உகந்த நாள்', 'Generally favourable day')
        : t('இந்த நாளைச் செயலி பரிந்துரைக்கவில்லை', 'Not recommended by the app’s rules');
  return (
    <View style={[styles.marriage, { backgroundColor: theme.goldSoft, borderColor: theme.border }]}>
      <View style={styles.row}>
        <View style={[styles.groupBadge, { backgroundColor: theme.bgSurface }]}><HeartHandshake size={18} color={theme.gold} /></View>
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: theme.textPrimary }]}>{t('பொது திருமண முகூர்த்தம்', 'General Marriage Muhurtham')}</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.marriageStatus, { color: theme.textPrimary }]}>{status}</Text>
      {caution ? <Text style={[styles.muted, { color: theme.textPrimary }]}>{caution}</Text> : null}
      <Text style={[styles.muted, { color: theme.textMuted }]}>{t('இது தேர்ந்தெடுத்த இடத்திற்கான பொதுக் கணிப்பு; தனிப்பட்ட ஜாதகப் பொருத்தம் அல்ல.', 'General timing for the selected location, not a personal chart match.')}</Text>
      <Pressable onPress={onOpen} accessibilityRole="button" style={styles.finderLink}>
        <Text style={[styles.finderLabel, { color: theme.accentBlue }]}>{t('முகூர்த்த நாள் தேடல்', 'Open Muhurtham Finder')}</Text>
        <ChevronRight size={15} color={theme.accentBlue} />
      </Pressable>
    </View>
  );
}

export function DaySheet({ visible, onClose, day, details, detailsFailed, onRetryDetails, marriage, marriagePending, onOpenMuhurtham, onShift, previousDisabled, nextDisabled }: Props) {
  const { lang, theme, t, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 350 || fontScale > 1.25;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { panchangam: p, extras, chandraAlert, holidays, meta, dateStr } = day;
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [dateStr]);
  const localDate = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(dateStr + 'T00:00:00Z'));
  const share = () => Share.share({ message: dayShareText(p, extras, {
    lang, place: location.label, special: holidays[0] ? t(holidays[0].nameTa ?? holidays[0].name, holidays[0].name) : meta ? t(meta.nameTa, meta.nameEn) : undefined,
  }) }).catch(() => {});
  const until = (value?: string) => {
    if (!value) return undefined;
    const nextDay = value.endsWith(' (+1)');
    const time = nextDay ? value.slice(0, -5) : value;
    return nextDay ? t('மறுநாள் ' + time + ' வரை', 'Until ' + time + ' next day') : t(time + ' வரை', 'Until ' + time);
  };
  const nextLabel = (element?: { nextTa: string; nextEn: string }) => element ? t('அடுத்து: ' + element.nextTa, 'Next: ' + element.nextEn) : undefined;
  const gowriEntries = (slots: GowriSlot[]) => slots.map((slot) => ({ label: t(slot.nameTa, slot.nameEn), start: slot.startTime, end: slot.endTime, quality: slot.quality }));
  const horaiEntries = (slots: HoraiSlot[]) => slots.map((slot) => ({ label: t(slot.lordTa, slot.lordEn), start: slot.startTime, end: slot.endTime, quality: slot.quality }));
  const factRow = [styles.facts, stacked && styles.factsStacked];
  const primaryHoliday = holidays[0];
  const highlight: { icon: CalIconName; label: string } | null = primaryHoliday
    ? { icon: primaryHoliday.kind === 'public' ? 'holiday' : 'festival', label: t(primaryHoliday.nameTa ?? primaryHoliday.name, primaryHoliday.name) }
    : meta && extras.vratamType
      ? { icon: VRATAM_ICON[extras.vratamType as VratamType], label: t(meta.nameTa, meta.nameEn) }
      : chandraAlert
        ? { icon: 'caution', label: t('சந்திராஷ்டமம்', 'Chandrashtamam') }
        : null;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('நாள் விவரங்களை மூடு', 'Close day details')} />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: theme.bgCanvas, paddingBottom: insets.bottom }]}>
          <LinearGradient colors={skyColors(p.vara.lord)} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.header}>
            <SkyCardBackground planet={p.vara.lord} />
            <View style={styles.row}>
              <Pressable onPress={() => onShift(-1)} disabled={previousDisabled} accessibilityState={{ disabled: previousDisabled }} accessibilityRole="button" accessibilityLabel={t('முந்தைய நாள்', 'Previous day')} style={[styles.button, previousDisabled && styles.disabled]}><ChevronLeft size={19} color="#FFF" /></Pressable>
              <Pressable onPress={() => onShift(1)} disabled={nextDisabled} accessibilityState={{ disabled: nextDisabled }} accessibilityRole="button" accessibilityLabel={t('அடுத்த நாள்', 'Next day')} style={[styles.button, nextDisabled && styles.disabled]}><ChevronRight size={19} color="#FFF" /></Pressable>
              <View style={styles.fill} />
              <Pressable onPress={share} accessibilityRole="button" accessibilityLabel={t('பகிர்', 'Share')} style={styles.button}><Share2 size={18} color="#FDE68A" /></Pressable>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')} style={styles.button}><X size={19} color="#FFF" /></Pressable>
            </View>
            <View style={styles.place}>
              <MapPin size={13} color="#FDE68A" />
              <Text style={styles.placeLabel}>{location.label.split(',')[0]}</Text>
            </View>
            <Text accessibilityRole="header" style={styles.title}>{localDate}</Text>
            <Text style={styles.subtitle}>{t(extras.tamilMonthTa, extras.tamilMonthEn)} {extras.tamilDay} · {t(extras.tamilYearTa, extras.tamilYearEn)}</Text>
            {highlight ? <View style={styles.highlight}>
              <CalIcon name={highlight.icon} size={15} color="#FDE68A" />
              <Text style={styles.highlightText} numberOfLines={2}>{highlight.label}</Text>
            </View> : null}
          </LinearGradient>
          <ScrollView ref={scrollRef} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <ReminderButton key={dateStr + location.timezone} id={`calendar-${dateStr}-${location.timezone}`}
              at={localDateTimeToUtc(dateStr, '09:00', location.timezone).getTime()}
              title={`${highlight?.label ?? t('நாட்காட்டி நினைவூட்டல்', 'Calendar reminder')} · ${localDate}`}
              label={t('காலை 9 மணிக்கு நினைவூட்டு', 'Remind me at 9 AM local time')} />
            <Group title={t('தமிழ் பஞ்சாங்கம்', 'Tamil Panchangam')} icon="day">
              <View style={factRow}>
                <Fact label={t('திதி', 'Tithi')} value={t(p.tithi.ta, p.tithi.en)} detail={until(details?.tithiEnd.until)} next={nextLabel(details?.tithiEnd)} />
                <Fact label={t('நட்சத்திரம்', 'Nakshatra')} value={t(p.nakshatra.ta, p.nakshatra.en)} detail={until(details?.nakshatraEnd.until)} next={nextLabel(details?.nakshatraEnd)} />
              </View>
              <View style={factRow}>
                <Fact label={t('யோகம்', 'Yogam')} value={t(p.yoga.ta, p.yoga.en)} detail={until(details?.yogaEnd.until)} next={nextLabel(details?.yogaEnd)} />
                <Fact label={t('கரணம்', 'Karanam')} value={t(p.karana.ta, p.karana.en)} detail={until(details?.karanaEnd.until)} next={nextLabel(details?.karanaEnd)} />
              </View>
              <View style={factRow}>
                <Fact label={t('கிழமை', 'Weekday')} value={t(p.vara.ta, p.vara.en)} />
                <Fact label={t('பட்சம்', 'Lunar fortnight')} value={t(p.tithi.pakshaTa, p.tithi.pakshaEn)} />
              </View>
              <Text accessibilityLiveRegion="polite" style={[styles.muted, { color: theme.textMuted }]}>
                {detailsFailed
                  ? t('மாற்ற நேரங்கள் கிடைக்கவில்லை.', 'Transition times unavailable.')
                  : details
                    ? t('சூரிய உதயத்தில் உள்ள விவரங்கள்.', 'Values at local sunrise.')
                    : t('மாற்ற நேரங்கள் கணக்கிடப்படுகின்றன…', 'Calculating transition times…')}
              </Text>
              {detailsFailed ? (
                <Pressable onPress={onRetryDetails} accessibilityRole="button" style={[styles.retry, { backgroundColor: theme.accentBlueSoft }]}>
                  <Text style={[styles.retryText, { color: theme.accentBlue }]}>{t('மீண்டும் முயற்சி', 'Retry details')}</Text>
                </Pressable>
              ) : null}
            </Group>
            {holidays.length || meta || chandraAlert ? (
              <Group title={t('நாள் குறிப்புகள்', 'Day highlights')} icon="festival">
                {holidays.map((h) => (
                  <View key={h.name} style={styles.row}>
                    <CalIcon name={h.kind === 'public' ? 'holiday' : 'festival'} size={15} color={h.kind === 'public' ? theme.accentBlue : theme.gold} />
                    <Text style={[styles.event, { color: theme.textPrimary }]}>{t(h.nameTa ?? h.name, h.name)}{h.kind === 'public' ? t(' · தமிழ்நாடு விடுமுறை', ' · Tamil Nadu holiday') : ''}</Text>
                  </View>
                ))}
                {meta && extras.vratamType ? <View style={styles.row}>
                  <CalIcon name={VRATAM_ICON[extras.vratamType as VratamType]} size={15} color={theme.gold} />
                  <Text style={[styles.event, { color: theme.textPrimary }]}>{t(meta.nameTa, meta.nameEn)}</Text>
                </View> : null}
                {chandraAlert ? <View style={styles.row}>
                  <CalIcon name="caution" size={15} color={theme.rose} />
                  <Text style={[styles.event, { color: theme.textPrimary }]}>{t('உங்கள் ராசிக்குச் சந்திராஷ்டமம்', 'Chandrashtamam for your rasi')}</Text>
                </View> : null}
              </Group>
            ) : null}
            <Group title={t('நல்ல நேரங்கள்', 'Auspicious times')} icon="time">
              <Time label={t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurtham')} range={p.abhijit} />
              {details ? <Time label={t('பிரம்ம முகூர்த்தம்', 'Brahma Muhurtham')} range={details.brahma} /> : null}
            </Group>
            <Group title={t('தவிர்க்கும் நேரங்கள்', 'Times to avoid')} icon="caution">
              <Time label={t('ராகு காலம்', 'Rahu Kalam')} range={p.rahuKalam} />
              <Time label={t('எமகண்டம்', 'Yamagandam')} range={p.yamagandam} />
              <Time label={t('குளிகை', 'Kuligai')} range={p.kuligai} />
            </Group>
            <MarriageCard result={marriage} pending={marriagePending} onOpen={onOpenMuhurtham} />
            <Group title={t('சூரியன் மற்றும் சந்திரன்', 'Sun and Moon')} icon="sunrise">
              <View style={factRow}>
                <Fact label={t('சூரிய உதயம்', 'Sunrise')} value={p.sunrise} />
                <Fact label={t('சூரிய மறைவு', 'Sunset')} value={details?.sunset ?? p.sunset} />
              </View>
              {details ? <View style={factRow}>
                <Fact label={t('சந்திர உதயம்', 'Moonrise')} value={details.moonrise ?? '—'} />
                <Fact label={t('சந்திர மறைவு', 'Moonset')} value={details.moonset ?? '—'} />
              </View> : null}
              {details ? <View style={factRow}>
                <Fact label={t('பகல் நீளம்', 'Day length')} value={details.dayLength} />
                <Fact label={t('சந்திர ராசி', 'Moon sign')} value={t(details.moonRasi.ta, details.moonRasi.en)} />
              </View> : null}
            </Group>
            <Group title={t('தமிழ் காலக் கணக்கு', 'Tamil calendar context')} icon="day">
              <View style={factRow}>
                <Fact label={t('பருவம்', 'Season')} value={t(extras.rituTa, extras.rituEn)} />
                <Fact label={t('அயனம்', 'Ayana')} value={t(extras.ayanaTa, extras.ayanaEn)} />
              </View>
            </Group>
            <View style={styles.moreHeading}>
              <Text accessibilityRole="header" style={[styles.groupTitle, { color: theme.textPrimary }]}>{t('கூடுதல் நேர அட்டவணைகள்', 'Detailed time tables')}</Text>
              <Text style={[styles.muted, { color: theme.textMuted }]}>{t('இரவு நேரங்கள் மறுநாள் உதயம் வரை.', 'Night tables continue until the next sunrise.')}</Text>
            </View>
            <TimingTable key={dateStr + '-day'} title={t('கௌரி நல்ல நேரம் · பகல்', 'Gowri · Day')} entries={gowriEntries(p.gowriNallaNeram)} />
            <TimingTable key={dateStr + '-night'} title={t('கௌரி நல்ல நேரம் · இரவு', 'Gowri · Night')} entries={gowriEntries(p.gowriNight)} />
            <TimingTable key={dateStr + '-hora-day'} title={t('ஓரை · பகல்', 'Horai · Day')} entries={horaiEntries(p.horai.filter((slot) => slot.isDay))} />
            <TimingTable key={dateStr + '-hora-night'} title={t('ஓரை · இரவு', 'Horai · Night')} entries={horaiEntries(p.horai.filter((slot) => !slot.isDay))} />
            <Text style={[styles.muted, { color: theme.textMuted }]}>{t('நேரங்கள் தேர்ந்தெடுத்த இடத்திற்கானவை. வழக்கங்கள் மாறலாம்.', 'Times use the selected location. Observance conventions may vary.')}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '92%', overflow: 'hidden' },
  header: { paddingVertical: 15, paddingHorizontal: 17, gap: 4, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fill: { flex: 1 },
  button: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  disabled: { opacity: 0.4 },
  place: { flexDirection: 'row', gap: 5, alignItems: 'center', marginTop: 5 },
  placeLabel: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  title: { color: '#FFF', fontSize: 23, fontWeight: '800', marginTop: 4 },
  subtitle: { color: '#FDE68A', fontSize: 13, fontWeight: '700' },
  highlight: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: 6, marginTop: 3, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.24)' },
  highlightText: { flexShrink: 1, color: '#FFF', fontSize: 12, fontWeight: '800' },
  body: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 20, gap: 10 },
  group: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 19, padding: 12, gap: 9 },
  groupBadge: { width: 33, height: 33, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  marriage: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 19, padding: 12, gap: 6 },
  marriageStatus: { fontSize: 15, fontWeight: '800' },
  finderLink: { minHeight: 44, alignItems: 'center', flexDirection: 'row', gap: 4 },
  finderLabel: { fontSize: 12, fontWeight: '800', flexShrink: 1 },
  groupTitle: { fontWeight: '800', fontSize: 15, flex: 1 },
  facts: { flexDirection: 'row', gap: 7 },
  factsStacked: { flexDirection: 'column' },
  fact: { flex: 1, minWidth: 0, borderRadius: 12, padding: 8, gap: 3 },
  muted: { fontSize: 11.5, fontWeight: '600' },
  value: { fontSize: 13, fontWeight: '800' },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12 },
  retryText: { fontSize: 13, fontWeight: '800' },
  event: { flex: 1, fontSize: 13, fontWeight: '700' },
  time: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  timeLabel: { flex: 1, fontSize: 12, fontWeight: '700' },
  timeValue: { flexShrink: 1, textAlign: 'right', fontSize: 13, fontWeight: '800' },
  transition: { fontSize: 11.5, fontWeight: '700' },
  moreHeading: { gap: 4, paddingTop: 5 },
  timingTable: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 19, overflow: 'hidden' },
  timingToggle: { minHeight: 56, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 9 },
  timingRows: { gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  timingName: { flex: 1, minWidth: 0, gap: 3 },
});
