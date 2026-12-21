import { pageStyles } from '../../src/components/pageStyles';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../../src/components/jathagam/SkyCardBackground';
import { CalendarDays, ChevronDown, ChevronRight, CircleCheck, Clock, MapPin, Moon, Sparkles, Star, Sun, TriangleAlert, X } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeLiveTransits } from '../../src/vedic/chart';
import { DayDial, DialStatus } from '../../src/components/almanac/DayDial';
import { describeNow } from '../../src/vedic/nowStatus';
import { CalendarSwitch } from '../../src/components/calendar/CalendarSwitch';
import { Card, PressScale, Reveal, ScreenTitle, SectionLabel, Segmented, SheetGrabber } from '../../src/components/ui';

/** Decorative line icon; the adjacent text gives the meaning. */
function IconBadge({ icon: Icon, color, size = 36 }: { icon: typeof Moon; color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '22',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={Math.round(size * 0.52)} strokeWidth={1.8} color={color} />
    </View>
  );
}

export default function PanchangamScreen() {
  const { lang, theme, t, chart, location, openLocationPicker } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [viewMode, setViewMode] = useState<'panchangam' | 'horai' | 'transits'>('panchangam');
  const [gowriModalOpen, setGowriModalOpen] = useState(false);
  const [gowriPart, setGowriPart] = useState<'day' | 'night'>('day');
  const [dialStatus, setDialStatus] = useState<DialStatus | null>(null);

  const dateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [dayOffset]);

  const tamilExtras = useMemo(
    () => getTamilCalendarExtras(dateStr, location.lat, location.lng, location.timezone),
    [dateStr, location.lat, location.lng, location.timezone]
  );

  const panchangam = useMemo(
    () => computePanchangam(dateStr, location.lat, location.lng, location.timezone),
    [location.lat, location.lng, location.timezone, dateStr]
  );

  // Yesterday's panchangam: before sunrise the night Gowri slots still follow it.
  const prevDay = useMemo(() => {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return dayOffset === 0 ? computePanchangam(ds, location.lat, location.lng, location.timezone) : undefined;
  }, [dateStr, dayOffset, location.lat, location.lng, location.timezone]);

  const transits = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return computeLiveTransits(chart.moonSign.index, chart.ascendant.index, d, chart.input.ayanamsa ?? 'lahiri');
  }, [chart.moonSign.index, chart.ascendant.index, chart.input.ayanamsa, dayOffset]);

  const goodSlots = panchangam.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);
  const bottomPad = 64 + Math.max(insets.bottom, 12) + 28;
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const limbs: { icon: typeof Moon; color: string; label: string; val: string; sub?: string }[] = [
    {
      icon: Moon,
      color: theme.accentBlue,
      label: t('திதி', 'Thithi'),
      val: L(panchangam.tithi.ta, panchangam.tithi.en),
      sub: L(panchangam.tithi.pakshaTa, panchangam.tithi.pakshaEn),
    },
    {
      icon: Star,
      color: theme.indigo,
      label: t('நட்சத்திரம்', 'Natchathiram'),
      val: L(panchangam.nakshatra.ta, panchangam.nakshatra.en),
    },
    { icon: Sparkles, color: theme.gold, label: t('யோகம்', 'Yogam'), val: L(panchangam.yoga.ta, panchangam.yoga.en) },
    { icon: Moon, color: theme.green, label: t('கரணம்', 'Karanam'), val: L(panchangam.karana.ta, panchangam.karana.en) },
  ];

  const timeRows: { icon: typeof Moon; color: string; label: string; start: string; end: string; strong?: boolean }[] = [
    { icon: Sparkles, color: theme.accentBlue, label: t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurta'), start: panchangam.abhijit.start, end: panchangam.abhijit.end },
    { icon: Clock, color: theme.rose, label: t('ராகு காலம்', 'Rahu Kalam'), start: panchangam.rahuKalam.start, end: panchangam.rahuKalam.end, strong: true },
    { icon: Clock, color: theme.amber, label: t('எமகண்டம்', 'Yamagandam'), start: panchangam.yamagandam.start, end: panchangam.yamagandam.end },
    { icon: Clock, color: theme.indigo, label: t('குளிகை', 'Kuligai'), start: panchangam.kuligai.start, end: panchangam.kuligai.end },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <CalendarSwitch current="almanac" />
        <ScreenTitle
          title={t('தினசரி பஞ்சாங்கம்', 'Daily Almanac')}
          subtitle={t('ஐந்து உறுப்புகள், நேரங்கள் & கோசாரம்', 'Five limbs, timings & transits')}
        />

        <Reveal delay={40} style={{ gap: 10 }}>
          <Pressable
            onPress={openLocationPicker}
            style={[styles.locPill, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
          >
            <IconBadge icon={MapPin} color={theme.accentBlue} size={28} />
            <Text style={[styles.locText, { color: theme.textPrimary }]} numberOfLines={1}>
              {location.label}
            </Text>
            <ChevronDown size={14} color={theme.accentBlue} />
          </Pressable>
          <Segmented
            options={[
              { id: '0', label: t('இன்று', 'Today') },
              { id: '1', label: t('நாளை', 'Tomorrow') },
            ]}
            value={String(dayOffset) as '0' | '1'}
            onChange={(id) => setDayOffset(id === '0' ? 0 : 1)}
          />
        </Reveal>

        {/* Hero summary */}
        <Reveal key={`hero-${dayOffset}`} delay={80} distance={12}>
          <LinearGradient
            colors={skyColors('Mo')}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.hero}
          >
            <SkyCardBackground planet="Mo" />
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>
                  {L(panchangam.vara.ta, panchangam.vara.en)} · {dateStr.slice(8)}/{dateStr.slice(5, 7)}
                </Text>
                <Text style={styles.heroTitle}>
                  {L(tamilExtras.tamilMonthTa, tamilExtras.tamilMonthEn)} {tamilExtras.tamilDay}
                </Text>
                <Text style={styles.heroSub}>
                  {L(
                    `${tamilExtras.tamilYearTa} · ${tamilExtras.rituTa} · ${tamilExtras.ayanaTa}`,
                    `${tamilExtras.tamilYearEn} · ${tamilExtras.rituEn.split(' ')[0]} · ${tamilExtras.ayanaEn}`
                  )}
                </Text>
              </View>
              <View style={styles.heroIcon}>
                <Text style={{ fontSize: 24 }}>🌿</Text>
              </View>
            </View>
            <View style={styles.heroChips}>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>🌅 {panchangam.sunrise}</Text>
              </View>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>🌇 {panchangam.sunset}</Text>
              </View>
            </View>
          </LinearGradient>
        </Reveal>

        <Reveal delay={120}>
          <View style={styles.tabRow}>
            {([
              ['panchangam', t('பஞ்சாங்கம்', 'Almanac'), '🗓️'],
              ['horai', t('24 ஹோரை', '24 Horai'), '⏳'],
              ['transits', t('கோசாரம்', 'Transits'), '🪐'],
            ] as [typeof viewMode, string, string][]).map(([id, label, emo]) => {
              const on = viewMode === id;
              return (
                <PressScale
                  key={id}
                  onPress={() => setViewMode(id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.tabPill, { backgroundColor: on ? theme.accentBlue : theme.bgSurface, borderColor: on ? theme.accentBlue : theme.border }]}
                >
                  <Text style={{ fontSize: 14 }}>{emo}</Text>
                  <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 13, fontWeight: '800' }} numberOfLines={1}>
                    {label}
                  </Text>
                </PressScale>
              );
            })}
          </View>
        </Reveal>

        <Reveal key={`${viewMode}-${dayOffset}`} distance={12} duration={320} style={{ gap: 12 }}>
          {viewMode === 'panchangam' && (
            <>
              <Card style={styles.dialCard}>
                <View style={styles.dialHead}>
                  <Text style={[styles.dialTitle, { color: theme.textPrimary }]}>🕰️ {t('நாளின் வட்டம்', 'The day at a glance')}</Text>
                  <Text style={[styles.dialSub, { color: theme.textMuted }]}>{t('24 மணி நேரம்', '24 hours')}</Text>
                </View>
                <DayDial
                  key={dateStr}
                  p={panchangam}
                  prev={prevDay}
                  live={dayOffset === 0}
                  centerTop={`${L(tamilExtras.tamilMonthTa, tamilExtras.tamilMonthEn)} ${tamilExtras.tamilDay}`}
                  centerBottom={L(panchangam.tithi.ta, panchangam.tithi.en)}
                  onStatus={setDialStatus}
                />
                {dayOffset === 0 && dialStatus ? (
                  <View
                    style={[
                      styles.statusBar,
                      { backgroundColor: dialStatus.tone === 'good' ? theme.greenSoft : dialStatus.tone === 'avoid' ? theme.roseSoft : theme.bgSubtle },
                    ]}
                  >
                    <View style={[styles.statusDot, { backgroundColor: dialStatus.tone === 'good' ? theme.green : dialStatus.tone === 'avoid' ? theme.rose : theme.textMuted }]} />
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={[styles.statusText, { color: theme.textPrimary }]}>
                        {t('இப்போது', 'Now')} · {describeNow(dialStatus, lang).main}
                      </Text>
                      {describeNow(dialStatus, lang).next ? (
                        <Text style={[styles.statusNext, { color: theme.textMuted }]}>{describeNow(dialStatus, lang).next}</Text>
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </Card>

              <SectionLabel>{t('🌸 பஞ்சாங்க உறுப்புகள்', '🌸 FIVE LIMBS')}</SectionLabel>
              <View style={styles.grid}>
                {limbs.map((l) => (
                  <View key={l.label} style={styles.gridCell}>
                    <Card style={[styles.limbCard, { backgroundColor: l.color + '12', borderColor: l.color + '33' }]}>
                      <IconBadge icon={l.icon} color={l.color} />
                      <Text style={[styles.limbLabel, { color: theme.textMuted }]}>{l.label}</Text>
                      <Text style={[styles.limbVal, { color: theme.textPrimary }]}>{l.val}</Text>
                      {l.sub ? <Text style={[styles.limbSub, { color: l.color }]}>{l.sub}</Text> : null}
                    </Card>
                  </View>
                ))}
              </View>

              <SectionLabel>{t('⏰ சுப & அசுப நேரங்கள்', '⏰ AUSPICIOUS & INAUSPICIOUS')}</SectionLabel>
              <Card style={{ overflow: 'hidden' }}>
                <Pressable
                  onPress={() => setGowriModalOpen(true)}
                  style={({ pressed }) => [
                    styles.row,
                    { borderBottomColor: theme.border, backgroundColor: pressed ? theme.bgSubtle : 'transparent' },
                  ]}
                >
                  <IconBadge icon={CircleCheck} color={theme.green} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowLabel, { color: theme.green }]}>{t('கௌரி நல்ல நேரம்', 'Gowri Good Time')}</Text>
                    <Text style={[styles.rowTime, { color: theme.textPrimary }]}>
                      {goodSlots.map((s) => `${s.startTime} – ${s.endTime}`).join('   ·   ')}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={theme.textMuted} />
                </Pressable>
                {timeRows.map((r, i) => (
                  <View
                    key={r.label}
                    style={[
                      styles.row,
                      { borderBottomColor: theme.border, borderBottomWidth: i === timeRows.length - 1 ? 0 : StyleSheet.hairlineWidth },
                    ]}
                  >
                    <IconBadge icon={r.icon} color={r.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowLabel, { color: r.strong ? r.color : theme.textMuted }]}>{r.label}</Text>
                      <Text style={[styles.rowTime, { color: theme.textPrimary }]}>
                        {r.start} – {r.end}
                      </Text>
                    </View>
                  </View>
                ))}
              </Card>

              <SectionLabel>{t('📅 தமிழ் தேதி', '📅 TAMIL DATE')}</SectionLabel>
              <Card style={styles.row2}>
                <IconBadge icon={CalendarDays} color={theme.gold} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: theme.textMuted }]}>{t('மாதம் · தேதி', 'Month · Date')}</Text>
                  <Text style={[styles.rowTime, { color: theme.textPrimary }]}>
                    {L(tamilExtras.tamilMonthTa, tamilExtras.tamilMonthEn)} {tamilExtras.tamilDay}
                  </Text>
                </View>
                <Text style={{ fontSize: 18 }}>☀️</Text>
              </Card>
            </>
          )}

          {viewMode === 'horai' && (
            <Card style={{ overflow: 'hidden' }}>
              {panchangam.horai.map((h, idx) => {
                const tone = h.quality === 'good' ? theme.green : h.quality === 'avoid' ? theme.rose : theme.amber;
                const toneSoft = h.quality === 'good' ? theme.greenSoft : h.quality === 'avoid' ? theme.roseSoft : theme.amberSoft;
                return (
                  <View
                    key={h.index}
                    style={[
                      styles.row,
                      {
                        borderBottomColor: theme.border,
                        borderBottomWidth: idx === panchangam.horai.length - 1 ? 0 : StyleSheet.hairlineWidth,
                        backgroundColor: h.isCurrent ? theme.accentBlueSoft : 'transparent',
                      },
                    ]}
                  >
                    <IconBadge icon={h.isDay ? Sun : Moon} color={h.isCurrent ? theme.accentBlue : tone} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                        {lang === 'ta' ? `${h.lordTa} ஹோரை` : `${h.lordEn} Horai`}
                      </Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {h.isDay ? t('பகல்', 'Day') : t('இரவு', 'Night')} · {h.startTime} – {h.endTime}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: h.isCurrent ? theme.accentBlue : toneSoft }]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: h.isCurrent ? '#FFF' : tone }}>
                        {h.isCurrent
                          ? t('இப்போது', 'NOW')
                          : h.quality === 'good'
                            ? t('சுபம்', 'Good')
                            : h.quality === 'avoid'
                              ? t('கவனம்', 'Avoid')
                              : t('சமம்', 'Neutral')}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          )}

          {viewMode === 'transits' && (
            <Card style={{ overflow: 'hidden' }}>
              {transits.map((tr, idx) => {
                const tone = tr.status === 'Favourable' ? theme.green : tr.status === 'Challenging' ? theme.rose : theme.textMuted;
                const toneSoft = tr.status === 'Favourable' ? theme.greenSoft : tr.status === 'Challenging' ? theme.roseSoft : theme.bgSubtle;
                return (
                  <View
                    key={tr.id}
                    style={[
                      styles.row,
                      { borderBottomColor: theme.border, borderBottomWidth: idx === transits.length - 1 ? 0 : StyleSheet.hairlineWidth },
                    ]}
                  >
                    <View style={[styles.planet, { backgroundColor: tr.color + '22' }]}>
                      <Text style={{ color: tr.color, fontWeight: '800', fontSize: 12 }}>{tr.id}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                        {lang === 'ta' ? tr.ta : tr.en} {tr.retrograde && tr.id !== 'Ra' && tr.id !== 'Ke' ? '℞' : ''}
                      </Text>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                        {lang === 'ta' ? tr.signTa : tr.signEn} · {tr.degFormatted} · {lang === 'ta' ? tr.nakshatraTa : tr.nakshatraEn}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <View style={[styles.statusPill, { backgroundColor: toneSoft }]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: tone }}>{lang === 'ta' ? tr.statusTa : tr.status}</Text>
                      </View>
                      <Text style={{ fontSize: 10, color: theme.textMuted, fontWeight: '600' }}>
                        {t('சந்திரனிலிருந்து', 'From Moon')} H{tr.houseFromMoon}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          )}
        </Reveal>
      </ScrollView>

      {/* Gowri Detail Modal (day / night) */}
      <Modal visible={gowriModalOpen} transparent animationType="slide" onRequestClose={() => setGowriModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setGowriModalOpen(false)}>
          <Pressable
            style={[
              styles.modalSheet,
              { backgroundColor: theme.bgSurface, borderColor: theme.border, paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <SheetGrabber />
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>{t('கௌரி நல்ல நேரம்', 'Gowri Nalla Neram')}</Text>
              <Pressable onPress={() => setGowriModalOpen(false)} hitSlop={14} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
                <X size={22} color={theme.textMuted} />
              </Pressable>
            </View>
            <Segmented
              options={[
                { id: 'day', label: t('பகல்', 'Day') },
                { id: 'night', label: t('இரவு', 'Night') },
              ]}
              value={gowriPart}
              onChange={setGowriPart}
            />
            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <Reveal key={gowriPart} distance={8} duration={260}>
                {(gowriPart === 'day' ? panchangam.gowriNallaNeram : panchangam.gowriNight).map((slot) => {
                  const good = slot.quality === 'good';
                  return (
                    <View key={slot.index} style={[styles.row, { borderBottomColor: theme.border }]}>
                      <IconBadge icon={good ? CircleCheck : TriangleAlert} color={good ? theme.green : theme.rose} size={32} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                          {lang === 'ta' ? slot.nameTa : slot.nameEn}
                        </Text>
                        <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                          {slot.startTime} – {slot.endTime}
                        </Text>
                      </View>
                      <View style={[styles.statusPill, { backgroundColor: good ? theme.greenSoft : theme.roseSoft }]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: good ? theme.green : theme.rose }}>
                          {good ? t('நன்று', 'Good') : t('தவிர்', 'Avoid')}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </Reveal>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14 },
  locPill: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 8, paddingRight: 12 },
  locText: { fontSize: 13, fontWeight: '600', flex: 1 },
  hero: { borderRadius: 24, padding: 18, gap: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(207,224,255,0.3)' },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroEyebrow: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  heroTitle: { color: '#FFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.82)', fontSize: 13, fontWeight: '600', marginTop: 4, lineHeight: 19 },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  heroChips: { flexDirection: 'row', gap: 8 },
  heroChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  heroChipText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabPill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 99, paddingVertical: 10, paddingHorizontal: 8 },
  dialCard: { padding: 16, gap: 12, alignItems: 'stretch' },
  dialHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  dialTitle: { fontSize: 16, fontWeight: '800' },
  dialSub: { fontSize: 11.5, fontWeight: '700' },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  statusText: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  statusNext: { fontSize: 11.5, fontWeight: '600', lineHeight: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  gridCell: { width: '48.5%' },
  limbCard: { padding: 14, gap: 6, minHeight: 138 },
  limbLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  limbVal: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  limbSub: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  row2: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowLabel: { fontSize: 12, fontWeight: '700' },
  rowTime: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  rowTitle: { fontSize: 14, fontWeight: '800' },
  rowSub: { fontSize: 11.5, marginTop: 2, fontWeight: '500' },
  planet: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  statusPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 12 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800' },
});
