import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../jathagam/SkyCardBackground';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, Share2, X } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { dayShareText } from '../../vedic/shareToday';
import { CalIcon, CalIconName, VRATAM_ICON } from './CalIcon';
import { DayData, VratamType } from './meta';

interface Props {
  visible: boolean;
  onClose: () => void;
  day: DayData;
  onShift: (delta: number) => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
}

function Group({ title, icon, children }: { title: string; icon: CalIconName; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  const [tone, badge] = icon === 'festival' || icon === 'star' ? [theme.gold, theme.goldSoft] : icon === 'time' ? [theme.amber, theme.amberSoft] : [theme.accentBlue, theme.accentBlueSoft];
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

function Fact({ label, value, detail }: { label: string; value: string; detail?: string }) {
  const { theme } = useVinnoli();
  return <View style={[styles.fact, { backgroundColor: theme.bgSubtle }]}>
    <Text style={[styles.muted, { color: theme.textMuted }]}>{label}</Text>
    <Text style={[styles.value, { color: theme.textPrimary }]}>{value}</Text>
    {detail ? <Text style={[styles.muted, { color: theme.textMuted }]}>{detail}</Text> : null}
  </View>;
}

function Time({ label, range }: { label: string; range: { start: string; end: string } }) {
  const { theme } = useVinnoli();
  return <View style={[styles.time, { borderTopColor: theme.border }]}>
    <Text style={[styles.timeLabel, { color: theme.textMuted }]}>{label}</Text>
    <Text style={[styles.value, { color: theme.textPrimary }]}>{range.start} – {range.end}</Text>
  </View>;
}

export function DaySheet({ visible, onClose, day, onShift, previousDisabled, nextDisabled }: Props) {
  const { lang, theme, t, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [expanded, setExpanded] = useState(false);
  const { panchangam: p, extras, details, chandraAlert, holidays, meta, dateStr } = day;
  const localDate = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  }).format(new Date(dateStr + 'T00:00:00Z'));
  const share = () => Share.share({ message: dayShareText(p, extras, {
    lang, place: location.label, special: holidays[0] ? t(holidays[0].nameTa ?? holidays[0].name, holidays[0].name) : meta ? t(meta.nameTa, meta.nameEn) : undefined,
  }) }).catch(() => {});
  const close = () => { setExpanded(false); onClose(); };
  const until = (time: string) => t(time + ' வரை', 'Until ' + time);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={t('நாள் விவரங்களை மூடு', 'Close day details')} />
        <View style={[styles.sheet, { backgroundColor: theme.bgCanvas, paddingBottom: insets.bottom }]}>
          <LinearGradient colors={skyColors(p.vara.lord)} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.header}>
            <SkyCardBackground planet={p.vara.lord} />
            <View style={styles.row}>
              <Pressable onPress={() => onShift(-1)} disabled={previousDisabled} accessibilityState={{ disabled: previousDisabled }} accessibilityRole="button" accessibilityLabel={t('முந்தைய நாள்', 'Previous day')} style={[styles.button, previousDisabled && styles.disabled]}><ChevronLeft size={19} color="#FFF" /></Pressable>
              <Pressable onPress={() => onShift(1)} disabled={nextDisabled} accessibilityState={{ disabled: nextDisabled }} accessibilityRole="button" accessibilityLabel={t('அடுத்த நாள்', 'Next day')} style={[styles.button, nextDisabled && styles.disabled]}><ChevronRight size={19} color="#FFF" /></Pressable>
              <View style={styles.fill} />
              <Pressable onPress={share} accessibilityRole="button" accessibilityLabel={t('பகிர்', 'Share')} style={styles.button}><Share2 size={18} color="#FDE68A" /></Pressable>
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')} style={styles.button}><X size={19} color="#FFF" /></Pressable>
            </View>
            <Text accessibilityRole="header" style={styles.title}>{localDate}</Text>
            <Text style={styles.subtitle}>{t(extras.tamilMonthTa, extras.tamilMonthEn)} {extras.tamilDay} · {t(extras.tamilYearTa, extras.tamilYearEn)}</Text>
          </LinearGradient>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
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
            <Group title={t('பஞ்சாங்கம்', 'Panchangam')} icon="day">
              <View style={styles.facts}>
                <Fact label={t('திதி', 'Tithi')} value={t(p.tithi.ta, p.tithi.en)} detail={until(details.tithiEnd.until)} />
                <Fact label={t('நட்சத்திரம்', 'Nakshatra')} value={t(p.nakshatra.ta, p.nakshatra.en)} detail={until(details.nakshatraEnd.until)} />
              </View>
              <View style={styles.facts}>
                <Fact label={t('சூரிய உதயம்', 'Sunrise')} value={p.sunrise} />
                <Fact label={t('சூரிய மறைவு', 'Sunset')} value={details.sunset} />
              </View>
            </Group>
            <Group title={t('முக்கிய நேரங்கள்', 'Key times')} icon="time">
              <Time label={t('ராகு காலம்', 'Rahu Kalam')} range={p.rahuKalam} />
              <Time label={t('எமகண்டம்', 'Yamagandam')} range={p.yamagandam} />
              <Time label={t('குளிகை', 'Kuligai')} range={p.kuligai} />
              <Time label={t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurtham')} range={p.abhijit} />
            </Group>
            <Pressable onPress={() => setExpanded((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded }} style={[styles.more, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <Text style={[styles.moreText, { color: theme.accentBlue }]}>{expanded ? t('குறைவாகக் காட்டு', 'Show less') : t('மேலும் பஞ்சாங்க விவரங்கள்', 'More Panchangam details')}</Text>
              <ChevronDown size={18} color={theme.accentBlue} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
            </Pressable>
            {expanded ? <Group title={t('மேலும் விவரங்கள்', 'Additional details')} icon="star">
              <View style={styles.facts}>
                <Fact label={t('யோகம்', 'Yogam')} value={t(p.yoga.ta, p.yoga.en)} detail={until(details.yogaEnd.until)} />
                <Fact label={t('கரணம்', 'Karanam')} value={t(p.karana.ta, p.karana.en)} detail={until(details.karanaEnd.until)} />
              </View>
              <View style={styles.facts}>
                <Fact label={t('சந்திர உதயம்', 'Moonrise')} value={details.moonrise ?? '—'} />
                <Fact label={t('சந்திர மறைவு', 'Moonset')} value={details.moonset ?? '—'} />
              </View>
              <Time label={t('பிரம்ம முகூர்த்தம்', 'Brahma Muhurtham')} range={details.brahma} />
            </Group> : null}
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
  title: { color: '#FFF', fontSize: 23, fontWeight: '800', marginTop: 4 },
  subtitle: { color: '#FDE68A', fontSize: 13, fontWeight: '700' },
  body: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 20, gap: 10 },
  group: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 19, padding: 12, gap: 9 },
  groupBadge: { width: 33, height: 33, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  groupTitle: { fontWeight: '800', fontSize: 15, flex: 1 },
  facts: { flexDirection: 'row', gap: 7 },
  fact: { flex: 1, minWidth: 0, borderRadius: 12, padding: 8, gap: 3 },
  muted: { fontSize: 11.5, fontWeight: '600' },
  value: { fontSize: 13, fontWeight: '800' },
  event: { flex: 1, fontSize: 13, fontWeight: '700' },
  time: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  timeLabel: { flex: 1, fontSize: 12, fontWeight: '700' },
  more: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 15, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  moreText: { flex: 1, fontSize: 13, fontWeight: '800' },
});
