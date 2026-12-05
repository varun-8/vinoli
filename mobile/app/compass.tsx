import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { ChevronLeft, LockKeyhole, LockKeyholeOpen, Moon, Sun } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented } from '../src/components/ui';
import { TamilCompass } from '../src/components/compass/TamilCompass';
import { DIRS, dirIndex } from '../src/components/compass/directions';
import { SunBearings, sunBearings } from '../src/components/compass/sun';
import { VastuWheel } from '../src/components/compass/VastuWheel';
import { FIT_COLOR, FIT_LABEL, VASTU_ITEMS, VastuItemId, ZONES, fitOf, zoneIndex } from '../src/components/compass/vastu';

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
  const [view, setView] = useState<'compass' | 'vastu'>('compass');
  const [itemId, setItemId] = useState<VastuItemId>('pooja');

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
  const vastu = view === 'vastu';
  const item = VASTU_ITEMS.find((i) => i.id === itemId) ?? VASTU_ITEMS[0];
  const zi = zoneIndex(heading);
  const zone = ZONES[zi];
  const fits = ZONES.map((_, i) => fitOf(item, i));
  const fit = fits[zi];
  const zName = (i: number) => (tamil ? ZONES[i].ta : ZONES[i].en);
  const idealList = item.ideal.map(zName).join(' · ');
  const avoidList = item.avoid.map(zName).join(' · ');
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


  const renderVastu = () => {
    const col = FIT_COLOR[fit];
    return (
      <>
        <Reveal delay={60}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.itemRow}>
            {VASTU_ITEMS.map((it) => {
              const on = it.id === itemId;
              return (
                <Pressable key={it.id} onPress={() => setItemId(it.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.itemChip, { borderColor: on ? theme.accentBlue : theme.border, backgroundColor: on ? theme.accentBlueSoft : theme.bgSurface }]}>
                  <Text style={{ fontSize: 17 }}>{it.emoji}</Text>
                  <Text style={{ color: on ? theme.accentBlue : theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{L(it.ta, it.en)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Reveal>

        <Reveal delay={100}>
          <Card style={[styles.card, { borderLeftWidth: 5, borderLeftColor: col }]}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{item.emoji} {L(item.ta, item.en).toUpperCase()} · {t('இந்தத் திசையில்', 'IN THIS ZONE')}</Text>
            <View style={styles.nameRow}>
              <Text style={[styles.dirName, { color: theme.textPrimary, fontSize: 24 }]} numberOfLines={1} adjustsFontSizeToFit>{zName(zi)}</Text>
              <View style={[styles.verdict, { backgroundColor: col + '24' }]}>
                <Text style={{ color: col, fontSize: 12.5, fontWeight: '900' }}>{L(FIT_LABEL[fit].ta, FIT_LABEL[fit].en)}</Text>
              </View>
            </View>
            <Text style={[styles.zoneFor, { color: theme.textMuted }]}>
              {zone.godTa ? `${L(zone.godTa, zone.godEn!)} · ` : ''}{L(zone.forTa, zone.forEn)}
            </Text>
            <View style={[styles.rule, { backgroundColor: theme.border }]} />
            <View style={{ gap: 8 }}>
              <View style={styles.fitRow}>
                <View style={[styles.fitDot, { backgroundColor: FIT_COLOR.ideal }]} />
                <Text style={[styles.fitTxt, { color: theme.textPrimary }]}><Text style={{ fontWeight: '800' }}>{t('சிறந்த இடம்: ', 'Best: ')}</Text>{idealList}</Text>
              </View>
              <View style={styles.fitRow}>
                <View style={[styles.fitDot, { backgroundColor: FIT_COLOR.avoid }]} />
                <Text style={[styles.fitTxt, { color: theme.textPrimary }]}><Text style={{ fontWeight: '800' }}>{t('தவிர்க்க: ', 'Avoid: ')}</Text>{avoidList}</Text>
              </View>
            </View>
            <View style={[styles.tipBox, { backgroundColor: theme.bgSubtle }]}>
              <Text style={[styles.tipTxt, { color: theme.textPrimary }]}>🧭 {L(item.faceTa, item.faceEn)}</Text>
              <Text style={[styles.tipTxt, { color: theme.textMuted }]}>{L(item.whyTa, item.whyEn)}</Text>
            </View>
          </Card>
        </Reveal>

        <Reveal delay={140}>
          <Card style={styles.card}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>{t('16 மண்டலங்கள்', 'ALL 16 ZONES')}</Text>
            <View style={{ gap: 2 }}>
              {ZONES.map((z, i) => (
                <View key={z.en} style={[styles.zRow, i === zi && { backgroundColor: theme.bgSubtle }]}>
                  <View style={[styles.fitDot, { backgroundColor: FIT_COLOR[fits[i]] }]} />
                  <Text style={[styles.zName, { color: theme.textPrimary }]} numberOfLines={1}>{L(z.ta, z.en)}</Text>
                  <Text style={[styles.zFor, { color: theme.textMuted }]} numberOfLines={1}>{z.godTa ? L(z.godTa, z.godEn!) : L(z.forTa, z.forEn)}</Text>
                </View>
              ))}
            </View>
          </Card>
        </Reveal>

        <Text style={[styles.disclaimer, { color: theme.textMuted }]}>
          {t('வாஸ்து மரபுகளுக்கு ஏற்ப மாறுபடும்; இது ஒரு வழிகாட்டி மட்டுமே. கட்டமைப்பு மாற்றங்களுக்கு முன் வாஸ்து நிபுணரை அணுகவும். உலோகப் பொருட்கள் அருகில் இருந்தால் ஃபோன் திசை சற்று மாறலாம்.', 'Vastu traditions differ, so treat this as a guide, not a rule. Consult a Vastu practitioner before structural changes. Metal or electronics nearby can skew the phone compass.')}
        </Text>
      </>
    );
  };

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
        <Segmented
          options={[
            { id: 'compass', label: t('திசைகாட்டி', 'Compass') },
            { id: 'vastu', label: t('வாஸ்து முறை', 'Vastu mode') },
          ]}
          value={view}
          onChange={setView}
        />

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
              {vastu ? (
                <VastuWheel size={size} heading={heading} fits={fits} current={zi} tamil={tamil} />
              ) : (
                <TamilCompass size={size} heading={heading} sun={showSun && sunUp ? sun!.az : null} moon={showMoon && moonUp ? { az: sun!.moonAz, waxing: sun!.moonWaxing } : null} lock={lock} tamil={tamil} />
              )}
            </View>

            <View style={styles.readout}>
              <Text style={styles.degTxt}>{Math.round(heading) % 360}°</Text>
              <Text style={styles.dirTxt}>{vastu ? L(zone.ta, zone.en) : L(dir.ta, dir.en)}</Text>
            </View>

            {vastu ? null : <View style={styles.bodyChips}>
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
                    <Icon size={12} color={on ? '#0C1330' : 'rgba(255,255,255,0.6)'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bodyName, !on && { opacity: 0.55 }]} numberOfLines={1}>{name}</Text>
                    <Text style={[styles.bodyWhere, !on && { opacity: 0.55 }]} numberOfLines={1}>
                      {az == null ? '—' : up ? `${dName(az)} ${Math.round(az)}°` : t('கீழே', 'Below')}
                    </Text>
                  </View>
                  <View style={[styles.sw, on && { backgroundColor: color }]}>
                    <View style={[styles.swKnob, on && { alignSelf: 'flex-end' }]} />
                  </View>
                </Pressable>
              ))}
            </View>}

            {vastu ? null : lock === null ? (
              <PressScale onPress={() => setLock(Math.round(heading) % 360)} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={t('திசையைப் பூட்டு', 'Lock bearing')} style={styles.lockWrap}>
                <LinearGradient colors={['#FFF1C2', '#F2B84B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.lockBtn}>
                  <View style={styles.lockIcon}>
                    <LockKeyholeOpen size={18} color="#FFE9A8" strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lockTitle} numberOfLines={1}>{t('திசையைப் பூட்டு', 'Lock this bearing')}</Text>
                    <Text style={styles.lockSub} numberOfLines={1}>{t('இடம்/வலம் வழிகாட்டும்', 'Get left / right guidance')}</Text>
                  </View>
                  <Text style={styles.lockDeg}>{Math.round(heading) % 360}°</Text>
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
                    <LockKeyholeOpen size={18} color="#4FD1C5" strokeWidth={2.2} />
                    <Text style={styles.unlockTxt}>{t('நீக்கு', 'Clear')}</Text>
                  </View>
                </PressScale>
              </View>
            )}
            {vastu ? (
              <Text style={styles.vastuHint}>
                {t('அறையின் நடுவில் நின்று, ஃபோனின் மேற்பகுதியை நீங்கள் சோதிக்கும் பக்கம் நோக்கிப் பிடியுங்கள்.', 'Stand in the middle of the room and point the top of the phone at the wall, corner or door you want to check.')}
              </Text>
            ) : null}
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
            <Text style={{ fontSize: 16 }}>⚠️</Text>
            <Text style={[styles.calibTxt, { color: theme.textPrimary }]}>
              {t('துல்லியம் குறைவு. ஃபோனை காற்றில் 8 வடிவில் சுழற்றி சரிசெய்யவும்.', 'Low accuracy. Move the phone in a figure-8 to calibrate.')}
            </Text>
          </View>
        ) : null}

        {vastu ? renderVastu() : null}

        {/* Facing */}
        {vastu ? null : <Reveal delay={100}>
          <Card style={styles.card}>
            <Text style={[styles.cap, { color: theme.textMuted }]}>🧭 {t('நீங்கள் நோக்கும் திசை', 'YOU ARE FACING')}</Text>
            <View style={styles.nameRow}>
              <Text style={[styles.dirName, { color: theme.accentBlue }]} numberOfLines={1} adjustsFontSizeToFit>
                {L(dir.ta, dir.en)}
              </Text>
              <Text style={[styles.dirSub, { color: theme.textMuted }]}>{L(dir.en, dir.ta)}</Text>
            </View>
            <View style={styles.tiles}>
              <View style={[styles.tile, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.tileIcon, { backgroundColor: theme.gold + '26' }]}>
                  <Text style={styles.emo}>🧿</Text>
                </View>
                <Text style={[styles.tileCap, { color: theme.textMuted }]}>{t('திசை அதிபதி', 'GUARDIAN')}</Text>
                <Text style={[styles.tileVal, { color: theme.textPrimary }]} numberOfLines={1}>
                  {L(dir.godTa, dir.godEn)}
                </Text>
              </View>
              <View style={[styles.tile, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.tileIcon, { backgroundColor: theme.accentBlueSoft }]}>
                  <Text style={styles.emo}>🏠</Text>
                </View>
                <Text style={[styles.tileCap, { color: theme.textMuted }]}>{t('வாஸ்து', 'VASTU')}</Text>
                <Text style={[styles.tileVal, { color: theme.textPrimary }]} numberOfLines={2}>
                  {L(dir.useTa, dir.useEn)}
                </Text>
              </View>
            </View>
          </Card>
        </Reveal>}

        {/* Sky now */}
        {vastu ? null : <Reveal delay={140}>
          <Card style={styles.card}>
            <View style={styles.sunHead}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>✨ {t('வானில் இப்போது', 'IN THE SKY NOW')}</Text>
              <View style={styles.locRow}>
                <Text style={{ fontSize: 12 }}>📍</Text>
                <Text style={[styles.locTxt, { color: theme.textMuted }]} numberOfLines={1}>
                  {location.label.split(',')[0]} · {Math.abs(location.lat).toFixed(2)}°{location.lat >= 0 ? 'N' : 'S'} {Math.abs(location.lng).toFixed(2)}°{location.lng >= 0 ? 'E' : 'W'}
                </Text>
              </View>
            </View>

            {[
              { key: 'sun', emoji: '☀️', color: '#F5A524', name: t('சூரியன்', 'Sun'), az: sun?.az, alt: sun?.alt },
              { key: 'moon', emoji: '🌙', color: '#7C93E8', name: t('சந்திரன்', 'Moon'), az: sun?.moonAz, alt: sun?.moonAlt },
            ].map(({ key, emoji, color, name, az, alt }) => (
              <View key={key} style={[styles.skyRow, { backgroundColor: theme.bgSubtle }]}>
                <View style={[styles.skyIcon, { backgroundColor: color + '26' }]}>
                  <Text style={{ fontSize: 24 }}>{emoji}</Text>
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
                { emoji: '🌅', cap: t('சூரிய உதயம்', 'SUNRISE'), deg: sun?.rise ?? null, color: theme.amber },
                { emoji: '🌇', cap: t('சூரிய அஸ்தமனம்', 'SUNSET'), deg: sun?.set ?? null, color: theme.rose },
              ].map(({ emoji, cap, deg }) => (
                <View key={cap} style={[styles.sunTile, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={{ fontSize: 22 }}>{emoji}</Text>
                  <Text style={[styles.tileCap, { color: theme.textMuted }]}>{cap}</Text>
                  <Text style={[styles.sunDeg, { color: theme.textPrimary }]}>{deg == null ? '—' : `${Math.round(deg)}°`}</Text>
                  <Text style={[styles.sunDir, { color: theme.textMuted }]} numberOfLines={1}>
                    {dName(deg)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        </Reveal>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  vastuHint: { color: 'rgba(255,255,255,0.78)', fontSize: 11.5, fontWeight: '600', textAlign: 'center', lineHeight: 16, marginTop: 4, paddingHorizontal: 6 },
  itemRow: { gap: 8, paddingRight: 8 },
  itemChip: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 9 },
  verdict: { borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 },
  zoneFor: { fontSize: 13, fontWeight: '600', marginTop: -6 },
  rule: { height: StyleSheet.hairlineWidth },
  fitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  fitDot: { width: 9, height: 9, borderRadius: 5, marginTop: 5 },
  fitTxt: { flex: 1, fontSize: 13, lineHeight: 19 },
  tipBox: { borderRadius: 14, padding: 12, gap: 6 },
  tipTxt: { fontSize: 12.5, lineHeight: 18, fontWeight: '600' },
  zRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10 },
  zName: { fontSize: 13, fontWeight: '800', flex: 1 },
  zFor: { fontSize: 11.5, fontWeight: '600', maxWidth: '48%' },
  disclaimer: { fontSize: 11, lineHeight: 16, textAlign: 'center', paddingHorizontal: 8 },
  emo: { fontSize: 16 },
  bodyChips: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, marginTop: 4 },
  bodyChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  bodyIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bodyName: { color: 'rgba(255,255,255,0.65)', fontSize: 9.5, fontWeight: '800' },
  bodyWhere: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  sw: { width: 26, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.18)', padding: 2, justifyContent: 'center' },
  swKnob: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFFFFF', alignSelf: 'flex-start' },
  lockDeg: { color: '#1B1405', fontSize: 15, fontWeight: '800' },
  lockIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#0C1330', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,233,168,0.6)' },
  lockedHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unlockBtn: { width: 60, height: 56, borderRadius: 18, backgroundColor: 'rgba(79,209,197,0.12)', borderWidth: 1, borderColor: 'rgba(79,209,197,0.5)', alignItems: 'center', justifyContent: 'center', gap: 2 },
  unlockTxt: { color: '#4FD1C5', fontSize: 10.5, fontWeight: '800' },
  toggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, padding: 3 },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  toggleOn: { backgroundColor: '#FFE9A8' },
  toggleTxt: { color: 'rgba(255,255,255,0.8)', fontSize: 11.5, fontWeight: '800' },
  lockWrap: { alignSelf: 'stretch', marginTop: 10 },
  lockBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, height: 56, paddingLeft: 10, paddingRight: 16 },
  lockTitle: { color: '#1B1405', fontSize: 14, fontWeight: '800' },
  lockSub: { color: 'rgba(27,20,5,0.7)', fontSize: 11, fontWeight: '600' },
  lockedRow: { flexDirection: 'row', alignItems: 'stretch', gap: 8, alignSelf: 'stretch', marginTop: 10, height: 56 },
  deltaBox: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(79,209,197,0.14)', borderRadius: 18, paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(79,209,197,0.5)', gap: 2 },
  deltaCap: { color: '#4FD1C5', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  deltaTxt: { color: '#E6FFFB', fontSize: 14, fontWeight: '800' },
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
