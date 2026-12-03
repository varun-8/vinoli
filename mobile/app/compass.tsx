import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { ChevronLeft, Home, LockKeyhole, LockKeyholeOpen, MapPin, Moon, Navigation, Sun, Sunrise, Sunset, TriangleAlert } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal } from '../src/components/ui';
import { TamilCompass } from '../src/components/compass/TamilCompass';
import { DIRS, dirIndex } from '../src/components/compass/directions';
import { SunBearings, sunBearings } from '../src/components/compass/sun';

type Status = 'init' | 'live' | 'denied' | 'unavailable';
type Mode = 'true' | 'mag';

const norm = (d: number) => ((d % 360) + 360) % 360;

export default function CompassScreen() {
  const { theme, t, lang, location } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const size = Math.min(width - 56, 340);
  const tamil = lang === 'ta';
  const L = (a: string, b: string) => (tamil ? a : b);

  const [raw, setRaw] = useState({ trueH: 0, magH: 0 });
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('init');
  const [mode, setMode] = useState<Mode>('true');
  const [lock, setLock] = useState<number | null>(null);
  const [showSun, setShowSun] = useState(true);
  const [showMoon, setShowMoon] = useState(true);
  const [sun, setSun] = useState<SunBearings | null>(null);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let alive = true;
    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!alive) return;
        if (perm.status !== 'granted') {
          setStatus('denied');
          return;
        }
        sub = await Location.watchHeadingAsync((h) => {
          setAccuracy(h.accuracy);
          setRaw((p) => {
            const trueH = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
            return Math.abs(trueH - p.trueH) < 1 && Math.abs(h.magHeading - p.magH) < 1 ? p : { trueH, magH: h.magHeading };
          });
        });
        if (alive) setStatus('live');
        else sub.remove();
      } catch {
        if (alive) setStatus('unavailable');
      }
    })();
    return () => {
      alive = false;
      sub?.remove();
    };
  }, []);

  useEffect(() => {
    const calc = () => {
      try {
        setSun(sunBearings(location.lat, location.lng, new Date()));
      } catch {
        setSun(null);
      }
    };
    calc();
    const id = setInterval(calc, 60000);
    return () => clearInterval(id);
  }, [location.lat, location.lng]);

  const heading = norm(mode === 'true' ? raw.trueH : raw.magH);
  const idx = dirIndex(heading);
  const dir = DIRS[idx];
  const delta = lock === null ? 0 : ((lock - heading + 540) % 360) - 180;
  const sunUp = !!sun && sun.alt > -2;
  const moonUp = !!sun && sun.moonAlt > -2;
  const lowAccuracy = status === 'live' && accuracy !== null && accuracy < 2;
  const dName = (deg: number | null | undefined) => (deg == null ? '—' : L(DIRS[dirIndex(deg)].ta, DIRS[dirIndex(deg)].en));

  const statusText =
    status === 'live'
      ? t('நேரடி திசை உணரி', 'Live sensor')
      : status === 'init'
        ? t('தயாராகிறது…', 'Starting…')
        : status === 'denied'
          ? t('இட அனுமதி தேவை', 'Permission needed')
          : t('உணரி இல்லை', 'No sensor');
  const dotColor = status === 'live' ? '#34D399' : status === 'init' ? '#FBBF24' : '#F87171';

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('திசைகாட்டி', 'Compass')}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        {/* Instrument stage */}
        <Reveal>
          <LinearGradient colors={['#0C1330', '#18265A', '#0C1330']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.stage}>
            <View pointerEvents="none" style={styles.stageGlow} />
            <View style={styles.stageTop}>
              <View style={styles.pill}>
                <View style={[styles.dot, { backgroundColor: dotColor }]} />
                <Text style={styles.pillTxt}>{statusText}</Text>
              </View>
              <View style={styles.toggle}>
                {(['true', 'mag'] as Mode[]).map((m) => {
                  const on = mode === m;
                  return (
                    <Pressable key={m} onPress={() => setMode(m)} style={[styles.toggleBtn, on && styles.toggleOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                      <Text style={[styles.toggleTxt, on && { color: '#0C1330' }]}>
                        {m === 'true' ? t('உண்மை வடக்கு', 'True') : t('காந்த வடக்கு', 'Magnetic')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.dialWrap}>
              <TamilCompass size={size} heading={heading} sun={showSun && sunUp ? sun!.az : null} moon={showMoon && moonUp ? { az: sun!.moonAz, waxing: sun!.moonWaxing } : null} lock={lock} tamil={tamil} />
            </View>

            <View style={styles.readout}>
              <Text style={styles.degTxt}>{Math.round(heading) % 360}°</Text>
              <Text style={styles.dirTxt}>{L(dir.ta, dir.en)}</Text>
            </View>

            <View style={styles.bodyChips}>
              {[
                { key: 'sun', on: showSun, set: setShowSun, Icon: Sun, color: '#FFD36E', name: t('சூரியன்', 'Sun'), az: sun?.az ?? null, up: sunUp },
                { key: 'moon', on: showMoon, set: setShowMoon, Icon: Moon, color: '#BBD0FF', name: t('சந்திரன்', 'Moon'), az: sun?.moonAz ?? null, up: moonUp },
              ].map(({ key, on, set, Icon, color, name, az, up }) => (
                <Pressable
                  key={key}
                  onPress={() => set(!on)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={name}
                  style={[styles.bodyChip, on && { borderColor: color, backgroundColor: 'rgba(255,255,255,0.1)' }]}
                >
                  <View style={[styles.bodyIcon, { backgroundColor: on ? color : 'rgba(255,255,255,0.12)' }]}>
                    <Icon size={15} color={on ? '#0C1330' : 'rgba(255,255,255,0.6)'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bodyName, !on && { opacity: 0.55 }]}>{name}</Text>
                    <Text style={[styles.bodyWhere, !on && { opacity: 0.55 }]} numberOfLines={1}>
                      {az == null ? '—' : up ? `${dName(az)} · ${Math.round(az)}°` : t('அடிவானுக்குக் கீழ்', 'Below horizon')}
                    </Text>
                  </View>
                  <View style={[styles.sw, on && { backgroundColor: color }]}>
                    <View style={[styles.swKnob, on && { alignSelf: 'flex-end' }]} />
                  </View>
                </Pressable>
              ))}
            </View>

            {lock === null ? (
              <PressScale onPress={() => setLock(Math.round(heading) % 360)} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={t('திசையைப் பூட்டு', 'Lock bearing')} style={styles.lockWrap}>
                <LinearGradient colors={['#FFF1C2', '#F2B84B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.lockBtn}>
                  <View style={styles.lockIconRing}>
                    <View style={styles.lockIcon}>
                      <LockKeyholeOpen size={20} color="#FFE9A8" strokeWidth={2.2} />
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lockTitle}>{t('திசையைப் பூட்டு', 'Lock this bearing')}</Text>
                    <Text style={styles.lockSub}>{t('இலக்கு திசையைக் குறித்து வழிகாட்டும்', 'Mark a target and get left/right guidance')}</Text>
                  </View>
                </LinearGradient>
              </PressScale>
            ) : (
              <View style={styles.lockedRow}>
                <View style={styles.deltaBox}>
                  <View style={styles.lockedHead}>
                    <LockKeyhole size={13} color="#4FD1C5" strokeWidth={2.6} />
                    <Text style={styles.deltaCap}>{t('பூட்டிய திசை', 'LOCKED')} · {lock}°</Text>
                  </View>
                  <Text style={styles.deltaTxt}>
                    {Math.abs(delta) < 3 ? t('சரியான திசை ✓', 'On course ✓') : delta > 0 ? t(`வலப்புறம் ${Math.round(delta)}° திரும்புங்கள்`, `Turn right ${Math.round(delta)}°`) : t(`இடப்புறம் ${Math.round(-delta)}° திரும்புங்கள்`, `Turn left ${Math.round(-delta)}°`)}
                  </Text>
                </View>
                <PressScale onPress={() => setLock(null)} scaleTo={0.92} accessibilityRole="button" accessibilityLabel={t('பூட்டை நீக்கு', 'Clear lock')}>
                  <View style={styles.unlockBtn}>
                    <LockKeyhole size={20} color="#4FD1C5" strokeWidth={2.2} />
                    <Text style={styles.unlockTxt}>{t('நீக்கு', 'Clear')}</Text>
                  </View>
                </PressScale>
              </View>
            )}
          </LinearGradient>
        </Reveal>

        {status !== 'live' && status !== 'init' ? (
          <Text style={[styles.warn, { color: theme.rose }]}>
            {status === 'denied'
              ? t('திசை உணர இட அனுமதியை அமைப்புகளில் இயக்கவும்.', 'Enable location permission in Settings to read the compass.')
              : t('இந்தச் சாதனத்தில் திசை உணரி கிடைக்கவில்லை.', 'This device has no compass sensor.')}
          </Text>
        ) : null}
        {lowAccuracy ? (
          <View style={[styles.calib, { backgroundColor: theme.amber + '1F' }]}>
            <TriangleAlert size={16} color={theme.amber} />
            <Text style={[styles.calibTxt, { color: theme.textPrimary }]}>
              {t('துல்லியம் குறைவு. ஃபோனை காற்றில் 8 வடிவில் சுழற்றி சரிசெய்யவும்.', 'Low accuracy. Move the phone in a figure-8 to calibrate.')}
            </Text>
          </View>
        ) : null}

        {/* Facing */}
        <Reveal delay={100}>
          <Card style={styles.card}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('நீங்கள் நோக்கும் திசை', 'YOU ARE FACING')}</Text>
            <View style={styles.nameRow}>
              <Text style={[styles.dirName, { color: theme.accentBlue }]} numberOfLines={1} adjustsFontSizeToFit>
                {L(dir.ta, dir.en)}
              </Text>
              <Text style={[styles.dirSub, { color: theme.textMuted }]}>{L(dir.en, dir.ta)}</Text>
            </View>
            <View style={styles.tiles}>
              <View style={[styles.tile, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.tileIcon, { backgroundColor: theme.gold + '26' }]}>
                  <Navigation size={15} color={theme.gold} />
                </View>
                <Text style={[styles.tileCap, { color: theme.textMuted }]}>{t('திசை அதிபதி', 'GUARDIAN')}</Text>
                <Text style={[styles.tileVal, { color: theme.textPrimary }]} numberOfLines={1}>
                  {L(dir.godTa, dir.godEn)}
                </Text>
              </View>
              <View style={[styles.tile, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.tileIcon, { backgroundColor: theme.accentBlueSoft }]}>
                  <Home size={15} color={theme.accentBlue} />
                </View>
                <Text style={[styles.tileCap, { color: theme.textMuted }]}>{t('வாஸ்து', 'VASTU')}</Text>
                <Text style={[styles.tileVal, { color: theme.textPrimary }]} numberOfLines={2}>
                  {L(dir.useTa, dir.useEn)}
                </Text>
              </View>
            </View>
          </Card>
        </Reveal>

        {/* Sky now */}
        <Reveal delay={140}>
          <Card style={styles.card}>
            <View style={styles.sunHead}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>{t('வானில் இப்போது', 'IN THE SKY NOW')}</Text>
              <View style={styles.locRow}>
                <MapPin size={12} color={theme.textMuted} />
                <Text style={[styles.locTxt, { color: theme.textMuted }]} numberOfLines={1}>
                  {location.label.split(',')[0]} · {Math.abs(location.lat).toFixed(2)}°{location.lat >= 0 ? 'N' : 'S'} {Math.abs(location.lng).toFixed(2)}°{location.lng >= 0 ? 'E' : 'W'}
                </Text>
              </View>
            </View>

            {[
              { key: 'sun', Icon: Sun, color: '#F5A524', name: t('சூரியன்', 'Sun'), az: sun?.az, alt: sun?.alt },
              { key: 'moon', Icon: Moon, color: '#7C93E8', name: t('சந்திரன்', 'Moon'), az: sun?.moonAz, alt: sun?.moonAlt },
            ].map(({ key, Icon, color, name, az, alt }) => (
              <View key={key} style={[styles.skyRow, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.skyIcon, { backgroundColor: color + '26' }]}>
                  <Icon size={22} color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tileCap, { color: theme.textMuted }]}>{name.toUpperCase()}</Text>
                  <Text style={[styles.skyDir, { color: theme.textPrimary }]} numberOfLines={1}>
                    {az == null ? '—' : dName(az)}
                  </Text>
                  <Text style={[styles.skyAlt, { color: alt != null && alt > 0 ? theme.green : theme.textMuted }]}>
                    {alt == null ? '' : alt > 0 ? t(`வானில் ${Math.round(alt)}° உயரத்தில்`, `${Math.round(alt)}° above the horizon`) : t('அடிவானுக்குக் கீழ்', 'Below the horizon')}
                  </Text>
                </View>
                <Text style={[styles.skyDeg, { color: theme.textPrimary }]}>{az == null ? '—' : `${Math.round(az)}°`}</Text>
              </View>
            ))}

            <View style={styles.tiles}>
              {[
                { Icon: Sunrise, cap: t('சூரிய உதயம்', 'SUNRISE'), deg: sun?.rise ?? null, color: theme.amber },
                { Icon: Sunset, cap: t('சூரிய அஸ்தமனம்', 'SUNSET'), deg: sun?.set ?? null, color: theme.rose },
              ].map(({ Icon, cap, deg, color }) => (
                <View key={cap} style={[styles.sunTile, { backgroundColor: theme.bgSubtle }]}>
                  <Icon size={18} color={color} />
                  <Text style={[styles.tileCap, { color: theme.textMuted }]}>{cap}</Text>
                  <Text style={[styles.sunDeg, { color: theme.textPrimary }]}>{deg == null ? '—' : `${Math.round(deg)}°`}</Text>
                  <Text style={[styles.sunDir, { color: theme.textMuted }]} numberOfLines={1}>
                    {dName(deg)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bodyChips: { alignSelf: 'stretch', gap: 8, marginTop: 6 },
  bodyChip: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  bodyIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bodyName: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  bodyWhere: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginTop: 1 },
  sw: { width: 40, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', padding: 3, justifyContent: 'center' },
  swKnob: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', alignSelf: 'flex-start' },
  lockIconRing: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(12,19,48,0.18)', alignItems: 'center', justifyContent: 'center' },
  lockIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#0C1330', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,233,168,0.6)' },
  lockedHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unlockBtn: { width: 64, minHeight: 56, borderRadius: 22, backgroundColor: 'rgba(79,209,197,0.12)', borderWidth: 1, borderColor: 'rgba(79,209,197,0.5)', alignItems: 'center', justifyContent: 'center', gap: 2 },
  unlockTxt: { color: '#4FD1C5', fontSize: 10.5, fontWeight: '800' },
  toggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, padding: 3 },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  toggleOn: { backgroundColor: '#FFE9A8' },
  toggleTxt: { color: 'rgba(255,255,255,0.8)', fontSize: 11.5, fontWeight: '800' },
  lockWrap: { alignSelf: 'stretch', marginTop: 10 },
  lockBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 14 },
  lockTitle: { color: '#1B1405', fontSize: 15, fontWeight: '800' },
  lockSub: { color: 'rgba(27,20,5,0.7)', fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  lockedRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10, alignSelf: 'stretch', marginTop: 10 },
  deltaBox: { flex: 1, backgroundColor: 'rgba(79,209,197,0.14)', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: 'rgba(79,209,197,0.5)', gap: 2 },
  deltaCap: { color: '#4FD1C5', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  deltaTxt: { color: '#E6FFFB', fontSize: 15, fontWeight: '800' },
  skyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 14 },
  skyIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  skyDir: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3, marginTop: 1 },
  skyAlt: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  skyDeg: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sunTile: { flex: 1, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 3 },
  sunDeg: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], marginTop: 2 },
  sunDir: { fontSize: 11.5, fontWeight: '600' },
  root: { flex: 1 },
  navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  container: { padding: 16, gap: 14 },
  stage: { borderRadius: 34, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 16, alignItems: 'center', overflow: 'hidden', gap: 8 },
  stageGlow: { position: 'absolute', top: 60, width: 320, height: 320, borderRadius: 160, backgroundColor: 'rgba(120,150,255,0.14)' },
  stageTop: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 },
  pillTxt: { color: 'rgba(255,255,255,0.85)', fontSize: 11.5, fontWeight: '700' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dialWrap: { paddingVertical: 12 },
  readout: { alignItems: 'center' },
  degTxt: { color: '#FFFFFF', fontSize: 46, fontWeight: '800', letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  dirTxt: { color: '#FFE9A8', fontSize: 20, fontWeight: '800', marginTop: -2 },
  warn: { fontSize: 12.5, fontWeight: '600', textAlign: 'center' },
  calib: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, padding: 12 },
  calibTxt: { flex: 1, fontSize: 12.5, fontWeight: '600', lineHeight: 17 },
  card: { padding: 18, gap: 14 },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  dirName: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4, flexShrink: 1 },
  dirSub: { fontSize: 13, fontWeight: '600' },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: 18, padding: 13, gap: 3 },
  tileIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileCap: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  tileVal: { fontSize: 14.5, fontWeight: '700', lineHeight: 19 },
  sunHead: { gap: 6 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locTxt: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
});
