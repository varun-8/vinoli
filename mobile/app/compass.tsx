import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { ChevronLeft, Home, Navigation, TriangleAlert } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, Reveal } from '../src/components/ui';
import { TamilCompass } from '../src/components/compass/TamilCompass';
import { DIRS, SHOOLAM_BY_DAY, dirIndex } from '../src/components/compass/directions';

type Status = 'init' | 'live' | 'denied' | 'unavailable';

export default function CompassScreen() {
  const { theme, t, lang } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const size = Math.min(width - 36, 360);
  const [heading, setHeading] = useState(0);
  const [status, setStatus] = useState<Status>('init');
  const tamil = lang === 'ta';
  const shoolam = useMemo(() => SHOOLAM_BY_DAY[new Date().getDay()], []);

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
          const v = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
          setHeading((prev) => (Math.abs(v - prev) < 1 ? prev : v));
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

  const idx = dirIndex(heading);
  const dir = DIRS[idx];
  const sh = DIRS[shoolam];
  const facingShoolam = idx === shoolam;
  const L = (a: string, b: string) => (tamil ? a : b);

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
        <Reveal>
          <View style={styles.stage}>
            <View pointerEvents="none" style={[styles.glow, { width: size + 40, height: size + 40, borderRadius: (size + 40) / 2, backgroundColor: theme.accentBlue + '1F' }]} />
            <TamilCompass size={size} heading={heading} shoolam={shoolam} tamil={tamil} />
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: status === 'live' ? theme.green : status === 'init' ? theme.amber : theme.rose }]} />
            <Text style={[styles.statusTxt, { color: theme.textMuted }]}>
              {status === 'live'
                ? t('நேரடி திசை உணரி · தட்டையாகப் பிடிக்கவும்', 'Live sensor · hold the phone flat')
                : status === 'init'
                  ? t('திசை உணரி தயாராகிறது…', 'Starting sensor…')
                  : status === 'denied'
                    ? t('இட அனுமதி தேவை (அமைப்புகளில் இயக்கவும்)', 'Location permission needed (enable in Settings)')
                    : t('இந்தச் சாதனத்தில் திசை உணரி இல்லை', 'No compass sensor on this device')}
            </Text>
          </View>
        </Reveal>

        <Reveal delay={80}>
          <Card style={styles.card}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('நீங்கள் நோக்கும் திசை', 'YOU ARE FACING')}</Text>
            <View style={styles.heroRow}>
              <Text style={[styles.deg, { color: theme.textPrimary }]}>{Math.round(heading) % 360}°</Text>
              <View style={styles.heroName}>
                <Text style={[styles.dirName, { color: theme.accentBlue }]} numberOfLines={1} adjustsFontSizeToFit>
                  {L(dir.ta, dir.en)}
                </Text>
                <Text style={[styles.dirSub, { color: theme.textMuted }]}>{L(dir.en, dir.ta)}</Text>
              </View>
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

        <Reveal delay={140}>
          <Card style={[styles.card, facingShoolam && { borderColor: theme.rose, borderWidth: 1.5 }]}>
            <View style={styles.soolHead}>
              <View style={[styles.tileIcon, { backgroundColor: theme.rose + '24' }]}>
                <TriangleAlert size={15} color={theme.rose} />
              </View>
              <Text style={[styles.cap, { color: theme.textMuted, flex: 1 }]}>{t('இன்றைய திசை சூலம்', "TODAY'S THISAI SOOLAM")}</Text>
              <View style={[styles.godChip, { backgroundColor: theme.rose + '22' }]}>
                <Text style={[styles.godTxt, { color: theme.rose }]}>{L(sh.ta, sh.en)}</Text>
              </View>
            </View>
            <Text style={[styles.note, { color: facingShoolam ? theme.rose : theme.textMuted }]}>
              {facingShoolam
                ? t('இப்போது சூல திசையை நோக்குகிறீர்கள் — பயணம் தொடங்கும் முன் கவனம்.', 'You are facing the Soolam direction — avoid starting a journey this way.')
                : t('இன்று இந்த திசையில் பயணம் தொடங்குவதைத் தவிர்க்கவும். டயலில் சிவப்பு மணியாகக் குறிக்கப்பட்டுள்ளது.', 'Avoid starting a journey this way today. It is marked by the red gem on the dial.')}
            </Text>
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
  container: { padding: 18, gap: 14 },
  stage: { alignItems: 'center', justifyContent: 'center', paddingVertical: 18 },
  glow: { position: 'absolute' },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusTxt: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  card: { padding: 18, gap: 14 },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  deg: { fontSize: 50, fontWeight: '800', letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  heroName: { flex: 1, alignItems: 'flex-end' },
  dirName: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  dirSub: { fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: 18, padding: 13, gap: 3 },
  tileIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileCap: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  tileVal: { fontSize: 14.5, fontWeight: '700', lineHeight: 19 },
  soolHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  godChip: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  godTxt: { fontSize: 13, fontWeight: '800' },
  note: { fontSize: 12.5, fontWeight: '500', lineHeight: 18 },
});
