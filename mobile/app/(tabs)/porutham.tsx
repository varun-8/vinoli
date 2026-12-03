import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Check, Heart, Minus, RotateCcw, Sparkles, X as XIcon } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computeFullMarriageMatch, PoruthamResult } from '../../src/vedic/porutham';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal, ScreenTitle, Segmented } from '../../src/components/ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/* ---------- Animated pieces ---------- */

/** Two stars drawing together around a beating heart while the match is computed. */
function MatchingLoader({ steps }: { steps: string[] }) {
  const { theme } = useVinnoli();
  const spin = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  const [step, setStep] = useState(0);

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true })
    );
    const beatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1.22, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(beat, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ])
    );
    spinLoop.start();
    beatLoop.start();
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 620);
    return () => {
      spinLoop.stop();
      beatLoop.stop();
      clearInterval(id);
    };
  }, [spin, beat, steps.length]);

  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const counter = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });

  return (
    <Card style={styles.loaderCard}>
      <View style={styles.orbitBox}>
        <View style={[styles.orbitRing, { borderColor: theme.border }]} />
        <Animated.View style={[styles.orbitArm, { transform: [{ rotate: rot }] }]}>
          <Animated.View style={[styles.orbitStar, { backgroundColor: theme.rose, top: -2, transform: [{ rotate: counter }] }]}>
            <Sparkles size={13} color="#FFF" />
          </Animated.View>
          <Animated.View style={[styles.orbitStar, { backgroundColor: theme.green, bottom: -2, transform: [{ rotate: counter }] }]}>
            <Sparkles size={13} color="#FFF" />
          </Animated.View>
        </Animated.View>
        <Animated.View style={{ transform: [{ scale: beat }] }}>
          <Heart size={38} color={theme.rose} fill={theme.rose} />
        </Animated.View>
      </View>
      <Text style={[styles.loaderStep, { color: theme.textPrimary }]}>{steps[step]}</Text>
      <View style={styles.dotsRow}>
        {steps.map((_, i) => (
          <View
            key={i}
            style={[styles.stepDot, { backgroundColor: i <= step ? theme.accentBlue : theme.border, width: i === step ? 18 : 6 }]}
          />
        ))}
      </View>
    </Card>
  );
}

/** Circular score gauge that fills and counts up. */
function ScoreRing({ score, total, color, track }: { score: number; total: number; color: string; track: string }) {
  const { theme } = useVinnoli();
  const size = 150;
  const r = 62;
  const circ = 2 * Math.PI * r;
  const prog = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    prog.setValue(0);
    const id = prog.addListener(({ value }) => setShown(value * score));
    Animated.timing(prog, { toValue: 1, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => prog.removeListener(id);
  }, [score, prog]);

  const offset = prog.interpolate({ inputRange: [0, 1], outputRange: [circ, circ * (1 - Math.min(score / total, 1))] });
  const text = Number.isInteger(score) ? Math.round(shown).toString() : shown.toFixed(1);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={11} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={11}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 38, fontWeight: '800', color: theme.textPrimary, letterSpacing: -1 }}>{text}</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>/ {total}</Text>
        </View>
      </View>
    </View>
  );
}

/** A few hearts that drift upward — only for a good match. */
function FloatingHearts({ color }: { color: string }) {
  const items = useRef(
    [0, 1, 2, 3, 4, 5].map((i) => ({
      v: new Animated.Value(0),
      left: 8 + i * 15 + (i % 2) * 4,
      size: 12 + (i % 3) * 4,
      delay: i * 320,
    }))
  ).current;

  useEffect(() => {
    const loops = items.map((it) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(it.delay),
          Animated.timing(it.v, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(it.v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [items]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((it, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            bottom: 10,
            left: `${it.left}%`,
            opacity: it.v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.8, 0.5, 0] }),
            transform: [
              { translateY: it.v.interpolate({ inputRange: [0, 1], outputRange: [0, -150] }) },
              { translateX: it.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? 10 : -10, 0] }) },
              { scale: it.v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.1] }) },
            ],
          }}
        >
          <Heart size={it.size} color={color} fill={color} />
        </Animated.View>
      ))}
    </View>
  );
}

/** Pops in with a spring after its delay. */
function Pop({ delay, children }: { delay: number; children: React.ReactNode }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
    ]).start();
  }, [delay, s]);
  return <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>;
}

/* ---------- Person input card ---------- */

interface PersonProps {
  tone: [string, string];
  glyph: string;
  title: string;
  namePlaceholder: string;
  name: string;
  setName: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  time: string;
  setTime: (v: string) => void;
  place: PlaceOption | null;
  setPlace: (p: PlaceOption | null) => void;
  onFocusPlace: () => void;
}

function PersonCard(p: PersonProps) {
  const { theme, t } = useVinnoli();
  return (
    <Card style={{ overflow: 'visible' }}>
      <LinearGradient colors={p.tone} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.personHead}>
        <View style={styles.avatar}>
          <Text style={styles.avatarGlyph}>{p.glyph}</Text>
        </View>
        <Text style={styles.personTitle}>{p.title}</Text>
      </LinearGradient>
      <View style={styles.personBody}>
        <TextInput
          value={p.name}
          onChangeText={p.setName}
          placeholder={p.namePlaceholder}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
        />
        <View style={styles.row2}>
          <DatePickerField label={t('பிறந்த தேதி', 'Date')} value={p.date} onChange={p.setDate} />
          <TimePickerField label={t('பிறந்த நேரம்', 'Time')} value={p.time} onChange={p.setTime} />
        </View>
        <PlaceAutocomplete
          label={t('பிறந்த ஊர்', 'Birth Place')}
          value={p.place}
          onFocusInput={p.onFocusPlace}
          onSelect={p.setPlace}
        />
      </View>
    </Card>
  );
}

/* ---------- Screen ---------- */

export default function PoruthamScreen() {
  const { lang, theme, t, savedProfiles, dark } = useVinnoli();
  const insets = useSafeAreaInsets();

  const [brideName, setBrideName] = useState('');
  const [brideDate, setBrideDate] = useState('1996-08-22');
  const [brideTime, setBrideTime] = useState('09:15');
  const [bridePlace, setBridePlace] = useState<PlaceOption | null>(null);

  const [groomName, setGroomName] = useState('');
  const [groomDate, setGroomDate] = useState('1993-04-12');
  const [groomTime, setGroomTime] = useState('06:40');
  const [groomPlace, setGroomPlace] = useState<PlaceOption | null>(null);

  const [fillAs, setFillAs] = useState<'bride' | 'groom'>('groom');
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<PoruthamResult | null>(null);
  const [phase, setPhase] = useState<'form' | 'calculating' | 'result'>('form');
  const [runId, setRunId] = useState(0);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const resultY = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const scrollToY = (y: number) => setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 180);

  const fillFrom = (p: (typeof savedProfiles)[number]) => {
    const place = { label: p.place, lat: p.lat, lng: p.lng, timezone: p.timezone };
    if (fillAs === 'bride') {
      setBrideName(p.name);
      setBrideDate(p.date);
      setBrideTime(p.time);
      setBridePlace(place);
    } else {
      setGroomName(p.name);
      setGroomDate(p.date);
      setGroomTime(p.time);
      setGroomPlace(place);
    }
  };

  const runMatch = () => {
    if (!bridePlace || !groomPlace) {
      setErrorMsg(
        t(
          'மணமகள் மற்றும் மணமகன் இருவரின் பிறந்த ஊரையும் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.',
          'Please select both Bride and Groom birth places from the dropdown.'
        )
      );
      return;
    }
    setErrorMsg('');
    const res = computeFullMarriageMatch(
      {
        name: brideName.trim() || t('மணமகள்', 'Bride'),
        gender: 'female',
        date: brideDate,
        time: brideTime,
        place: bridePlace.label,
        lat: bridePlace.lat,
        lng: bridePlace.lng,
        timezone: bridePlace.timezone,
        ayanamsa: 'lahiri',
      },
      {
        name: groomName.trim() || t('மணமகன்', 'Groom'),
        gender: 'male',
        date: groomDate,
        time: groomTime,
        place: groomPlace.label,
        lat: groomPlace.lat,
        lng: groomPlace.lng,
        timezone: groomPlace.timezone,
        ayanamsa: 'lahiri',
      }
    );
    setResult(res);
    setPhase('calculating');
    setTimeout(() => scrollRef.current?.scrollTo({ y: resultY.current, animated: true }), 120);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRunId((n) => n + 1);
      setPhase('result');
      setTimeout(() => scrollRef.current?.scrollTo({ y: resultY.current, animated: true }), 120);
    }, 2500);
  };

  const reset = () => {
    setPhase('form');
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const steps = [
    t('நட்சத்திரம் & ராசி படிக்கிறது…', 'Reading nakshatra & rasi…'),
    t('10 பொருத்தம் கணிக்கிறது…', 'Weighing the 10 poruthams…'),
    t('செவ்வாய் தோஷம் சரிபார்க்கிறது…', 'Checking Sevvai dosham…'),
    t('தசா சந்தி ஆய்வு…', 'Reviewing dasha sandhi…'),
  ];

  const statusColor = (s: string) => (s === 'match' ? theme.green : s === 'partial' ? theme.amber : theme.rose);
  const statusSoft = (s: string) => (s === 'match' ? theme.greenSoft : s === 'partial' ? theme.amberSoft : theme.roseSoft);
  const bride = brideName.trim() || t('மணமகள்', 'Bride');
  const groom = groomName.trim() || t('மணமகன்', 'Groom');

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.container, { paddingBottom: 64 + Math.max(insets.bottom, 12) + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenTitle
          title={t('திருமணப் பொருத்தம்', '10-Porutham')}
          subtitle={t('பிறந்த விவரங்களைக் கொண்டு 10 பொருத்தம் & தோஷ ஆய்வு', 'Match two charts: 10 poruthams, dosham & dasha')}
        />

        {savedProfiles.length > 0 && (
          <Reveal delay={50} style={{ gap: 8 }}>
            <View style={styles.fillHead}>
              <Text style={[styles.fillLabel, { color: theme.textMuted }]}>{t('சேமித்த ஜாதகத்திலிருந்து நிரப்பு', 'Quick fill from saved charts')}</Text>
            </View>
            <Segmented
              options={[
                { id: 'groom', label: t('மணமகன்', 'As Groom') },
                { id: 'bride', label: t('மணமகள்', 'As Bride') },
              ]}
              value={fillAs}
              onChange={setFillAs}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
              {savedProfiles.map((p) => (
                <PressScale
                  key={p.id}
                  onPress={() => fillFrom(p)}
                  style={[styles.chip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accentBlue }}>{p.name}</Text>
                </PressScale>
              ))}
            </ScrollView>
          </Reveal>
        )}

        <Reveal delay={100} style={{ zIndex: 30 }}>
          <PersonCard
            tone={dark ? ['#B8456B', '#7E2848'] : ['#E5527E', '#B02A5C']}
            glyph="♀"
            title={t('மணமகள் விபரம்', 'Bride')}
            namePlaceholder={t('மணமகள் பெயர்…', 'Bride name…')}
            name={brideName}
            setName={setBrideName}
            date={brideDate}
            setDate={setBrideDate}
            time={brideTime}
            setTime={setBrideTime}
            place={bridePlace}
            setPlace={setBridePlace}
            onFocusPlace={() => scrollToY(260)}
          />
        </Reveal>

        <Reveal delay={150} style={styles.linkRow}>
          <View style={[styles.linkLine, { backgroundColor: theme.border }]} />
          <View style={[styles.linkHeart, { backgroundColor: theme.roseSoft }]}>
            <Heart size={16} color={theme.rose} fill={theme.rose} />
          </View>
          <View style={[styles.linkLine, { backgroundColor: theme.border }]} />
        </Reveal>

        <Reveal delay={200} style={{ zIndex: 20 }}>
          <PersonCard
            tone={dark ? ['#238A68', '#175E5E'] : ['#2FA37A', '#1B7C7C']}
            glyph="♂"
            title={t('மணமகன் விபரம்', 'Groom')}
            namePlaceholder={t('மணமகன் பெயர்…', 'Groom name…')}
            name={groomName}
            setName={setGroomName}
            date={groomDate}
            setDate={setGroomDate}
            time={groomTime}
            setTime={setGroomTime}
            place={groomPlace}
            setPlace={setGroomPlace}
            onFocusPlace={() => scrollToY(560)}
          />
        </Reveal>

        {errorMsg ? <Text style={{ color: theme.rose, fontSize: 12, fontWeight: '600' }}>{errorMsg}</Text> : null}

        <PressScale onPress={runMatch} scaleTo={0.98} disabled={phase === 'calculating'}>
          <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.matchBtn}>
            <Heart size={18} color="#FFF" fill="#FFF" />
            <Text style={styles.matchBtnText}>
              {phase === 'result' ? t('மீண்டும் கணி', 'Match again') : t('பொருத்தம் பார்', 'Check compatibility')}
            </Text>
          </LinearGradient>
        </PressScale>

        <View onLayout={(e) => (resultY.current = e.nativeEvent.layout.y - 12)} style={{ gap: 14 }}>
          {phase === 'calculating' ? (
            <Reveal distance={16}>
              <MatchingLoader steps={steps} />
            </Reveal>
          ) : null}

          {phase === 'result' && result ? (
            <View key={runId} style={{ gap: 14 }}>
              {/* Verdict */}
              <Reveal distance={18} duration={480}>
                <LinearGradient
                  colors={
                    result.isMatched
                      ? dark ? ['#1C7F58', '#0F5F5B'] : ['#1F9D6B', '#127A74']
                      : dark ? ['#B7740C', '#8F430C'] : ['#E0910F', '#C2570F']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.verdictCard}
                >
                  {result.isMatched ? <FloatingHearts color="rgba(255,255,255,0.7)" /> : null}
                  <View style={styles.coupleRow}>
                    <View style={styles.coupleSide}>
                      <View style={styles.coupleAvatar}>
                        <Text style={styles.avatarGlyph}>♀</Text>
                      </View>
                      <Text style={styles.coupleName} numberOfLines={1}>{bride}</Text>
                      <Text style={styles.coupleStar} numberOfLines={1}>
                        {lang === 'ta' ? `${result.brideNakTa} · ${result.brideRasiTa}` : `${result.brideNakTa} · ${result.brideRasiTa}`}
                      </Text>
                    </View>
                    <Pop delay={300}>
                      <Heart size={26} color="#FFF" fill="#FFF" />
                    </Pop>
                    <View style={styles.coupleSide}>
                      <View style={styles.coupleAvatar}>
                        <Text style={styles.avatarGlyph}>♂</Text>
                      </View>
                      <Text style={styles.coupleName} numberOfLines={1}>{groom}</Text>
                      <Text style={styles.coupleStar} numberOfLines={1}>
                        {result.groomNakTa} · {result.groomRasiTa}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    <ScoreRing score={result.totalScore} total={10} color="#FFFFFF" track="rgba(255,255,255,0.25)" />
                  </View>

                  <View style={styles.segRow}>
                    {result.items.map((it, i) => (
                      <Pop key={it.id} delay={500 + i * 90}>
                        <View
                          style={[
                            styles.seg,
                            {
                              backgroundColor:
                                it.status === 'match' ? '#FFFFFF' : it.status === 'partial' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)',
                            },
                          ]}
                        />
                      </Pop>
                    ))}
                  </View>

                  <Text style={styles.verdictText}>{t(result.verdictTa, result.verdictEn)}</Text>
                </LinearGradient>
              </Reveal>

              {/* Dosham */}
              {result.sevvaiSummary ? (
                <Reveal delay={200} distance={14}>
                  <Card style={styles.doshaCard}>
                    <View style={styles.doshaHead}>
                      <View style={[styles.doshaIcon, { backgroundColor: theme.amberSoft }]}>
                        <Sparkles size={16} color={theme.amber} />
                      </View>
                      <Text style={[styles.overline, { color: theme.textMuted }]}>
                        {t('செவ்வாய் தோஷம் & தசா சந்தி', 'SEVVAI DOSHAM & DASHA SANDHI')}
                      </Text>
                    </View>
                    <Text style={[styles.doshaMain, { color: theme.textPrimary }]}>
                      {lang === 'ta' ? result.sevvaiSummary.noteTa : result.sevvaiSummary.noteEn}
                    </Text>
                    <View style={[styles.doshaLine, { backgroundColor: theme.bgSubtle }]}>
                      <Text style={[styles.doshaWho, { color: theme.rose }]}>{bride}</Text>
                      <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                        {lang === 'ta' ? result.sevvaiSummary.bride.noteTa : result.sevvaiSummary.bride.noteEn}
                      </Text>
                    </View>
                    <View style={[styles.doshaLine, { backgroundColor: theme.bgSubtle }]}>
                      <Text style={[styles.doshaWho, { color: theme.green }]}>{groom}</Text>
                      <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                        {lang === 'ta' ? result.sevvaiSummary.groom.noteTa : result.sevvaiSummary.groom.noteEn}
                      </Text>
                    </View>
                    <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                      {lang === 'ta' ? result.dashaSandhiNoteTa : result.dashaSandhiNoteEn}
                    </Text>
                  </Card>
                </Reveal>
              ) : null}

              {/* Porutham list */}
              <Text style={[styles.overline, { color: theme.textMuted, paddingHorizontal: 4 }]}>
                {t('10 பொருத்தங்கள்', 'THE 10 PORUTHAMS')}
              </Text>
              {result.items.map((item, idx) => (
                <Reveal key={item.id} delay={250 + idx * 80} distance={14}>
                  <Card style={styles.itemCard}>
                    <Pop delay={350 + idx * 80}>
                      <View style={[styles.itemIcon, { backgroundColor: statusSoft(item.status) }]}>
                        {item.status === 'match' ? (
                          <Check size={16} color={statusColor(item.status)} strokeWidth={3} />
                        ) : item.status === 'partial' ? (
                          <Minus size={16} color={statusColor(item.status)} strokeWidth={3} />
                        ) : (
                          <XIcon size={16} color={statusColor(item.status)} strokeWidth={3} />
                        )}
                      </View>
                    </Pop>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.itemTop}>
                        <Text style={[styles.itemTitle, { color: theme.textPrimary }]}>
                          {lang === 'ta' ? item.nameTa : item.nameEn}
                          {item.critical ? ' ★' : ''}
                        </Text>
                        <Text style={[styles.badge, { backgroundColor: statusSoft(item.status), color: statusColor(item.status) }]}>
                          {item.status === 'match' ? t('உண்டு', 'Match') : item.status === 'partial' ? t('மத்திமம்', 'Partial') : t('இல்லை', 'Avoid')}
                        </Text>
                      </View>
                      <Text style={[styles.itemNote, { color: theme.textMuted }]}>{lang === 'ta' ? item.noteTa : item.noteEn}</Text>
                    </View>
                  </Card>
                </Reveal>
              ))}

              <Pressable onPress={reset} style={styles.resetBtn}>
                <RotateCcw size={14} color={theme.accentBlue} />
                <Text style={{ color: theme.accentBlue, fontSize: 13, fontWeight: '700' }}>{t('விபரங்களை மாற்று', 'Edit details')}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14 },
  fillHead: { paddingHorizontal: 2 },
  fillLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  strip: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  personHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarGlyph: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  personTitle: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  personBody: { padding: 14, gap: 11 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: -4 },
  linkLine: { flex: 1, height: StyleSheet.hairlineWidth },
  linkHeart: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  matchBtn: { borderRadius: 18, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  matchBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  overline: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  loaderCard: { padding: 24, alignItems: 'center', gap: 14 },
  orbitBox: { width: 130, height: 130, alignItems: 'center', justifyContent: 'center' },
  orbitRing: { position: 'absolute', width: 108, height: 108, borderRadius: 54, borderWidth: 1.5, borderStyle: 'dashed' },
  orbitArm: { position: 'absolute', width: 120, height: 120 },
  orbitStar: { position: 'absolute', alignSelf: 'center', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  loaderStep: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  stepDot: { height: 6, borderRadius: 3 },
  verdictCard: { borderRadius: 26, padding: 20, gap: 16, overflow: 'hidden' },
  coupleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  coupleSide: { flex: 1, alignItems: 'center', gap: 3 },
  coupleAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  coupleName: { color: '#FFF', fontSize: 14, fontWeight: '800', maxWidth: '100%' },
  coupleStar: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600', maxWidth: '100%' },
  segRow: { flexDirection: 'row', gap: 5, justifyContent: 'center' },
  seg: { width: 22, height: 6, borderRadius: 3 },
  verdictText: { color: '#FFF', fontSize: 16, fontWeight: '800', textAlign: 'center', lineHeight: 23 },
  doshaCard: { padding: 16, gap: 10 },
  doshaHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doshaIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doshaMain: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  doshaLine: { borderRadius: 12, padding: 10, gap: 3 },
  doshaWho: { fontSize: 11.5, fontWeight: '800' },
  doshaTxt: { fontSize: 12, lineHeight: 18 },
  itemCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  itemIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemTitle: { fontSize: 14, fontWeight: '800', flex: 1 },
  itemNote: { fontSize: 12, lineHeight: 18 },
  badge: { fontSize: 11, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  resetBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
});
