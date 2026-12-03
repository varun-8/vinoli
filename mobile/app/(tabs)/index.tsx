import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Grid,
  HeartHandshake,
  Layers,
  Moon,
  Plus,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
} from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../../src/context/AppContext';
import { MobileVedicChart } from '../../src/components/MobileVedicChart';
import { computePanchangam } from '../../src/vedic/panchangam';

export default function AppleHomeScreen() {
  const { lang, setLang, dark, toggleDark, theme, t, activeInput, chart, savedProfiles, selectProfile, deleteProfile } =
    useVinnoli();
  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  const d1 = chart.shodasavarga.find((v) => v.meta.code === 'D1')!;
  const d9 = chart.shodasavarga.find((v) => v.meta.code === 'D9')!;

  // Live Tamil Calendar & Panchangam for active profile's location today
  const todayPanchangam = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return computePanchangam(todayStr, activeInput.lat, activeInput.lng, activeInput.timezone);
  }, [activeInput.lat, activeInput.lng, activeInput.timezone]);

  const goodGowriSlots = todayPanchangam.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);
  const activeHorai = todayPanchangam.horai.find((h) => h.isCurrent) || todayPanchangam.horai[0];

  const featureTiles = [
    {
      titleTa: '16 வர்க்கம்',
      titleEn: '16 Vargas',
      subTa: 'D1–D60 கட்டங்கள்',
      subEn: 'D1–D60 Charts',
      icon: Grid,
      color: theme.accentBlue,
      route: '/(tabs)/varga' as const,
    },
    {
      titleTa: '10 பொருத்தம்',
      titleEn: '10-Porutham',
      subTa: 'திருமண ஆய்வு',
      subEn: 'Marriage Match',
      icon: HeartHandshake,
      color: theme.rose,
      route: '/(tabs)/porutham' as const,
    },
    {
      titleTa: 'பஞ்சாங்கம்',
      titleEn: 'Almanac',
      subTa: '24 ஹோரை & கோசாரம்',
      subEn: 'Horai & Transits',
      icon: Calendar,
      color: theme.amber,
      route: '/(tabs)/panchangam' as const,
    },
    {
      titleTa: 'புதிய ஜாதகம்',
      titleEn: 'Save Chart',
      subTa: 'குடும்ப உறுப்பினர்',
      subEn: 'Family Profiles',
      icon: Plus,
      color: theme.green,
      route: '/(tabs)/newchart' as const,
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: isCompact ? 14 : 18 }]}>
        {/* iOS Top Navigation & Large Title */}
        <View style={styles.topRow}>
          <View style={styles.brandBadgeRow}>
            <Image source={require('../../assets/images/vinnoli-icon.jpg')} style={styles.appIcon} />
            <Text style={[styles.brandEyebrow, { color: theme.textMuted }]}>
              {t('திருக்கணிதம் · LAHIRI', 'THIRUKANITHAM · LAHIRI')}
            </Text>
          </View>
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => setLang(lang === 'ta' ? 'en' : 'ta')}
              style={[styles.iosPillBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
            >
              <Text style={[styles.iosPillText, { color: theme.accentBlue }]}>
                {lang === 'ta' ? 'EN' : 'தமிழ்'}
              </Text>
            </Pressable>
            <Pressable
              onPress={toggleDark}
              style={[styles.iosCircleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
            >
              {dark ? <Sun size={15} color={theme.amber} /> : <Moon size={15} color={theme.indigo} />}
            </Pressable>
          </View>
        </View>

        <Text style={[styles.largeTitle, { color: theme.textPrimary, fontSize: isCompact ? 28 : 32 }]}>
          {t('விண்ணொளி', 'Vinnoli')}
        </Text>

        {/* Saved Family Profiles Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.profileStrip}>
          {savedProfiles.map((prof) => {
            const active = prof.id === activeInput.id;
            const relLabel = RELATION_LABELS[prof.relation] || RELATION_LABELS.other;
            return (
              <Pressable
                key={prof.id}
                onPress={() => selectProfile(prof)}
                style={[
                  styles.profileChip,
                  {
                    backgroundColor: active ? theme.accentBlue : theme.bgSurface,
                    borderColor: active ? theme.accentBlue : theme.border,
                  },
                ]}
              >
                <Text style={[styles.profileChipText, { color: active ? '#FFF' : theme.textPrimary }]}>
                  {prof.name} · {lang === 'ta' ? relLabel.ta.split(' ')[0] : relLabel.en}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => router.push('/(tabs)/newchart')}
            style={[styles.profileChip, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}
          >
            <Text style={[styles.profileChipText, { color: theme.accentBlue }]}>
              + {t('சேர்', 'Add')}
            </Text>
          </Pressable>
        </ScrollView>

        {/* ALL FEATURES APPLE BENTO GRID */}
        <Text style={[styles.iosSectionHeader, { color: theme.textMuted }]}>
          {t('அனைத்து வசதிகள்', 'ALL FEATURES')}
        </Text>
        <View style={styles.bentoGrid}>
          {featureTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Pressable
                key={tile.titleEn}
                onPress={() => router.push(tile.route)}
                style={({ pressed }) => [
                  styles.bentoCard,
                  {
                    backgroundColor: theme.bgSurface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={styles.bentoTop}>
                  <View style={[styles.sfBadge, { backgroundColor: tile.color }]}>
                    <Icon size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </View>
                  <ChevronRight size={15} color={theme.textMuted} />
                </View>
                <Text style={[styles.bentoTitle, { color: theme.textPrimary }]}>
                  {t(tile.titleTa, tile.titleEn)}
                </Text>
                <Text style={[styles.bentoSub, { color: theme.textMuted }]}>
                  {t(tile.subTa, tile.subEn)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* TODAY'S TAMIL CALENDAR & PANCHANGAM SECTION */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.iosSectionHeader, { color: theme.textMuted }]}>
            {t('இன்றைய தமிழ் பஞ்சாங்கம் & நேரம்', "TODAY'S TAMIL CALENDAR")}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/panchangam')}>
            <Text style={{ color: theme.accentBlue, fontSize: 12, fontWeight: '600' }}>
              {t('முழு விபரம் →', 'See All →')}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.iosGroupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          {/* Day & Sunrise / Sunset Header */}
          <View style={[styles.calHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.sfBadge, { backgroundColor: theme.amber }]}>
                <Calendar size={16} color="#FFF" strokeWidth={2.2} />
              </View>
              <View>
                <Text style={[styles.calDayTitle, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? todayPanchangam.vara.ta : todayPanchangam.vara.en} · {todayPanchangam.dateStr}
                </Text>
                <Text style={[styles.calSub, { color: theme.textMuted }]}>
                  {lang === 'ta' ? todayPanchangam.tithi.pakshaTa : todayPanchangam.tithi.pakshaEn}
                </Text>
              </View>
            </View>
            <View style={styles.sunTimes}>
              <View style={styles.sunItem}>
                <Sunrise size={13} color={theme.amber} />
                <Text style={[styles.sunText, { color: theme.textPrimary }]}>{todayPanchangam.sunrise}</Text>
              </View>
              <View style={styles.sunItem}>
                <Sunset size={13} color={theme.indigo} />
                <Text style={[styles.sunText, { color: theme.textMuted }]}>{todayPanchangam.sunset}</Text>
              </View>
            </View>
          </View>

          {/* 5 Limbs: Thithi, Natchathiram, Yogam, Karanam, Surya Udayam */}
          {[
            { icon: Moon, color: theme.indigo, label: t('திதி (Thithi)', 'Thithi'), val: lang === 'ta' ? todayPanchangam.tithi.ta : todayPanchangam.tithi.en },
            { icon: Star, color: theme.accentBlue, label: t('நட்சத்திரம் (Natchathiram)', 'Natchathiram'), val: lang === 'ta' ? todayPanchangam.nakshatra.ta : todayPanchangam.nakshatra.en },
            { icon: Sparkles, color: theme.green, label: t('யோகம் (Yogam)', 'Yogam'), val: lang === 'ta' ? todayPanchangam.yoga.ta : todayPanchangam.yoga.en },
            { icon: Compass, color: theme.amber, label: t('கரணம் (Karanam)', 'Karanam'), val: lang === 'ta' ? todayPanchangam.karana.ta : todayPanchangam.karana.en },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <View key={row.label} style={[styles.iosRow, { borderBottomColor: theme.border }]}>
                <View style={styles.iosRowLeft}>
                  <Icon size={16} color={row.color} strokeWidth={2} />
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{row.label}</Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>{row.val}</Text>
              </View>
            );
          })}

          {/* Good Times (நல்ல நேரம்) */}
          <View style={[styles.iosRow, { borderBottomColor: theme.border, backgroundColor: theme.greenSoft + '55' }]}>
            <View style={styles.iosRowLeft}>
              <CheckCircle2 size={16} color={theme.green} strokeWidth={2.2} />
              <Text style={[styles.iosRowLabel, { color: theme.green, fontWeight: '700' }]}>
                {t('நல்ல நேரம் (Gowri)', 'Good Time (Nalla Neram)')}
              </Text>
            </View>
            <Text style={[styles.iosRowVal, { color: theme.green }]}>
              {goodGowriSlots.map((s) => `${s.startTime}–${s.endTime}`).join(', ')}
            </Text>
          </View>

          <View style={[styles.iosRow, { borderBottomColor: theme.border }]}>
            <View style={styles.iosRowLeft}>
              <Clock size={16} color={theme.accentBlue} strokeWidth={2} />
              <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>
                {t('அபிஜித் / நடப்பு ஹோரை', 'Abhijit / Active Horai')}
              </Text>
            </View>
            <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
              {todayPanchangam.abhijit.start} · {lang === 'ta' ? activeHorai.lordTa : activeHorai.lordEn}
            </Text>
          </View>

          {/* Bad Times (ராகு காலம் / எமகண்டம் / குளிகை) */}
          <View style={[styles.iosRow, { borderBottomColor: theme.border, backgroundColor: theme.roseSoft + '55' }]}>
            <View style={styles.iosRowLeft}>
              <AlertTriangle size={16} color={theme.rose} strokeWidth={2.2} />
              <Text style={[styles.iosRowLabel, { color: theme.rose, fontWeight: '700' }]}>
                {t('ராகு காலம் (Avoid)', 'Rahu Kalam (Avoid)')}
              </Text>
            </View>
            <Text style={[styles.iosRowVal, { color: theme.rose }]}>
              {todayPanchangam.rahuKalam.start} – {todayPanchangam.rahuKalam.end}
            </Text>
          </View>

          <View style={[styles.iosRow, { borderBottomColor: theme.border }]}>
            <View style={styles.iosRowLeft}>
              <AlertCircle size={16} color={theme.amber} strokeWidth={2} />
              <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>
                {t('எமகண்டம் · குளிகை', 'Yamagandam · Kuligai')}
              </Text>
            </View>
            <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
              {todayPanchangam.yamagandam.start} · {todayPanchangam.kuligai.start}
            </Text>
          </View>
        </View>

        {/* ACTIVE NATIVE JATHAGAM SUMMARY */}
        <Text style={[styles.iosSectionHeader, { color: theme.textMuted }]}>
          {t('தற்போதைய ஜாதகம்', 'ACTIVE BIRTH CHART')}
        </Text>
        <View style={[styles.iosGroupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border, padding: 16 }]}>
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.nativeName, { color: theme.textPrimary }]}>{chart.input.name}</Text>
              <Text style={[styles.metaLine, { color: theme.textMuted }]}>
                {chart.input.date} · {chart.input.time} · {chart.input.place}
              </Text>
            </View>
            <View style={styles.savedRow}>
              <BookmarkCheck size={15} color={theme.green} />
              {savedProfiles.length > 1 && (
                <Pressable onPress={() => deleteProfile(activeInput.id)} style={{ marginLeft: 10 }}>
                  <Trash2 size={15} color={theme.rose} />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: theme.accentBlueSoft }]}>
              <Text style={[styles.statLabel, { color: theme.accentBlue }]}>{t('லக்னம்', 'LAGNA')}</Text>
              <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                {chart.ascendant.symbol} {lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en}
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.bgSubtle }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>{t('ராசி', 'MOON SIGN')}</Text>
              <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                {chart.moonSign.symbol} {lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en}
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.bgSubtle }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>{t('நட்சத்திரம்', 'NAKSHATRA')}</Text>
              <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                {lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en} ({chart.nakshatra.pada})
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.bgSubtle }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>{t('நடப்பு தசை', 'DASHA')}</Text>
              <Text style={[styles.statVal, { color: theme.accentBlue }]}>
                {lang === 'ta'
                  ? `${chart.dasha.currentMahadasha.lordTa} · ${chart.dasha.currentBhukti.lordTa}`
                  : `${chart.dasha.currentMahadasha.lordEn} · ${chart.dasha.currentBhukti.lordEn}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Tarabala & Shani Transit */}
        <View style={[styles.iosGroupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={[styles.iosRow, { borderBottomColor: theme.border }]}>
            <View style={styles.iosRowLeft}>
              <Sparkles size={16} color={chart.tarabalaToday.auspicious ? theme.green : theme.amber} />
              <View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.tarabalaToday.nameTa : chart.tarabalaToday.nameEn}
                </Text>
                <Text style={[styles.calSub, { color: theme.textMuted }]}>
                  {lang === 'ta' ? chart.tarabalaToday.descriptionTa : chart.tarabalaToday.descriptionEn}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.iosRow}>
            <View style={styles.iosRowLeft}>
              <ShieldAlert size={16} color={chart.shaniPhase.active ? theme.rose : theme.green} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.shaniPhase.titleTa : chart.shaniPhase.titleEn}
                </Text>
                <Text style={[styles.calSub, { color: theme.textMuted }]}>
                  {lang === 'ta' ? chart.shaniPhase.noteTa : chart.shaniPhase.noteEn}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Rasi & Navamsa Charts */}
        <View style={styles.toggleRow}>
          <Text style={[styles.iosSectionHeader, { color: theme.textMuted }]}>
            {t('ராசி & நவாம்ச கட்டம்', 'RASI & NAVAMSA')}
          </Text>
          <View style={[styles.segWrap, { backgroundColor: theme.bgSubtle }]}>
            <Pressable
              onPress={() => setStyleMode('south')}
              style={[styles.segBtn, styleMode === 'south' && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.segText, { color: theme.textPrimary }]}>{t('தென்னிந்திய', 'South')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setStyleMode('north')}
              style={[styles.segBtn, styleMode === 'north' && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.segText, { color: theme.textPrimary }]}>{t('வடஇந்திய', 'North')}</Text>
            </Pressable>
          </View>
        </View>

        <MobileVedicChart
          title={t('ராசி கட்டம் (D1)', 'RASI (D1)')}
          subtitle={t('கிரகத்தைத் தட்டவும்', 'TAP GRAHA')}
          centerTitle={chart.input.name}
          centerSub={`${lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en} · ${
            lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en
          }`}
          lagnaSign={d1.lagnaSign}
          positions={d1.positions}
          placements={chart.placements}
          styleMode={styleMode}
        />

        <MobileVedicChart
          title={t('நவாம்சம் (D9)', 'NAVAMSA (D9)')}
          subtitle={t('திருமணம் & தர்மம்', 'MARRIAGE & DHARMA')}
          centerTitle={t('நவாம்சம்', 'Navamsa')}
          lagnaSign={d9.lagnaSign}
          positions={d9.positions}
          styleMode={styleMode}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingVertical: 10, gap: 14, paddingBottom: 100 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  appIcon: { width: 28, height: 28, borderRadius: 7 },
  brandEyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  actionsRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  iosPillBtn: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 },
  iosPillText: { fontSize: 12, fontWeight: '700' },
  iosCircleBtn: { borderWidth: 0.5, borderRadius: 99, width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  largeTitle: { fontWeight: '800', letterSpacing: -0.6, marginTop: -4 },
  profileStrip: { gap: 8, paddingVertical: 2 },
  profileChip: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 },
  profileChipText: { fontSize: 12, fontWeight: '600' },
  iosSectionHeader: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, marginTop: 4, paddingHorizontal: 2 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bentoCard: { width: '48.5%', borderRadius: 18, borderWidth: 0.5, padding: 14, gap: 6 },
  bentoTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  sfBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  bentoTitle: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  bentoSub: { fontSize: 11, fontWeight: '500' },
  iosGroupCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 0.5 },
  calDayTitle: { fontSize: 15, fontWeight: '700' },
  calSub: { fontSize: 11, marginTop: 2 },
  sunTimes: { alignItems: 'flex-end', gap: 3 },
  sunItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sunText: { fontSize: 11, fontWeight: '600' },
  iosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  iosRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  iosRowLabel: { fontSize: 13, fontWeight: '500' },
  iosRowVal: { fontSize: 13, fontWeight: '700', textAlign: 'right' },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  savedRow: { flexDirection: 'row', alignItems: 'center' },
  nativeName: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  metaLine: { fontSize: 12, marginTop: 3 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  statBox: { width: '48.5%', borderRadius: 12, padding: 11 },
  statLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  statVal: { fontSize: 13, fontWeight: '700', marginTop: 3 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  segWrap: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  segBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 7 },
  segText: { fontSize: 12, fontWeight: '600' },
});
