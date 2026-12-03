import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { ChevronLeft, Home, Lock, MapPin, Navigation, Sun, Sunrise, Sunset, TriangleAlert, Unlock } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented } from '../src/components/ui';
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
              <View style={styles.pill}>
                <Text style={styles.pillTxt}>{mode === 'true' ? t('உண்மை வடக்கு', 'True north') : t('காந்த வடக்கு', 'Magnetic north')}</Text>
              </View>
            </View>

            <View style={styles.dialWrap}>
              <TamilCompass size={size} heading={heading} sun={sun && sun.alt > -2 ? sun.az : null} lock={lock} tamil={tamil} />
            </View>

            <View style={styles.readout}>
              <Text style={styles.degTxt}>{Math.round(heading) % 360}°</Text>
              <Text style={styles.dirTxt}>{L(dir.ta, dir.en)}</Text>
            </View>

            <View style={styles.actions}>
              <PressScale
                onPress={() => setLock(lock === null ? Math.round(heading) % 360 : null)}
                scaleTo={0.95}
                accessibilityRole="button"
                accessibilityLabel={lock === null ? t('திசையைப் பூட்டு', 'Lock bearing') : t('பூட்டை நீக்கு', 'Clear lock')}
                style={{ flex: 1 }}
              >
                <View style={[styles.actBtn, lock !== null && styles.actBtnOn]}>
                  {lock === null ? <Lock size={16} color="#FFE9A8" /> : <Unlock size={16} color="#0C1330" />}
                  <Text style={[styles.actTxt, lock !== null && { color: '#0C1330' }]}>
                    {lock === null ? t('திசையைப் பூட்டு', 'Lock bearing') : t('பூட்டை நீக்கு', 'Clear lock')}
                  </Text>
                </View>
              </PressScale>
              {lock !== null ? (
                <View style={styles.deltaBox}>
                  <Text style={styles.deltaCap}>{lock}°</Text>
                  <Text style={styles.deltaTxt}>
                    {Math.abs(delta) < 3 ? t('சரியான திசை ✓', 'On course ✓') : delta > 0 ? t(`வலது ${Math.round(delta)}°`, `Right ${Math.round(delta)}°`) : t(`இடது ${Math.round(-delta)}°`, `Left ${Math.round(-delta)}°`)}
                  </Text>
                </View>
              ) : null}
            </View>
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

        <Reveal delay={60}>
          <Segmented<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { id: 'true', label: t('உண்மை வடக்கு', 'True north') },
              { id: 'mag', label: t('காந்த வடக்கு', 'Magnetic') },
            ]}
          />
        </Reveal>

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

        {/* Sun */}
        <Reveal delay={140}>
          <Card style={styles.card}>
            <View style={styles.sunHead}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>{t('கதிரவன் திசை', 'SUN DIRECTION')}</Text>
              <View style={styles.locRow}>
                <MapPin size={12} color={theme.textMuted} />
                <Text style={[styles.locTxt, { color: theme.textMuted }]} numberOfLines={1}>
                  {location.label.split(',')[0]} · {Math.abs(location.lat).toFixed(2)}°{location.lat >= 0 ? 'N' : 'S'} {Math.abs(location.lng).toFixed(2)}°{location.lng >= 0 ? 'E' : 'W'}
                </Text>
              </View>
            </View>
            <View style={styles.tiles}>
              {[
                { Icon: Sunrise, cap: t('உதயம்', 'SUNRISE'), deg: sun?.rise ?? null, color: theme.amber },
                { Icon: Sun, cap: t('இப்போது', 'NOW'), deg: sun && sun.alt > -2 ? sun.az : null, color: theme.gold },
                { Icon: Sunset, cap: t('அஸ்தமனம்', 'SUNSET'), deg: sun?.set ?? null, color: theme.rose },
              ].map(({ Icon, cap, deg, color }) => (
                <View key={cap} style={[styles.sunTile, { backgroundColor: theme.bgSubtle }]}>
                  <Icon size={18} color={color} />
                  <Text style={[styles.tileCap, { color: theme.textMuted }]}>{cap}</Text>
                  <Text style={[styles.sunDeg, { color: theme.textPrimary }]}>{deg == null ? '—' : `${Math.round(deg)}°`}</Text>
                  <Text style={[styles.sunDir, { color: theme.textMuted }]} numberOfLines={1}>
                    {deg == null ? t('வானுக்குக் கீழ்', 'Below horizon') : dName(deg)}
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
  dialWrap: { paddingVertical: 10 },
  readout: { alignItems: 'center' },
  degTxt: { color: '#FFFFFF', fontSize: 46, fontWeight: '800', letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  dirTxt: { color: '#FFE9A8', fontSize: 20, fontWeight: '800', marginTop: -2 },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 8 },
  actBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 18, paddingVertical: 13, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,233,168,0.35)' },
  actBtnOn: { backgroundColor: '#FFE9A8', borderColor: '#FFE9A8' },
  actTxt: { color: '#FFE9A8', fontSize: 14, fontWeight: '800' },
  deltaBox: { backgroundColor: 'rgba(79,209,197,0.16)', borderRadius: 18, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(79,209,197,0.5)' },
  deltaCap: { color: '#4FD1C5', fontSize: 15, fontWeight: '800' },
  deltaTxt: { color: '#E6FFFB', fontSize: 11.5, fontWeight: '700' },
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
  sunTile: { flex: 1, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 3 },
  sunDeg: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], marginTop: 2 },
  sunDir: { fontSize: 11.5, fontWeight: '600' },
});
