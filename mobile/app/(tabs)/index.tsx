import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Grid,
  HeartHandshake,
  Landmark,
  Layers,
  Moon,
  Plus,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../../src/context/AppContext';
import { computePanchangam } from '../../src/vedic/panchangam';
import { computePersonalDailyInsight } from '../../src/vedic/remedies';

interface FeatureRowItem {
  titleTa: string;
  titleEn: string;
  subTa: string;
  subEn: string;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  route: '/charts' | '/(tabs)/varga' | '/(tabs)/calendar' | '/(tabs)/panchangam' | '/(tabs)/porutham' | '/temples' | '/canvas' | '/newchart';
}

export default function CleanHomeScreen() {
  const {
    viewMode,
    setViewMode,
    lang,
    setLang,
    dark,
    toggleDark,
    theme,
    t,
    activeInput,
    chart,
    savedProfiles,
    selectProfile,
  } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  const [detailModal, setDetailModal] = useState<'today' | null>(null);
  const povFade = useRef(new Animated.Value(1)).current;
  const povSlide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    povFade.setValue(0.4);
    povSlide.setValue(8);
    Animated.parallel([
      Animated.timing(povFade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(povSlide, { toValue: 0, friction: 8, tension: 90, useNativeDriver: true }),
    ]).start();
  }, [viewMode, povFade, povSlide]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const panchangam = useMemo(
    () => computePanchangam(todayStr, activeInput.lat, activeInput.lng, activeInput.timezone),
    [todayStr, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const personal = useMemo(
    () =>
      computePersonalDailyInsight(
        chart.moonSign.index,
        todayStr,
        activeInput.lat,
        activeInput.lng,
        activeInput.timezone
      ),
    [chart.moonSign.index, todayStr, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const goodSlot = panchangam.gowriNallaNeram.find((s) => s.quality === 'good');

  const userGroups: { headerTa: string; headerEn: string; items: FeatureRowItem[] }[] = [
    {
      headerTa: 'ஜாதகம் & திருமணம்',
      headerEn: 'CHARTS & MATCHING',
      items: [
        {
          titleTa: 'என் ஜாதக கட்டம் (Rasi & Navamsa)',
          titleEn: 'My Birth Chart (Rasi & Navamsa)',
          subTa: 'ராசி, நவாம்சம் மற்றும் கிரக நிலைகள்',
          subEn: 'Easy-to-read D1 & D9 birth charts',
          icon: Grid,
          route: '/charts',
        },
        {
          titleTa: 'திருமண 10 பொருத்தம்',
          titleEn: '10-Porutham Marriage Match',
          subTa: 'பிறப்பு நேரம் & செவ்வாய் தோஷ ஆய்வு',
          subEn: 'Birth-time 10-Porutham & Sevvai Dosham',
          icon: HeartHandshake,
          route: '/(tabs)/porutham',
        },
        {
          titleTa: 'குடும்ப ஜாதகம் சேமி',
          titleEn: 'Save / Add Family Member',
          subTa: 'குடும்ப உறுப்பினர்களின் ஜாதகம் சேர்க்க',
          subEn: 'Add spouse, parents & children charts',
          icon: Plus,
          route: '/newchart',
        },
      ],
    },
    {
      headerTa: 'நாட்காட்டி & பரிகாரம்',
      headerEn: 'CALENDAR & REMEDIES',
      items: [
        {
          titleTa: 'தமிழ் மாத நாட்காட்டி',
          titleEn: 'Tamil Monthly Calendar',
          subTa: 'திதி, நட்சத்திரம், சந்திராஷ்டமம், சூலம்',
          subEn: 'Monthly grid, Vratam & Chandrashtamam',
          icon: CalendarDays,
          route: '/(tabs)/calendar',
        },
        {
          titleTa: 'தினசரி பஞ்சாங்கம் & நல்ல நேரம்',
          titleEn: 'Daily Panchangam & Nalla Neram',
          subTa: 'நல்ல நேரம், ராகு காலம், 24 ஹோரை',
          subEn: 'Auspicious windows, Rahu Kalam & Horai',
          icon: Calendar,
          route: '/(tabs)/panchangam',
        },
        {
          titleTa: 'பரிகார தலங்கள் & எளிய தீர்வு',
          titleEn: 'Parihara Temples & Remedies',
          subTa: 'உங்கள் ஜாதகத்திற்கு ஏற்ற ஆலயங்கள்',
          subEn: 'Personalized Navagraha temples & remedies',
          icon: Landmark,
          route: '/temples',
        },
      ],
    },
  ];

  const astrologerGroups: { headerTa: string; headerEn: string; items: FeatureRowItem[] }[] = [
    {
      headerTa: 'கட்டங்கள் & பலம்',
      headerEn: 'CHARTS & STRENGTH',
      items: [
        {
          titleTa: 'ஷோடசவர்க்கம் (D1 – D60)',
          titleEn: 'Shodasavarga (All 16 Vargas)',
          subTa: 'தென்/வட இந்திய கட்டங்கள் & கிரக பார்வை',
          subEn: 'South/North charts, degrees & Drishti',
          icon: Grid,
          route: '/charts',
        },
        {
          titleTa: 'கிரக பலம் (Subhatvam / Papatvam)',
          titleEn: 'Planetary Strength & Dignity',
          subTa: 'உச்சம், ஆட்சி, அஸ்தங்கதம், வக்ர மதிப்பீடு',
          subEn: 'Subhatvam − Papatvam + Sukshuma table',
          icon: BarChart3,
          route: '/(tabs)/varga',
        },
        {
          titleTa: 'சர்வாஷ்டவர்க்கம் (337) & தசை',
          titleEn: 'Ashtakavarga (337), Yogas & Dasha',
          subTa: 'மகா தசை → புத்தி → அந்தரம் & யோகங்கள்',
          subEn: 'SAV bindus, Raja Yoga & 120-yr Vimshottari',
          icon: Layers,
          route: '/(tabs)/varga',
        },
        {
          titleTa: 'ஜாதக பலகை (Interactive Canvas)',
          titleEn: 'Interactive Chart Canvas',
          subTa: 'கிரகங்களைத் தட்டிப் பார்வை & பலம் ஆய்வு',
          subEn: 'Inspect individual Graha Drishti & house',
          icon: Compass,
          route: '/canvas',
        },
      ],
    },
    {
      headerTa: 'கோசாரம் & வாடிக்கையாளர்',
      headerEn: 'TRANSITS & CLIENTS',
      items: [
        {
          titleTa: 'நேரடி கோசாரம் & ஹோரை',
          titleEn: 'Live Gochara Transits & Horai',
          subTa: 'ராசி & லக்ன அடிப்படையில் 9 கிரக சஞ்சாரம்',
          subEn: 'Moon & Lagna-anchored planetary transits',
          icon: Activity,
          route: '/(tabs)/panchangam',
        },
        {
          titleTa: '10 பொருத்தம் & தசா சந்தி',
          titleEn: '10-Porutham, Sevvai & Dasha Sandhi',
          subTa: 'பிறப்பு ஜாதக அடிப்படையில் திருமண ஆய்வு',
          subEn: 'Full chart matching with Pariharam rules',
          icon: HeartHandshake,
          route: '/(tabs)/porutham',
        },
        {
          titleTa: 'வாடிக்கையாளர் / குடும்ப ஜாதகம்',
          titleEn: 'Add Client / Family Profile',
          subTa: 'லஹிரி, கே.பி, ராமன் அயனாம்சத் தேர்வு',
          subEn: 'Cast with Lahiri, KP or Raman Ayanamsa',
          icon: Plus,
          route: '/newchart',
        },
      ],
    },
  ];

  const activeGroups = viewMode === 'user' ? userGroups : astrologerGroups;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: isCompact ? 14 : 18 }]}>
        {/* Minimal iPhone Header */}
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <Image source={require('../../assets/images/vinnoli-icon.jpg')} style={styles.appIcon} />
            <Text style={[styles.largeTitle, { color: theme.textPrimary, fontSize: isCompact ? 24 : 28 }]}>
              {t('விண்ணொளி', 'Vinnoli')}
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
              {dark ? <Sun size={15} color={theme.textPrimary} /> : <Moon size={15} color={theme.textPrimary} />}
            </Pressable>
          </View>
        </View>

        {/* iPhone-Style Point of View Segmented Switcher */}
        <View style={[styles.povWrap, { backgroundColor: theme.bgSubtle }]}>
          <Pressable
            onPress={() => setViewMode('user')}
            style={[styles.povBtn, viewMode === 'user' && { backgroundColor: theme.bgSurface }]}
          >
            <User size={14} color={viewMode === 'user' ? theme.accentBlue : theme.textMuted} />
            <Text style={[styles.povText, { color: viewMode === 'user' ? theme.textPrimary : theme.textMuted }]}>
              {t('பயனர் பார்வை', 'User View')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('astrologer')}
            style={[styles.povBtn, viewMode === 'astrologer' && { backgroundColor: theme.bgSurface }]}
          >
            <Briefcase size={14} color={viewMode === 'astrologer' ? theme.accentBlue : theme.textMuted} />
            <Text style={[styles.povText, { color: viewMode === 'astrologer' ? theme.textPrimary : theme.textMuted }]}>
              {t('ஜோதிடர் பார்வை', 'Astrologer View')}
            </Text>
          </Pressable>
        </View>

        {/* Saved Profiles Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.profileStrip}>
          {savedProfiles.map((prof) => {
            const active = prof.id === activeInput.id;
            const rel = RELATION_LABELS[prof.relation] || RELATION_LABELS.other;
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
                  {prof.name} · {lang === 'ta' ? rel.ta.split(' ')[0] : rel.en}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* POV-Specific Hero Brief + Animated Sections */}
        <Animated.View style={{ opacity: povFade, transform: [{ translateY: povSlide }], gap: 14 }}>
        {viewMode === 'user' ? (
          <Pressable
            onPress={() => setDetailModal('today')}
            style={({ pressed }) => [
              styles.briefCard,
              { backgroundColor: theme.bgSurface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={styles.briefTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
                  {chart.input.name} · {lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en}
                </Text>
                <Text style={[styles.briefTitle, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? personal.rasiPalanTitleTa : personal.rasiPalanTitleEn}
                </Text>
              </View>
              <View
                style={[
                  styles.statusTag,
                  { backgroundColor: personal.isChandrashtamam ? theme.roseSoft : theme.bgSubtle },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: personal.isChandrashtamam ? theme.rose : theme.textMuted,
                  }}
                >
                  {personal.isChandrashtamam
                    ? t('சந்திராஷ்டமம்', 'Chandrashtamam')
                    : lang === 'ta'
                      ? chart.tarabalaToday.nameTa.split(' ')[0]
                      : chart.tarabalaToday.nameEn.split(' ')[0]}
                </Text>
              </View>
            </View>

            <View style={[styles.briefDivider, { backgroundColor: theme.border }]} />

            <View style={styles.briefMetaRow}>
              <View style={styles.briefMetaItem}>
                <CheckCircle2 size={13} color={theme.green} />
                <Text style={[styles.briefMetaText, { color: theme.textMuted }]}>
                  {t('நல்ல நேரம்:', 'Good:')} {goodSlot ? goodSlot.startTime : '—'}
                </Text>
              </View>
              <View style={styles.briefMetaItem}>
                <AlertTriangle size={13} color={theme.rose} />
                <Text style={[styles.briefMetaText, { color: theme.textMuted }]}>
                  {t('ராகு:', 'Rahu:')} {panchangam.rahuKalam.start}
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentBlue }}>
                {t('விபரம் →', 'Details →')}
              </Text>
            </View>
          </Pressable>
        ) : (
          <View style={[styles.briefCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <View style={styles.briefTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.eyebrow, { color: theme.accentBlue }]}>
                  {t('தொழில்நுட்ப சுருக்கம்', 'TELEMETRY')} · {chart.ayanamsaDeg}° ({(chart.input.ayanamsa || 'lahiri').toUpperCase()})
                </Text>
                <Text style={[styles.briefTitle, { color: theme.textPrimary }]}>{chart.input.name}</Text>
              </View>
            </View>

            <View style={styles.astroGrid}>
              <View style={[styles.astroCell, { backgroundColor: theme.bgSubtle }]}>
                <Text style={[styles.astroLabel, { color: theme.textMuted }]}>{t('லக்ன பாகை', 'LAGNA DEG')}</Text>
                <Text style={[styles.astroVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en} {chart.lagna.degFormatted}
                </Text>
              </View>
              <View style={[styles.astroCell, { backgroundColor: theme.bgSubtle }]}>
                <Text style={[styles.astroLabel, { color: theme.textMuted }]}>{t('தசை / புத்தி', 'DASHA / BHUKTI')}</Text>
                <Text style={[styles.astroVal, { color: theme.accentBlue }]}>
                  {lang === 'ta'
                    ? `${chart.dasha.currentMahadasha.lordTa} / ${chart.dasha.currentBhukti.lordTa}`
                    : `${chart.dasha.currentMahadasha.lordEn} / ${chart.dasha.currentBhukti.lordEn}`}
                </Text>
              </View>
              <View style={[styles.astroCell, { backgroundColor: theme.bgSubtle }]}>
                <Text style={[styles.astroLabel, { color: theme.textMuted }]}>{t('வலிமை / பலவீனம்', 'MAX / MIN')}</Text>
                <Text style={[styles.astroVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.strongest.ta : chart.strongest.en} ({chart.strongest.score}) ·{' '}
                  {lang === 'ta' ? chart.weakest.ta : chart.weakest.en} ({chart.weakest.score})
                </Text>
              </View>
              <View style={[styles.astroCell, { backgroundColor: theme.bgSubtle }]}>
                <Text style={[styles.astroLabel, { color: theme.textMuted }]}>{t('அஷ்டவர்க்கம்', 'SAV PEAK')}</Text>
                <Text style={[styles.astroVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.ashtakavarga.strongestSign.ta : chart.ashtakavarga.strongestSign.en} (
                  {chart.ashtakavarga.strongestSign.bindus}/337)
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Organized iOS Grouped Sections */}
        {activeGroups.map((group) => (
          <View key={group.headerEn} style={styles.sectionBlock}>
            <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
              {t(group.headerTa, group.headerEn)}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              {group.items.map((item, idx) => {
                const Icon = item.icon;
                const isLast = idx === group.items.length - 1;
                return (
                  <Pressable
                    key={item.titleEn}
                    onPress={() => router.navigate(item.route as Href)}
                    style={({ pressed }) => [
                      styles.featureRow,
                      {
                        borderBottomWidth: isLast ? 0 : 0.5,
                        borderBottomColor: theme.border,
                        backgroundColor: pressed ? theme.bgSubtle : 'transparent',
                      },
                    ]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: theme.bgSubtle }]}>
                      <Icon size={17} color={theme.accentBlue} strokeWidth={1.9} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.featureTitle, { color: theme.textPrimary }]}>
                        {t(item.titleTa, item.titleEn)}
                      </Text>
                      <Text style={[styles.featureSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {t(item.subTa, item.subEn)}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={theme.textMuted} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        </Animated.View>
      </ScrollView>

      {/* Tap-to-View Detailed Daily Modal */}
      <Modal visible={Boolean(detailModal)} transparent animationType="slide" onRequestClose={() => setDetailModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {t('இன்றைய முழு பலன் & பஞ்சாங்கம்', "Today's Detailed Insight")}
              </Text>
              <Pressable onPress={() => setDetailModal(null)}>
                <X size={20} color={theme.textMuted} />
              </Pressable>
            </View>

            <View style={[styles.modalBlock, { backgroundColor: theme.bgSubtle }]}>
              <Text style={[styles.modalBlockTitle, { color: theme.textPrimary }]}>
                {lang === 'ta' ? personal.rasiPalanTitleTa : personal.rasiPalanTitleEn}
              </Text>
              <Text style={[styles.modalBlockDesc, { color: theme.textMuted }]}>
                {lang === 'ta' ? personal.rasiPalanBodyTa : personal.rasiPalanBodyEn}
              </Text>
            </View>

            <View style={[styles.modalBlock, { backgroundColor: theme.bgSubtle }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} color={theme.accentBlue} />
                <Text style={[styles.modalBlockTitle, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? chart.tarabalaToday.nameTa : chart.tarabalaToday.nameEn}
                </Text>
              </View>
              <Text style={[styles.modalBlockDesc, { color: theme.textMuted }]}>
                {lang === 'ta' ? chart.tarabalaToday.descriptionTa : chart.tarabalaToday.descriptionEn}
              </Text>
            </View>

            <View style={[styles.modalBlock, { backgroundColor: theme.bgSubtle }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color={theme.accentBlue} />
                <Text style={[styles.modalBlockTitle, { color: theme.textPrimary }]}>
                  {t('இன்றைய நேரங்கள்', 'Today Timings')} ({activeInput.place.split(',')[0]})
                </Text>
              </View>
              <Text style={[styles.modalBlockDesc, { color: theme.textMuted }]}>
                {t('திதி:', 'Thithi:')} {lang === 'ta' ? panchangam.tithi.ta : panchangam.tithi.en} ·{' '}
                {t('நட்சத்திரம்:', 'Star:')} {lang === 'ta' ? panchangam.nakshatra.ta : panchangam.nakshatra.en}
                {'\n'}
                {t('நல்ல நேரம்:', 'Good Time:')} {goodSlot ? `${goodSlot.startTime} – ${goodSlot.endTime}` : '—'}
                {'\n'}
                {t('ராகு காலம்:', 'Rahu Kalam:')} {panchangam.rahuKalam.start} – {panchangam.rahuKalam.end}
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingVertical: 12, gap: 14, paddingBottom: 100 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appIcon: { width: 32, height: 32, borderRadius: 8 },
  largeTitle: { fontWeight: '800', letterSpacing: -0.5 },
  actionsRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  iosPillBtn: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 },
  iosPillText: { fontSize: 12, fontWeight: '700' },
  iosCircleBtn: { borderWidth: 0.5, borderRadius: 99, width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  povWrap: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  povBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9,
  },
  povText: { fontSize: 12, fontWeight: '700' },
  profileStrip: { gap: 8, paddingVertical: 2 },
  profileChip: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 6 },
  profileChipText: { fontSize: 12, fontWeight: '600' },
  briefCard: { borderRadius: 18, borderWidth: 0.5, padding: 15, gap: 10 },
  briefTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: '600' },
  briefTitle: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  statusTag: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  briefDivider: { height: 0.5, width: '100%' },
  briefMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  briefMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  briefMetaText: { fontSize: 11, fontWeight: '600' },
  astroGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  astroCell: { width: '48.5%', borderRadius: 11, padding: 10 },
  astroLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  astroVal: { fontSize: 12, fontWeight: '700', marginTop: 3 },
  sectionBlock: { gap: 6 },
  sectionHeader: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 4 },
  groupCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  iconBox: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 14, fontWeight: '700' },
  featureSub: { fontSize: 11, marginTop: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 0.5, padding: 20, gap: 12 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalBlock: { borderRadius: 14, padding: 14, gap: 5 },
  modalBlockTitle: { fontSize: 14, fontWeight: '700' },
  modalBlockDesc: { fontSize: 12, lineHeight: 18 },
});
