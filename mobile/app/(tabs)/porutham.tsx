import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { ArrowRight, Check, CheckCircle2, Heart, Minus, Pencil, ScrollText, ShieldAlert, Sparkles, X as XIcon } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computeFullMarriageMatch, PoruthamResult } from '../../src/vedic/porutham';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal, StateView } from '../../src/components/ui';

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

/* ---------- Helpers ---------- */

type Who = 'bride' | 'groom';

const splitName = (full: string) => {
  const i = full.indexOf(' (');
  return i < 0 ? { main: full, sub: '' } : { main: full.slice(0, i), sub: full.slice(i + 2).replace(/\)$/, '') };
};

/* ---------- Screen ---------- */

export default function PoruthamScreen() {
  const { lang, theme, t, savedProfiles } = useVinnoli();
  const insets = useSafeAreaInsets();

  const [brideName, setBrideName] = useState('');
  const [brideDate, setBrideDate] = useState('1996-08-22');
  const [brideTime, setBrideTime] = useState('09:15');
  const [bridePlace, setBridePlace] = useState<PlaceOption | null>(null);

  const [groomName, setGroomName] = useState('');
  const [groomDate, setGroomDate] = useState('1993-04-12');
  const [groomTime, setGroomTime] = useState('06:40');
  const [groomPlace, setGroomPlace] = useState<PlaceOption | null>(null);

  const [active, setActive] = useState<Who>('bride');
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<PoruthamResult | null>(null);
  const [phase, setPhase] = useState<'form' | 'calculating' | 'result'>('form');
  const [runId, setRunId] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const scrollToY = (y: number) => setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 180);
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const fillFrom = (p: (typeof savedProfiles)[number]) => {
    const place = { label: p.place, lat: p.lat, lng: p.lng, timezone: p.timezone };
    if (active === 'bride') {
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
    setErrorMsg('');
  };

  const bothReady = !!bridePlace && !!groomPlace;

  const runMatch = () => {
    if (!bridePlace || !groomPlace) {
      setErrorMsg(
        t(
          'மணமகள் மற்றும் மணமகன் இருவரின் பிறந்த ஊரையும் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.',
          'Please select both Bride and Groom birth places from the dropdown.'
        )
      );
      setActive(!bridePlace ? 'bride' : 'groom');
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
    setOpenId(res.items.find((i) => i.status === 'mismatch')?.id ?? null);
    setPhase('calculating');
    toTop();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRunId((n) => n + 1);
      setPhase('result');
      toTop();
    }, 2500);
  };

  const editDetails = () => {
    setPhase('form');
    toTop();
  };

  const steps = [
    t('நட்சத்திரம் & ராசி படிக்கிறது…', 'Reading nakshatra & rasi…'),
    t('10 பொருத்தம் கணிக்கிறது…', 'Weighing the 10 poruthams…'),
    t('செவ்வாய் தோஷம் சரிபார்க்கிறது…', 'Checking Sevvai dosham…'),
    t('தசா சந்தி ஆய்வு…', 'Reviewing dasha sandhi…'),
  ];

  const statusColor = (s: string) => (s === 'match' ? theme.green : s === 'partial' ? theme.amber : theme.rose);
  const statusSoft = (s: string) => (s === 'match' ? theme.greenSoft : s === 'partial' ? theme.amberSoft : theme.roseSoft);
  const statusLabel = (s: string) =>
    s === 'match' ? t('உண்டு', 'Match') : s === 'partial' ? t('மத்திமம்', 'Partial') : t('இல்லை', 'Avoid');
  const statusIcon = (s: string, size = 15) =>
    s === 'match' ? (
      <Check size={size} color={statusColor(s)} strokeWidth={3} />
    ) : s === 'partial' ? (
      <Minus size={size} color={statusColor(s)} strokeWidth={3} />
    ) : (
      <XIcon size={size} color={statusColor(s)} strokeWidth={3} />
    );

  const bride = brideName.trim() || t('மணமகள்', 'Bride');
  const groom = groomName.trim() || t('மணமகன்', 'Groom');
  const heroColors = theme.gradientHero;
  const counts = {
    match: result?.items.filter((i) => i.status === 'match').length ?? 0,
    partial: result?.items.filter((i) => i.status === 'partial').length ?? 0,
    mismatch: result?.items.filter((i) => i.status === 'mismatch').length ?? 0,
  };

  const person = (who: Who) =>
    who === 'bride'
      ? { name: brideName, setName: setBrideName, date: brideDate, setDate: setBrideDate, time: brideTime, setTime: setBrideTime, place: bridePlace, setPlace: setBridePlace }
      : { name: groomName, setName: setGroomName, date: groomDate, setDate: setGroomDate, time: groomTime, setTime: setGroomTime, place: groomPlace, setPlace: setGroomPlace };
  const cur = person(active);
  const tone = active === 'bride' ? theme.brideTone : theme.groomTone;

  const mandatory = result?.items.filter((i) => i.critical) ?? [];
  const others = result?.items.filter((i) => !i.critical) ?? [];

  const personTab = (who: Who) => {
    const isActive = active === who;
    const p = person(who);
    const ready = !!p.place;
    const tn = who === 'bride' ? theme.brideTone : theme.groomTone;
    return (
      <Pressable
        onPress={() => setActive(who)}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        style={[styles.tab, { backgroundColor: isActive ? theme.bgSurface : 'rgba(255,255,255,0.16)', shadowOpacity: isActive ? 0.18 : 0 }]}
      >
        <LinearGradient colors={tn} style={styles.tabAvatar}>
          <Text style={styles.tabGlyph}>{who === 'bride' ? '♀' : '♂'}</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={{ color: isActive ? theme.textPrimary : '#FFF', fontSize: 14, fontWeight: '800' }} numberOfLines={1}>
            {who === 'bride' ? bride : groom}
          </Text>
          <Text style={{ color: isActive ? theme.textMuted : 'rgba(255,255,255,0.8)', fontSize: 11 }} numberOfLines={1}>
            {ready ? p.place!.label.split(',')[0] : t('ஊர் தேவை', 'Place needed')}
          </Text>
        </View>
        {ready ? <CheckCircle2 size={18} color={isActive ? theme.green : '#FFF'} /> : null}
      </Pressable>
    );
  };

  const selected = openId ? result?.items.find((x) => x.id === openId) : undefined;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bgCanvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 64 + Math.max(insets.bottom, 12) + 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <LinearGradient colors={heroColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <Heart pointerEvents="none" size={170} color="rgba(255,255,255,0.08)" fill="rgba(255,255,255,0.08)" style={styles.heroMark} />
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Heart size={22} color="#FFF" fill="#FFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>{t('திருமணப் பொருத்தம்', '10-Porutham')}</Text>
              <Text style={styles.heroSub}>{t('10 பொருத்தம் · செவ்வாய் தோஷம் · தசா சந்தி', '10 poruthams · Sevvai dosham · Dasha sandhi')}</Text>
            </View>
          </View>
          {phase === 'form' ? (
            <View style={styles.tabRow}>
              <React.Fragment key="b">{personTab('bride')}</React.Fragment>
              <React.Fragment key="g">{personTab('groom')}</React.Fragment>
            </View>
          ) : null}
        </LinearGradient>

        <View style={styles.body}>
          {phase === 'form' ? (
            <>
              {savedProfiles.length > 0 ? (
                <Reveal delay={30} style={{ gap: 8 }}>
                  <Text style={[styles.overline, { color: theme.textMuted }]}>
                    {t('சேமித்த ஜாதகத்திலிருந்து நிரப்பு', 'QUICK FILL FROM SAVED CHARTS')} · {active === 'bride' ? t('மணமகள்', 'BRIDE') : t('மணமகன்', 'GROOM')}
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                    {savedProfiles.map((p) => (
                      <PressScale
                        key={p.id}
                        onPress={() => fillFrom(p)}
                        style={[styles.chip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.accentBlue }}>{p.name}</Text>
                      </PressScale>
                    ))}
                  </ScrollView>
                </Reveal>
              ) : null}

              <Reveal key={active} delay={40} distance={10} style={{ zIndex: 30 }}>
                <Card style={styles.formCard}>
                  <View style={styles.formHead}>
                    <LinearGradient colors={tone} style={styles.formAvatar}>
                      <Text style={styles.tabGlyph}>{active === 'bride' ? '♀' : '♂'}</Text>
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.formTitle, { color: theme.textPrimary }]}>
                        {active === 'bride' ? t('மணமகள் விபரம்', 'Bride details') : t('மணமகன் விபரம்', 'Groom details')}
                      </Text>
                      <Text style={[styles.formHint, { color: theme.textMuted }]}>
                        {t('துல்லியமான நேரம் முக்கியம்', 'An accurate birth time matters')}
                      </Text>
                    </View>
                  </View>
                  <TextInput
                    value={cur.name}
                    onChangeText={cur.setName}
                    placeholder={active === 'bride' ? t('மணமகள் பெயர்…', 'Bride name…') : t('மணமகன் பெயர்…', 'Groom name…')}
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
                  />
                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <DatePickerField label={t('பிறந்த தேதி', 'Date')} value={cur.date} onChange={cur.setDate} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <TimePickerField label={t('பிறந்த நேரம்', 'Time')} value={cur.time} onChange={cur.setTime} />
                    </View>
                  </View>
                  <PlaceAutocomplete
                    label={t('பிறந்த ஊர்', 'Birth Place')}
                    value={cur.place}
                    onFocusInput={() => scrollToY(260)}
                    onSelect={(pl) => {
                      cur.setPlace(pl);
                      if (pl) setErrorMsg('');
                    }}
                  />
                  {active === 'bride' ? (
                    <Pressable onPress={() => setActive('groom')} style={[styles.nextBtn, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button">
                      <Text style={{ color: theme.textPrimary, fontSize: 13.5, fontWeight: '800' }}>{t('அடுத்து: மணமகன்', 'Next: Groom')}</Text>
                      <ArrowRight size={16} color={theme.textPrimary} />
                    </Pressable>
                  ) : null}
                </Card>
              </Reveal>

              {errorMsg ? <StateView kind="error" compact message={errorMsg} /> : null}

              <PressScale onPress={runMatch} scaleTo={0.98} style={bothReady ? { borderRadius: 18, shadowColor: theme.accentBlue, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 } : undefined}>
                <LinearGradient
                  colors={bothReady ? theme.gradientPrimary : [theme.border, theme.border]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.matchBtn}
                >
                  <Heart size={18} color={bothReady ? '#FFF' : theme.textMuted} fill={bothReady ? '#FFF' : theme.textMuted} />
                  <Text style={[styles.matchBtnText, { color: bothReady ? '#FFF' : theme.textMuted }]}>
                    {t('பொருத்தம் பார்', 'Check compatibility')}
                  </Text>
                </LinearGradient>
              </PressScale>
              {!bothReady ? (
                <Text style={[styles.formHint, { color: theme.textMuted, textAlign: 'center' }]}>
                  {t('இருவரின் பிறந்த ஊரையும் தேர்ந்தெடுக்கவும்', 'Choose both birth places to continue')}
                </Text>
              ) : null}
            </>
          ) : null}

          {phase === 'calculating' ? (
            <Reveal distance={16}>
              <MatchingLoader steps={steps} />
            </Reveal>
          ) : null}

          {phase === 'result' && result ? (
            <View key={runId} style={{ gap: 14 }}>
              <Reveal distance={18} duration={480}>
                <LinearGradient
                  colors={result.isMatched ? theme.verdictMatch : theme.verdictCaution}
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
                      <Text style={styles.coupleStar} numberOfLines={1}>{result.brideNakTa} · {result.brideRasiTa}</Text>
                    </View>
                    <Pop delay={300}>
                      <Heart size={26} color="#FFF" fill="#FFF" />
                    </Pop>
                    <View style={styles.coupleSide}>
                      <View style={styles.coupleAvatar}>
                        <Text style={styles.avatarGlyph}>♂</Text>
                      </View>
                      <Text style={styles.coupleName} numberOfLines={1}>{groom}</Text>
                      <Text style={styles.coupleStar} numberOfLines={1}>{result.groomNakTa} · {result.groomRasiTa}</Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    <ScoreRing score={result.totalScore} total={10} color="#FFFFFF" track="rgba(255,255,255,0.25)" />
                  </View>

                  <Text style={styles.verdictText}>{t(result.verdictTa, result.verdictEn)}</Text>

                  <View style={styles.segRow}>
                    {result.items.map((it, i) => (
                      <Pop key={it.id} delay={500 + i * 70}>
                        <View
                          style={[
                            styles.seg,
                            { backgroundColor: it.status === 'match' ? '#FFFFFF' : it.status === 'partial' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)' },
                          ]}
                        />
                      </Pop>
                    ))}
                  </View>
                  <View style={styles.legendRow}>
                    {([['match', t('உண்டு', 'Match')], ['partial', t('மத்திமம்', 'Partial')], ['mismatch', t('இல்லை', 'Avoid')]] as const).map(([k, label]) => (
                      <View key={k} style={styles.legendPill}>
                        <Text style={styles.legendNum}>{counts[k]}</Text>
                        <Text style={styles.legendTxt}>{label}</Text>
                      </View>
                    ))}
                  </View>
                </LinearGradient>
              </Reveal>

              <Reveal delay={120} distance={12}>
                <View style={{ gap: 8 }}>
                  <View style={styles.rowHead}>
                    <ShieldAlert size={15} color={theme.rose} />
                    <Text style={[styles.overline, { color: theme.textMuted }]}>{t('கட்டாய பொருத்தங்கள்', 'MANDATORY — MUST PASS')}</Text>
                  </View>
                  <View style={styles.mandRow}>
                    {mandatory.map((it) => (
                      <Pressable
                        key={it.id}
                        onPress={() => setOpenId(openId === it.id ? null : it.id)}
                        style={[styles.mandCard, { backgroundColor: statusSoft(it.status), borderColor: statusColor(it.status) + '66' }]}
                        accessibilityRole="button"
                      >
                        <View style={[styles.mandIcon, { backgroundColor: theme.bgSurface }]}>
                          {statusIcon(it.status, 17)}
                        </View>
                        <Text style={[styles.mandName, { color: theme.textPrimary }]} numberOfLines={1}>
                          {splitName(lang === 'ta' ? it.nameTa : it.nameEn).main}
                        </Text>
                        <Text style={{ color: statusColor(it.status), fontSize: 12, fontWeight: '800' }}>{statusLabel(it.status)}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </Reveal>

              <Reveal delay={170} distance={12}>
                <View style={{ gap: 8 }}>
                  <Text style={[styles.overline, { color: theme.textMuted, paddingHorizontal: 2 }]}>
                    {t('மற்ற 8 பொருத்தங்கள் (தொட்டு விவரம் காண்க)', 'THE OTHER 8 (TAP FOR DETAILS)')}
                  </Text>
                  <View style={styles.grid}>
                    {others.map((it) => {
                      const sel = openId === it.id;
                      return (
                        <Pressable
                          key={it.id}
                          onPress={() => setOpenId(sel ? null : it.id)}
                          accessibilityRole="button"
                          accessibilityState={{ expanded: sel }}
                          style={[
                            styles.gridCell,
                            { backgroundColor: theme.bgSurface, borderColor: sel ? statusColor(it.status) : theme.border, borderWidth: sel ? 2 : 1 },
                          ]}
                        >
                          <View style={styles.gridTop}>
                            <View style={[styles.gridIcon, { backgroundColor: statusSoft(it.status) }]}>
                              {statusIcon(it.status)}
                            </View>
                            <View style={[styles.gridPip, { backgroundColor: statusColor(it.status) }]} />
                          </View>
                          <Text style={[styles.gridName, { color: theme.textPrimary }]} numberOfLines={2}>
                            {splitName(lang === 'ta' ? it.nameTa : it.nameEn).main}
                          </Text>
                          <Text style={{ color: statusColor(it.status), fontSize: 11, fontWeight: '800' }}>{statusLabel(it.status)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </Reveal>

              {selected ? (
                <Reveal key={selected.id} distance={8} duration={260}>
                  <Card style={[styles.detailCard, { borderLeftColor: statusColor(selected.status), borderLeftWidth: 4 }]}>
                    <View style={styles.rowHead}>
                      <View style={[styles.gridIcon, { backgroundColor: statusSoft(selected.status) }]}>
                        {statusIcon(selected.status)}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.formTitle, { color: theme.textPrimary }]}>
                          {splitName(lang === 'ta' ? selected.nameTa : selected.nameEn).main}
                          {selected.critical ? ' ★' : ''}
                        </Text>
                        {splitName(lang === 'ta' ? selected.nameTa : selected.nameEn).sub ? (
                          <Text style={[styles.formHint, { color: theme.textMuted }]}>
                            {splitName(lang === 'ta' ? selected.nameTa : selected.nameEn).sub}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={[styles.badge, { backgroundColor: statusSoft(selected.status), color: statusColor(selected.status) }]}>
                        {statusLabel(selected.status)} · {selected.score}/1
                      </Text>
                    </View>
                    <Text style={[styles.itemNote, { color: theme.textMuted }]}>{lang === 'ta' ? selected.noteTa : selected.noteEn}</Text>
                  </Card>
                </Reveal>
              ) : null}

              {result.sevvaiSummary ? (
                <Reveal delay={200} distance={14}>
                  <Card style={styles.doshaCard}>
                    <View style={styles.rowHead}>
                      <View style={[styles.doshaIcon, { backgroundColor: theme.amberSoft }]}>
                        <Sparkles size={16} color={theme.amber} />
                      </View>
                      <Text style={[styles.overline, { color: theme.textMuted, flex: 1 }]}>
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

              <Card style={styles.doshaCard}>
                <View style={styles.rowHead}>
                  <ScrollText size={16} color={theme.accentBlue} />
                  <Text style={[styles.formTitle, { color: theme.textPrimary }]}>{t('பாரம்பரிய விதி', 'Traditional rule of thumb')}</Text>
                </View>
                <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                  {t(
                    '10 பொருத்தங்களில் குறைந்தது 6 இருக்க வேண்டும்; ரஜ்ஜு, வேதை இரண்டும் கட்டாயம் (★). 8+ மிகவும் உத்தமம்.',
                    'At least 6 of 10 should match, and Rajju & Vedhai (★) are mandatory. 8+ is highly recommended. Rasi gives half a point when the Rasi lords are friends.'
                  )}
                </Text>
                <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                  {t('இது வழிகாட்டி மட்டுமே; இறுதி முடிவுக்கு அனுபவமுள்ள ஜோதிடரை அணுகவும்.', 'This is guidance only — consult an experienced astrologer for the final decision.')}
                </Text>
              </Card>

              <Pressable onPress={editDetails} style={[styles.editBtn, { borderColor: theme.border, backgroundColor: theme.bgSurface }]} accessibilityRole="button">
                <Pencil size={15} color={theme.accentBlue} />
                <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800' }}>{t('விபரங்களை மாற்று', 'Edit details')}</Text>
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
  hero: { overflow: 'hidden', paddingHorizontal: 16, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 16 },
  heroMark: { position: 'absolute', right: -14, top: -10 },
  legendRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  legendPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  legendNum: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  legendTxt: { color: 'rgba(255,255,255,0.85)', fontSize: 11.5, fontWeight: '700' },
  gridTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gridPip: { width: 8, height: 8, borderRadius: 4 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, marginTop: 2 },
  tabRow: { flexDirection: 'row', gap: 10 },
  tab: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowRadius: 8, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, padding: 10, minHeight: 58 },
  tabAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  tabGlyph: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  body: { padding: 16, gap: 14 },
  strip: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  formCard: { padding: 16, gap: 12, overflow: 'visible' },
  formHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  formAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  formTitle: { fontSize: 15, fontWeight: '800' },
  formHint: { fontSize: 11.5, lineHeight: 16 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, borderRadius: 14 },
  matchBtn: { borderRadius: 18, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  matchBtnText: { fontSize: 16, fontWeight: '800' },
  overline: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  avatarGlyph: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  coupleName: { color: '#FFF', fontSize: 14, fontWeight: '800', maxWidth: '100%' },
  coupleStar: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600', maxWidth: '100%' },
  segRow: { flexDirection: 'row', gap: 5, justifyContent: 'center' },
  seg: { width: 22, height: 6, borderRadius: 3 },
  verdictText: { color: '#FFF', fontSize: 17, fontWeight: '800', textAlign: 'center', lineHeight: 24 },
  mandRow: { flexDirection: 'row', gap: 10 },
  mandCard: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 12, alignItems: 'center', gap: 6 },
  mandIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  mandName: { fontSize: 13.5, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCell: { width: '47.8%', borderRadius: 18, padding: 12, gap: 6 },
  gridIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  gridName: { fontSize: 13, fontWeight: '800', minHeight: 34 },
  detailCard: { padding: 14, gap: 10 },
  doshaCard: { padding: 16, gap: 10 },
  doshaIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doshaMain: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  doshaLine: { borderRadius: 12, padding: 10, gap: 3 },
  doshaWho: { fontSize: 11.5, fontWeight: '800' },
  doshaTxt: { fontSize: 12, lineHeight: 18 },
  itemNote: { fontSize: 13, lineHeight: 19 },
  badge: { fontSize: 11, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  editBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 16, borderWidth: 1 },
});
