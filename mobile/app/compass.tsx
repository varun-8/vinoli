import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, Compass, LockKeyhole, Moon, Sun, Unlock } from 'lucide-react-native';
import { Text } from '../src/components/AppText';
import { pageStyles } from '../src/components/pageStyles';
import { useVinnoli } from '../src/context/AppContext';
import { Card, NavHeader, Segmented } from '../src/components/ui';
import { TamilCompass } from '../src/components/compass/TamilCompass';
import { bearingDelta, DIRS, dirIndex, normalizeBearing } from '../src/components/compass/directions';
import { sunBearings, type SunBearings } from '../src/components/compass/sun';
import { useCompassHeading } from '../src/components/compass/useCompassHeading';
import { VastuWheel } from '../src/components/compass/VastuWheel';
import { FIT_LABEL, VASTU_ITEMS, type VastuItemId, ZONES, fitOf, zoneIndex } from '../src/components/compass/vastu';

type Reference = 'true' | 'magnetic';

export default function CompassScreen() {
  const { theme, t, lang, location } = useVinnoli();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const size = Math.max(112, Math.min(width - 68, 270));
  const { active, reading, status, supportsSensor, retry } = useCompassHeading();
  const [view, setView] = useState<'compass' | 'vastu'>('compass');
  const [mode, setMode] = useState<Reference>('true');
  const [locked, setLocked] = useState<{ angle: number; mode: Reference } | null>(null);
  const [showSun, setShowSun] = useState(true);
  const [showMoon, setShowMoon] = useState(true);
  const [sky, setSky] = useState<SunBearings | null>(null);
  const [itemId, setItemId] = useState<VastuItemId>('pooja');
  const [browsingZones, setBrowsingZones] = useState(false);
  const [manualZone, setManualZone] = useState<number | null>(null);

  const { lat, lng, timezone, label } = location;
  useEffect(() => {
    if (!active || view !== 'compass') return;
    const refresh = () => {
      try { setSky(sunBearings(lat, lng, new Date(), timezone)); }
      catch { setSky(null); }
    };
    refresh();
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [active, lat, lng, timezone, view]);

  const trueHeading = reading && Number.isFinite(reading.trueHeading) && reading.trueHeading >= 0 ? reading.trueHeading : null;
  const reference = mode === 'true' && trueHeading !== null ? 'true' : 'magnetic';
  const heading = reading ? normalizeBearing(reference === 'true' ? trueHeading! : reading.magHeading) : null;
  const declination = reference === 'true' ? 0 : reading && trueHeading !== null ? bearingDelta(reading.magHeading, trueHeading) : null;
  const dialBearing = (azimuth: number) => declination === null ? null : normalizeBearing(azimuth + declination);
  const activeLock = locked?.mode === reference && heading !== null ? locked.angle : null;
  const delta = activeLock !== null && heading !== null ? bearingDelta(activeLock, heading) : null;
  const degrees = (angle: number) => String(Math.round(angle) % 360) + '°';
  const turn = delta === null ? '' : Math.abs(delta) < 3 ? t('சரியான திசை', 'On course') : delta > 0
    ? t('வலப்புறம் திரும்பவும்', 'Turn right') + ' ' + degrees(delta)
    : t('இடப்புறம் திரும்பவும்', 'Turn left') + ' ' + degrees(-delta);
  const dir = heading === null ? null : DIRS[dirIndex(heading)];
  const directionName = (az: number) => t(DIRS[dirIndex(az)].ta, DIRS[dirIndex(az)].en);
  const inVastu = view === 'vastu';
  const manual = inVastu && manualZone !== null;
  const item = VASTU_ITEMS.find(candidate => candidate.id === itemId) ?? VASTU_ITEMS[0];
  const fits = useMemo(() => ZONES.map((_, index) => fitOf(item, index)), [item]);
  const zoneId = manualZone ?? (heading === null ? null : zoneIndex(heading));
  const zone = zoneId === null ? null : ZONES[zoneId];
  const fit = zoneId === null ? null : fits[zoneId];
  const fitTone = fit === 'ideal' ? theme.green : fit === 'avoid' ? theme.rose : theme.accentBlue;
  const busy = heading === null && status === 'starting';
  const referenceLabel = reference === 'true' ? t('உண்மை வடக்கு', 'True north') : t('காந்த வடக்கு', 'Magnetic north');
  const zoneNames = (indices: number[]) => indices.map(index => t(ZONES[index].ta, ZONES[index].en)).join(' · ');

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.bgCanvas }}>
      <NavHeader title={t('திசைகாட்டி', 'Compass')} />
      <ScrollView contentContainerStyle={[pageStyles.column, styles.page, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={theme.gradientHero} style={styles.hero}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image accessible={false} source={require('../assets/images/compass-coast.webp')} style={styles.art} resizeMode="cover" />
            <LinearGradient colors={['#19152D', '#19152D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </View>
          <Compass size={18} color="#FFE7AB" />
          <Text accessibilityRole="header" style={styles.heroTitle}>{t('திசையும் வானமும்', 'Direction & sky')}</Text>
          <Text style={styles.heroSubtitle}>{label.split(',')[0]}</Text>
        </LinearGradient>

        <Segmented<'compass' | 'vastu'> value={view} onChange={setView} options={[
          { id: 'compass', label: t('திசைகாட்டி', 'Compass') }, { id: 'vastu', label: t('வாஸ்து', 'Vastu') },
        ]} />

        <Card style={styles.instrument}>
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: manual ? theme.accentBlue : heading !== null ? theme.green : theme.amber }]} />
            <Text style={[styles.small, { color: theme.textMuted }]}>{manual ? t('தேர்ந்தெடுத்த மண்டலம்', 'Manual zone') : heading !== null ? (mode === 'true' && reference === 'magnetic'
              ? t('உண்மை வடக்கு கிடைக்கவில்லை · காந்த வடக்கு', 'Magnetic north · true north unavailable') : referenceLabel) : busy
              ? t('உணரி தொடங்குகிறது…', 'Starting sensor…') : t('நேரடி திசை கிடைக்கவில்லை', 'Live bearing unavailable')}</Text>
          </View>

          <View style={styles.dial}>
            {inVastu ? (
              <VastuWheel size={size} heading={manualZone !== null ? manualZone * 22.5 : heading} fits={fits} current={zoneId ?? -1} tamil={lang === 'ta'} />
            ) : (
              <TamilCompass size={size} heading={heading ?? 0} tamil={lang === 'ta'} lock={activeLock}
                sun={heading !== null && showSun && sky && sky.alt > 0 ? dialBearing(sky.az) : null}
                moon={heading !== null && showMoon && sky && sky.moonAlt > 0 ? dialBearing(sky.moonAz) : null} />
            )}
          </View>

          <Text accessibilityRole="header" style={[styles.bearing, { color: theme.textPrimary }]}>
            {inVastu && manualZone !== null ? degrees(manualZone * 22.5) : heading === null ? '—' : degrees(heading)}
          </Text>
          <Text style={[styles.direction, { color: theme.accentBlue }]}>{inVastu && zone ? t(zone.ta, zone.en) : dir ? t(dir.ta, dir.en) : t('திசை நிலுவையில்', 'Awaiting bearing')}</Text>

          {heading !== null && !manual && <Segmented<Reference> value={mode} onChange={next => { setMode(next); setLocked(null); }} options={[
            { id: 'true', label: t('உண்மை வடக்கு', 'True north') }, { id: 'magnetic', label: t('காந்த வடக்கு', 'Magnetic north') },
          ]} />}

          {!inVastu && heading !== null && <Pressable accessibilityRole="button" onPress={() => setLocked(activeLock === null ? { angle: normalizeBearing(Math.round(heading)), mode: reference } : null)}
            style={[styles.action, { backgroundColor: theme.accentBlueSoft }]}>
            {activeLock === null ? <LockKeyhole size={16} color={theme.accentBlue} /> : <Unlock size={16} color={theme.accentBlue} />}
            <Text style={[styles.controlText, { color: theme.accentBlue }]}>{activeLock === null ? t('திசையைப் பூட்டு', 'Lock bearing') : t('பூட்டை நீக்கு', 'Clear lock')}</Text>
          </Pressable>}
          {!inVastu && delta !== null && <Text style={[styles.small, { color: theme.textPrimary, textAlign: 'center' }]}>{activeLock}° · {turn}</Text>}
          {supportsSensor && heading === null && !busy && !manual && <Pressable accessibilityRole="button" accessibilityLabel={t('மீண்டும் முயல்', 'Retry sensor')}
            onPress={retry} style={[styles.action, { backgroundColor: theme.accentBlueSoft }]}>
            <Text style={[styles.controlText, { color: theme.accentBlue }]}>{status === 'denied'
              ? t('இட அனுமதியை மீண்டும் கோரு', 'Retry location permission') : t('உணரியை மீண்டும் முயல்', 'Retry sensor')}</Text>
          </Pressable>}
          {!manual && heading !== null && reading && reading.accuracy < 2 && <Text style={[styles.small, { color: theme.amber }]}>{t(
            'துல்லியம் குறைவு. ஃபோனை 8 வடிவில் சுழற்றி சரிசெய்யவும்.', 'Low accuracy. Move the phone in a figure eight to calibrate.',
          )}</Text>}
        </Card>

        {inVastu ? <Card style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('அறை வழிகாட்டி', 'Room guidance')}</Text>
          <View style={styles.chips}>
            {VASTU_ITEMS.map(option => (
              <Pressable key={option.id} accessibilityRole="button" aria-pressed={option.id === itemId} onPress={() => setItemId(option.id)}
                style={[styles.chip, { backgroundColor: option.id === itemId ? theme.accentBlueSoft : theme.bgSubtle }]}>
                <Text style={{ color: option.id === itemId ? theme.accentBlue : theme.textPrimary, fontWeight: '700' }}>{t(option.ta, option.en)}</Text>
              </Pressable>
            ))}
          </View>
          {zone && fit ? <Text style={[styles.direction, { color: fitTone }]}>{t(zone.ta, zone.en)} · {t(FIT_LABEL[fit].ta, FIT_LABEL[fit].en)}</Text> : null}
          {zone ? <Text style={[styles.small, { color: theme.textMuted }]}>{t(zone.forTa, zone.forEn)}</Text> : null}
          <View style={[styles.placementGuide, { backgroundColor: theme.bgSubtle }]}>
            <Text style={[styles.small, { color: theme.green }]}>{t('உகந்த திசைகள்', 'Suggested zones')} · {zoneNames(item.ideal)}</Text>
            {item.avoid.length > 0 && <Text style={[styles.small, { color: theme.rose }]}>{t('தவிர்க்கும் திசைகள்', 'Zones to avoid')} · {zoneNames(item.avoid)}</Text>}
          </View>
          <Text style={[styles.small, { color: theme.textPrimary }]}>{t(item.faceTa, item.faceEn)}</Text>
          <Text style={[styles.small, { color: theme.textMuted }]}>{t(item.whyTa, item.whyEn)}</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: browsingZones }} onPress={() => setBrowsingZones(value => !value)} style={styles.row}>
            <Text style={[styles.controlText, { color: theme.accentBlue }]}>{t('16 திசை மண்டலங்கள்', 'Browse 16 zones')}</Text>
            <ChevronDown size={17} color={theme.accentBlue} />
          </Pressable>
          {manualZone !== null && <Pressable accessibilityRole="button" onPress={() => setManualZone(null)} style={styles.row}>
            <Text style={[styles.controlText, { color: theme.accentBlue }]}>{t('நேரடி திசைக்குத் திரும்பு', 'Use live bearing')}</Text>
          </Pressable>}
          {browsingZones && <View style={styles.chips}>{ZONES.map((candidate, index) => (
            <Pressable key={candidate.en} accessibilityRole="button" aria-pressed={zoneId === index} onPress={() => setManualZone(index)}
              style={[styles.chip, { backgroundColor: zoneId === index ? theme.accentBlueSoft : theme.bgSubtle }]}>
              <Text style={{ color: theme.textPrimary }}>{t(candidate.ta, candidate.en)}</Text>
            </Pressable>
          ))}</View>}
          <Text style={[styles.small, { color: theme.textMuted }]}>{t('இது மரபு சார்ந்த வாஸ்து வழிகாட்டி.', 'This is traditional Vastu guidance.')}</Text>
        </Card> : <>
          {dir && <Card style={styles.section}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t(dir.ta, dir.en)}</Text>
            <Text style={[styles.small, { color: theme.textMuted }]}>{t('திசை அதிபதி', 'Direction guardian')} · {t(dir.godTa, dir.godEn)}</Text>
            <Text style={[styles.small, { color: theme.textMuted }]}>{t(dir.useTa, dir.useEn)}</Text>
          </Card>}
          <Card style={styles.section}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('வான திசைகள்', 'Sky directions')}</Text>
            {([
              [Sun, t('சூரியன்', 'Sun'), sky?.az, sky?.alt, showSun, setShowSun, theme.gold],
              [Moon, t('சந்திரன்', 'Moon'), sky?.moonAz, sky?.moonAlt, showMoon, setShowMoon, theme.indigo],
            ] as const).map(([Icon, name, az, altitude, visible, setVisible, color]) => (
              <Pressable key={name} accessibilityRole="switch" aria-checked={visible} accessibilityLabel={name} onPress={() => setVisible(!visible)}
                style={[styles.skyLine, { backgroundColor: visible ? theme.accentBlueSoft : theme.bgSubtle }]}>
                <Icon size={19} color={color} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.controlText, { color: theme.textPrimary }]}>{name}</Text>
                  <Text style={[styles.small, { color: theme.textMuted }]}>{az === undefined ? '—' : (altitude ?? 0) <= 0
                    ? t('அடிவானுக்குக் கீழ்', 'Below the horizon') : directionName(az) + ' · ' + degrees(az)}</Text>
                </View>
                <Text style={[styles.small, { color: theme.textMuted }]}>{visible ? t('காட்டு', 'Shown') : t('மறை', 'Hidden')}</Text>
              </Pressable>
            ))}
            <View style={styles.sunEvents}>
              {[{ title: t('சூரிய உதயம்', 'Sunrise'), angle: sky?.rise }, { title: t('சூரிய அஸ்தமனம்', 'Sunset'), angle: sky?.set }].map(({ title, angle }) => (
                <View key={title} style={[styles.sunEvent, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={[styles.small, { color: theme.textMuted }]}>{title}</Text>
                  <Text style={[styles.controlText, { color: theme.textPrimary }]}>{angle == null ? '—' : directionName(angle) + ' · ' + degrees(angle)}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 14, gap: 12 },
  hero: { minHeight: 120, borderRadius: 22, overflow: 'hidden', padding: 15, justifyContent: 'center', gap: 4 },
  art: { width: '100%', height: '100%' },
  heroTitle: { color: '#FFF', fontSize: 23, fontWeight: '800', maxWidth: '76%' },
  heroSubtitle: { color: '#F0E4FF', fontSize: 13, fontWeight: '600' },
  instrument: { padding: 13, gap: 9 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dial: { alignItems: 'center' },
  bearing: { fontWeight: '800', fontSize: 34, textAlign: 'center', fontVariant: ['tabular-nums'] },
  direction: { fontWeight: '800', fontSize: 16, textAlign: 'center' },
  small: { fontSize: 12, lineHeight: 18 },
  action: { minHeight: 45, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  controlText: { fontWeight: '800', fontSize: 13 },
  section: { padding: 14, gap: 9 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  placementGuide: { borderRadius: 12, padding: 10, gap: 3 },
  chip: { minHeight: 43, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12 },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  skyLine: { flexDirection: 'row', alignItems: 'center', borderRadius: 13, gap: 8, padding: 10, minHeight: 46 },
  sunEvents: { flexDirection: 'row', gap: 7 },
  sunEvent: { flex: 1, gap: 2, borderRadius: 12, padding: 9 },
});
