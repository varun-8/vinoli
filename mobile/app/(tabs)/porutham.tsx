import { pageStyles } from '../../src/components/pageStyles';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { FeatureSkyArt } from '../../src/components/jathagam/FeatureSkyArt';
import { SkyCardBackground, skyColors } from '../../src/components/jathagam/SkyCardBackground';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  History,
  Hourglass,
  Minus,
  Pencil,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X as XIcon,
} from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { localDateOf } from '../../src/vedic/ephemeris';
import { CheckStatus, computeFullMarriageMatch, DASHA_SANDHI_MIN_MONTHS, DASHA_SANDHI_PREFERRED_MONTHS, DoshamPerson, PoruthamResult } from '../../src/vedic/porutham';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal, Segmented, StateView } from '../../src/components/ui';
import { SwipeDeck } from '../../src/components/SwipeDeck';
import { MatchAiSwitch } from '../../src/components/ai/MatchAiPanel';
import { buildMatchPrompt } from '../../src/vedic/poruthamPrompt';
import { attentionItems, matchShareText } from '../../src/vedic/poruthamSummary';
import { AttentionCard } from '../../src/components/porutham/AttentionCard';
import { deleteMatch, loadMatchHistory, MatchRecord, saveMatch } from '../../src/services/poruthamHistory';
import type { BirthInput } from '../../src/vedic/chart';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** What each porutham stands for, in plain words. */
const PORUTHAM_META: Record<string, { emoji: string; en: string; ta: string }> = {
  dinam: { emoji: '🩺', en: 'Health & longevity', ta: 'ஆரோக்கியம், ஆயுள்' },
  ganam: { emoji: '🧘', en: 'Temperament', ta: 'குணம், மனப்பொருத்தம்' },
  mahendram: { emoji: '👶', en: 'Children & growth', ta: 'சந்ததி, வளர்ச்சி' },
  'sthree-dheergam': { emoji: '💰', en: 'Prosperity of the wife', ta: 'மனைவி நலம், செல்வம்' },
  yoni: { emoji: '💞', en: 'Intimacy & harmony', ta: 'தாம்பத்யம்' },
  rasi: { emoji: '🌙', en: 'Moon-sign harmony', ta: 'ராசி இணக்கம்' },
  rasiyathipathi: { emoji: '👑', en: 'Rasi lords friendship', ta: 'ராசி அதிபதி நட்பு' },
  vasyam: { emoji: '🧲', en: 'Mutual attraction', ta: 'ஈர்ப்பு, வசியம்' },
  rajju: { emoji: '📿', en: 'Strength of the marriage', ta: 'மாங்கல்ய பலம்' },
  vedhai: { emoji: '🛡️', en: 'Free from obstruction', ta: 'தடையின்மை' },
};

const splitName = (full: string) => {
  const i = full.indexOf(' (');
  return i < 0 ? { main: full, sub: '' } : { main: full.slice(0, i), sub: full.slice(i + 2).replace(/\)$/, '') };
};

/* ---------- Animated pieces ---------- */

/** A soft glowing orb (radial gradient) used by the loader. */
function Halo({ color, size, opacity = 1 }: { color: string; size: number; opacity?: number }) {
  return (
    <Svg width={size} height={size} style={{ opacity }}>
      <Defs>
        <RadialGradient id={`h${color.replace('#', '')}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity="1" />
          <Stop offset="0.35" stopColor={color} stopOpacity="0.55" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={`url(#h${color.replace('#', '')})`} />
    </Svg>
  );
}

/**
 * Two glowing lights, one rose and one violet, circle each other leaving soft comet trails, spiral inward
 * and fuse into a beating heart of light. The ten poruthams are named one by one beneath, as ten small lights.
 */
function MatchingLoader({ names, bride, groom }: { names: string[]; bride: string; groom: string }) {
  const { t } = useVinnoli();
  const spin = useRef(new Animated.Value(0)).current;
  const conv = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [done, setDone] = useState(0);

  useEffect(() => {
    const orbit = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }));
    const close = Animated.timing(conv, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1.22, duration: 340, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(beat, { toValue: 1, duration: 460, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ])
    );
    orbit.start();
    close.start();
    pulse.start();
    const id = setInterval(() => {
      setDone((d) => Math.min(d + 1, names.length));
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    }, 300);
    return () => {
      orbit.stop();
      close.stop();
      pulse.stop();
      clearInterval(id);
    };
  }, [spin, conv, beat, fade, names.length]);

  const radius = conv.interpolate({ inputRange: [0, 1], outputRange: [74, 10] });
  const TRAIL = 6;
  /** One light plus its fading trail; `phase` offsets the two lights by half a turn. */
  const light = (color: string, phase: number, key: string) =>
    Array.from({ length: TRAIL }, (_, k) => {
      const lag = k * 16;
      const rot = spin.interpolate({ inputRange: [0, 1], outputRange: [`${phase - lag}deg`, `${phase + 360 - lag}deg`] });
      const size = 46 - k * 6;
      return (
        <Animated.View key={`${key}${k}`} pointerEvents="none" style={[styles.orbitHost, { transform: [{ rotate: rot }] }]}>
          <Animated.View style={{ transform: [{ translateX: radius }] }}>
            <View style={{ marginLeft: -size / 2, marginTop: -size / 2, opacity: 1 - k * 0.15 }}>
              <Halo color={color} size={size} />
            </View>
          </Animated.View>
        </Animated.View>
      );
    });

  const heartOp = conv.interpolate({ inputRange: [0, 0.75, 1], outputRange: [0, 0, 1] });
  const coreScale = conv.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const idx = Math.min(done, Math.max(names.length - 1, 0));

  return (
    <LinearGradient colors={skyColors('Ve')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.loaderCard}>
      <SkyCardBackground planet="Ve" side="left" />
      <View style={styles.stage}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: heartOp, transform: [{ scale: Animated.multiply(beat, coreScale) }] }]}>
          <Halo color="#FF7AA8" size={150} opacity={0.9} />
        </Animated.View>
        {light('#FF7AA8', 0, 'b')}
        {light('#8E7CFF', 180, 'g')}
        <Animated.View style={[styles.center, { opacity: heartOp, transform: [{ scale: beat }] }]}>
          <Heart size={30} color="#FFFFFF" fill="#FFFFFF" />
        </Animated.View>
      </View>

      <Text style={styles.loaderTitle} numberOfLines={1}>
        {bride}  ✦  {groom}
      </Text>
      <Animated.Text style={[styles.loaderWord, { opacity: fade }]} numberOfLines={1}>
        {names[idx] ?? ''}
      </Animated.Text>
      <View style={styles.dots}>
        {names.map((n, i) => (
          <View key={n} style={[styles.dotLight, { backgroundColor: i < done ? '#FF9FC0' : 'rgba(255,255,255,0.22)', transform: [{ scale: i === done - 1 ? 1.5 : 1 }] }]} />
        ))}
      </View>
      <Text style={styles.loaderSub}>{t('இரு நட்சத்திரங்கள் இணைகின்றன…', 'Two stars finding each other…')}</Text>
    </LinearGradient>
  );
}

/** Circular score gauge that fills and counts up. */
function ScoreRing({ score, total, color, track, size = 150, textColor }: { score: number; total: number; color: string; track: string; size?: number; textColor: string }) {
  const r = size * 0.41;
  const sw = size * 0.075;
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
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={sw} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={sw}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: size * 0.26, fontWeight: '800', color: textColor, letterSpacing: -1 }}>{text}</Text>
          <Text style={{ fontSize: Math.max(10, size * 0.08), fontWeight: '700', color: textColor, opacity: 0.7 }}>/ {total}</Text>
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
    Animated.sequence([Animated.delay(delay), Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true })]).start();
  }, [delay, s]);
  return <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>;
}

/* ---------- Screen ---------- */

type Who = 'bride' | 'groom';

const TAB_ORDER = ['porutham', 'dosham', 'sandhi'] as const;

export default function PoruthamScreen() {
  const { lang, theme, t, savedProfiles, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 370;
  const isTablet = width >= 680;
  const ringSize = isCompact ? 84 : isTablet ? 116 : 100;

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
  const [tab, setTab] = useState<'porutham' | 'dosham' | 'sandhi'>('porutham');
  const [mainView, setMainView] = useState<'match' | 'history'>('match');
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [historyQuery, setHistoryQuery] = useState('');
  const matches = history.filter(rec => [rec.bride.name, rec.groom.name].some(name => name.toLowerCase().includes(historyQuery.trim().toLowerCase())));
  const [histOpen, setHistOpen] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadMatchHistory().then((h) => alive && setHistory(h)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const bothReady = !!bridePlace && !!groomPlace;

  const scrollToY = (y: number) => setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 180);
  const toTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const fillFrom = (p: (typeof savedProfiles)[number]) => {
    if (p.unknownTime) {
      setErrorMsg(t('இந்த ஜாதகத்தின் பிறந்த நேரம் தெரியவில்லை. சரியான நேரத்தை உள்ளிடவும்.', 'This saved chart has no birth time. Enter the known birth time to compare it.'));
      return;
    }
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

  const bride = brideName.trim() || t('மணமகள்', 'Bride');
  const groom = groomName.trim() || t('மணமகன்', 'Groom');

  const runMatch = () => {
    if (!bridePlace || !groomPlace) {
      setErrorMsg(
        t('மணமகள் மற்றும் மணமகன் இருவரின் பிறந்த ஊரையும் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.', 'Please select both Bride and Groom birth places from the dropdown.')
      );
      setActive(!bridePlace ? 'bride' : 'groom');
      return;
    }
    setErrorMsg('');
    const bIn: BirthInput = { name: bride, gender: 'female', date: brideDate, time: brideTime, place: bridePlace.label, lat: bridePlace.lat, lng: bridePlace.lng, timezone: bridePlace.timezone, ayanamsa };
    const gIn: BirthInput = { name: groom, gender: 'male', date: groomDate, time: groomTime, place: groomPlace.label, lat: groomPlace.lat, lng: groomPlace.lng, timezone: groomPlace.timezone, ayanamsa };
    const res = computeFullMarriageMatch(bIn, gIn);
    saveMatch({
      bride: bIn,
      groom: gIn,
      totalScore: res.totalScore,
      verdictEn: res.verdictEn,
      verdictTa: res.verdictTa,
      isMatched: res.isMatched,
    }).then(setHistory).catch(() => {});
    setResult(res);
    setOpenId(null); // the attention card already lists the weak points; mandatory failures open themselves
    setTab('porutham');
    setPhase('calculating');
    toTop();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRunId((n) => n + 1);
      setPhase('result');
      toTop();
    }, 3300);
  };

  /** Re-open a saved match: refill both forms and show its result straight away. */
  const openRecord = (rec: MatchRecord) => {
    const res = computeFullMarriageMatch(rec.bride, rec.groom);
    const pl = (p: BirthInput): PlaceOption => ({ label: p.place, lat: p.lat, lng: p.lng, timezone: p.timezone });
    setBrideName(rec.bride.name);
    setBrideDate(rec.bride.date);
    setBrideTime(rec.bride.time);
    setBridePlace(pl(rec.bride));
    setGroomName(rec.groom.name);
    setGroomDate(rec.groom.date);
    setGroomTime(rec.groom.time);
    setGroomPlace(pl(rec.groom));
    setResult(res);
    setOpenId(null);
    setTab('porutham');
    setRunId((n) => n + 1);
    setPhase('result');
    setMainView('match');
    toTop();
  };
  const removeRecord = (id: string) => {
    deleteMatch(id).then(setHistory).catch(() => {});
    setHistOpen((o) => (o === id ? null : o));
  };
  const promptFor = (r: PoruthamResult, b: string, g: string) => (q: string) => buildMatchPrompt(r, lang, b, g, { question: q });
  const fmtWhen = (ms: number) => {
    const d = new Date(ms);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  const editDetails = () => {
    setPhase('form');
    toTop();
  };

  const statusColor = (s: string) => (s === 'match' ? theme.green : s === 'partial' ? theme.amber : theme.rose);
  const statusSoft = (s: string) => (s === 'match' ? theme.greenSoft : s === 'partial' ? theme.amberSoft : theme.roseSoft);
  const statusLabel = (s: string) => (s === 'match' ? t('உண்டு', 'Match') : s === 'partial' ? t('மத்திமம்', 'Partial') : t('இல்லை', 'Avoid'));
  const statusIcon = (s: string, size = 15) =>
    s === 'match' ? (
      <Check size={size} color={statusColor(s)} strokeWidth={3} />
    ) : s === 'partial' ? (
      <Minus size={size} color={statusColor(s)} strokeWidth={3} />
    ) : (
      <XIcon size={size} color={statusColor(s)} strokeWidth={3} />
    );

  const person = (who: Who) =>
    who === 'bride'
      ? { name: brideName, setName: setBrideName, date: brideDate, setDate: setBrideDate, time: brideTime, setTime: setBrideTime, place: bridePlace, setPlace: setBridePlace }
      : { name: groomName, setName: setGroomName, date: groomDate, setDate: setGroomDate, time: groomTime, setTime: setGroomTime, place: groomPlace, setPlace: setGroomPlace };
  const cur = person(active);

  const mandatory = result?.items.filter((i) => i.critical) ?? [];
  const others = result?.items.filter((i) => !i.critical) ?? [];
  const counts = {
    match: result?.items.filter((i) => i.status === 'match').length ?? 0,
    partial: result?.items.filter((i) => i.status === 'partial').length ?? 0,
    mismatch: result?.items.filter((i) => i.status === 'mismatch').length ?? 0,
  };
  const attention = result ? attentionItems(result.items, lang) : [];
  const shareResult = () => {
    if (result) Share.share({ message: matchShareText(result, bride, groom, lang) }).catch(() => {});
  };
  const nm = (it: { nameTa: string; nameEn: string }) => splitName(lang === 'ta' ? it.nameTa : it.nameEn);
  const loaderNames = (result?.items ?? []).map((i) => nm(i).main);
  const meta = (id: string) => PORUTHAM_META[id];

  const personChip = (c: DoshamPerson) =>
    c.state === 'present'
      ? { label: t('தோஷம் உண்டு', 'Dosham'), color: theme.rose, soft: theme.roseSoft }
      : c.state === 'cancelled'
        ? { label: t('நிவர்த்தி', 'Cancelled'), color: theme.amber, soft: theme.amberSoft }
        : { label: t('இல்லை', 'Free'), color: theme.green, soft: theme.greenSoft };
  const worst = (list: CheckStatus[]): CheckStatus => (list.includes('mismatch') ? 'mismatch' : list.includes('partial') ? 'partial' : 'match');
  const REMEDY: Record<string, { en: string; ta: string }> = {
    sevvai: { en: 'Pariharam: Murugan worship on Tuesdays (Palani, Vaitheeswaran Koil, Thiruchendur).', ta: 'பரிகாரம்: செவ்வாய்தோறும் முருகன் வழிபாடு (பழனி, வைத்தீஸ்வரன் கோயில், திருச்செந்தூர்).' },
    sarpa: { en: 'Pariharam: Rahu–Ketu worship at Thirunageswaram or Kalahasti; Naga pooja.', ta: 'பரிகாரம்: திருநாகேஸ்வரம் / காளஹஸ்தியில் ராகு–கேது வழிபாடு; நாக பூஜை.' },
    kalasarpa: { en: 'Pariharam: Rahu Kalam Durga prayer; Naga pooja on Panchami.', ta: 'பரிகாரம்: ராகு காலத்தில் துர்க்கை வழிபாடு; பஞ்சமி நாக பூஜை.' },
  };
  const doshamStatus = result?.dosham ? worst(result.dosham.map((d) => d.status)) : 'match';
  const doshamClear = result?.dosham?.filter((d) => d.status === 'match').length ?? 0;
  const sandhiStatus: CheckStatus = result?.dashaSandhi?.status ?? 'match';
  const poruthamStatus: CheckStatus = result ? (result.verdictEn === 'Highly Recommended' || result.verdictEn === 'Recommended' ? 'match' : result.verdictEn === 'Moderate' ? 'partial' : 'mismatch') : 'match';
  const tiles: { id: typeof tab; Icon: typeof Heart; ta: string; en: string; value: string; status: CheckStatus }[] = [
    { id: 'porutham', Icon: Heart, ta: '10 பொருத்தம்', en: '10 Porutham', value: `${result?.totalScore ?? 0}/10`, status: poruthamStatus },
    { id: 'dosham', Icon: ShieldCheck, ta: 'தோஷம்', en: 'Dosham', value: `${doshamClear}/${result?.dosham?.length ?? 3} ${t('தெளிவு', 'clear')}`, status: doshamStatus },
    { id: 'sandhi', Icon: Hourglass, ta: 'தசா சந்தி', en: 'Dasa Sandhi', value: sandhiStatus === 'match' ? t('நிலையானது', 'Steady') : sandhiStatus === 'partial' ? t('கவனம்', 'Caution') : t('காத்திருக்கவும்', 'Wait'), status: sandhiStatus },
  ];

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[pageStyles.column, { paddingBottom: 64 + Math.max(insets.bottom, 12) + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.body, isTablet && styles.bodyWide, { paddingTop: insets.top + 12 }]}>
          <LinearGradient colors={skyColors('Ve')} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pageHero}>
            <SkyCardBackground planet="Ve" side="right" />
            <FeatureSkyArt kind="pair" compact={isCompact} />
            <View style={[styles.pageCopy, isCompact && styles.pageCopyCompact]}>
              <View style={styles.pageKicker}>
                <Sparkles size={13} color="#FDE2AD" />
                <Text style={styles.pageKickerText}>{t('விண்ணொளி', 'VINNOLI')}</Text>
              </View>
              <Text accessibilityRole="header" style={styles.pageTitle}>{t('திருமணப் பொருத்தம்', 'Marriage Porutham')}</Text>
              <Text style={styles.pageSubtitle}>{t('10 பொருத்தம் · தோஷம் · தசா சந்தி', '10 poruthams · dosham · dasa sandhi')}</Text>
            </View>
          </LinearGradient>

          <Segmented<'match' | 'history'>
            value={mainView}
            onChange={setMainView}
            options={[
              { id: 'match', label: t('பொருத்தம்', 'Match') },
              { id: 'history', label: `${t('வரலாறு', 'History')}${history.length ? ` · ${history.length}` : ''}` },
            ]}
          />

          {mainView === 'history' ? (
            <Reveal key="hist" distance={10} duration={280} style={{ gap: 12 }}>
              {history.length > 0 && <TextInput value={historyQuery} onChangeText={setHistoryQuery}
                accessibilityLabel={t('வரலாற்றில் தேடு', 'Search match history')} clearButtonMode="while-editing"
                placeholder={t('மணமக்கள் பெயரில் தேடு', 'Search either name')} placeholderTextColor={theme.textMuted}
                style={{ backgroundColor: theme.bgSurface, color: theme.textPrimary, borderRadius: 16, paddingHorizontal: 16, minHeight: 50 }} />}
              {history.length > 0 && !matches.length && <Text style={{ color: theme.textMuted }}>{t('பதிவுகள் இல்லை', 'No matching records')}</Text>}
              {history.length === 0 ? (
                <Card style={styles.emptyHist}>
                  <View style={[styles.emptyIcon, { backgroundColor: theme.accentBlueSoft }]}>
                    <History size={26} color={theme.accentBlue} />
                  </View>
                  <Text style={[styles.formTitle, { color: theme.textPrimary }]}>{t('இன்னும் வரலாறு இல்லை', 'No matches yet')}</Text>
                  <Text style={[styles.formHint, { color: theme.textMuted, textAlign: 'center' }]}>
                    {t('பொருத்தம் பார்த்ததும் இங்கே தானாகச் சேமிக்கப்படும்.', 'Every match you check is saved here automatically.')}
                  </Text>
                </Card>
              ) : (
                matches.map((rec) => {
                  const open = histOpen === rec.id;
                  const col = rec.isMatched ? theme.green : rec.totalScore >= 5 ? theme.amber : theme.rose;
                  const soft = rec.isMatched ? theme.greenSoft : rec.totalScore >= 5 ? theme.amberSoft : theme.roseSoft;
                  return (
                    <Card key={rec.id} style={[styles.histCard, { borderLeftWidth: 4, borderLeftColor: col }]}>
                      <Pressable onPress={() => openRecord(rec)} accessibilityRole="button" style={styles.histTop}>
                        <View style={[styles.histScore, { backgroundColor: soft, borderColor: col, borderWidth: 1 }]}>
                          <Text style={{ color: col, fontSize: 19, fontWeight: '800' }}>{rec.totalScore}</Text>
                          <Text style={{ color: col, fontSize: 9.5, fontWeight: '800', opacity: 0.8 }}>/10</Text>
                        </View>
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text style={[styles.histNames, { color: theme.textPrimary }]} numberOfLines={1}>
                            {rec.bride.name}  ♥  {rec.groom.name}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={[styles.statusPill, { backgroundColor: soft, paddingHorizontal: 7, paddingVertical: 2 }]}>
                              <Text style={{ color: col, fontSize: 10.5, fontWeight: '800' }}>{t(rec.verdictTa, rec.verdictEn)}</Text>
                            </View>
                            <Text style={[styles.formHint, { color: theme.textMuted }]} numberOfLines={1}>
                              {fmtWhen(rec.savedAt)}
                            </Text>
                          </View>
                        </View>
                        <ArrowRight size={18} color={theme.textMuted} />
                      </Pressable>
                      <View style={[styles.histActions, { borderTopColor: theme.border }]}>
                        <Pressable onPress={() => setHistOpen(open ? null : rec.id)} style={styles.histBtn} accessibilityRole="button" accessibilityState={{ expanded: open }}>
                          <Sparkles size={15} color={theme.accentBlue} />
                          <Text style={{ color: theme.accentBlue, fontSize: 13, fontWeight: '800' }}>{t('AI பகுப்பாய்வு', 'AI analysis')}</Text>
                        </Pressable>
                        <Pressable onPress={() => removeRecord(rec.id)} style={styles.histBtn} accessibilityRole="button" accessibilityLabel={t('நீக்கு', 'Delete')}>
                          <Trash2 size={15} color={theme.rose} />
                          <Text style={{ color: theme.rose, fontSize: 13, fontWeight: '800' }}>{t('நீக்கு', 'Delete')}</Text>
                        </Pressable>
                      </View>
                      {open ? (
                        <Reveal distance={6} duration={240}>
                          <MatchAiSwitch
                            title={`${rec.bride.name} ♥ ${rec.groom.name}`}
                            build={promptFor(computeFullMarriageMatch(rec.bride, rec.groom), rec.bride.name, rec.groom.name)}
                          />
                        </Reveal>
                      ) : null}
                    </Card>
                  );
                })
              )}
            </Reveal>
          ) : null}

          {mainView === 'match' && phase === 'form' ? (
            <>
              <Reveal distance={12} duration={360}>
                <Card style={styles.pairCard}>
                  <View style={styles.pairHead}>
                    <View style={styles.pairCopy}>
                      <Text accessibilityRole="header" style={[styles.formTitle, { color: theme.textPrimary }]}>{t('ஜோடியைத் தேர்ந்தெடுங்கள்', 'Select the pair')}</Text>
                      <Text style={[styles.formHint, { color: theme.textMuted }]}>{t('விவரங்களை நிரப்ப ஒருவரைத் தட்டவும்', 'Tap either person to fill in their details')}</Text>
                    </View>
                    <Heart size={20} color={theme.rose} />
                  </View>
                  <View style={[styles.partnerRow, isCompact && styles.partnerRowCompact]}>
                    {(['bride', 'groom'] as const).map((who) => {
                      const isBride = who === 'bride';
                      const selected = active === who;
                      const place = isBride ? bridePlace : groomPlace;
                      const name = isBride ? brideName.trim() : groomName.trim();
                      const label = isBride ? t('மணமகள்', 'Bride') : t('மணமகன்', 'Groom');
                      const tone = isBride ? theme.brideTone : theme.groomTone;
                      return (
                        <Pressable
                          key={who}
                          onPress={() => setActive(who)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={name ? `${label}: ${name}` : label}
                          accessibilityHint={place ? t('பிறந்த ஊர் தேர்ந்தெடுக்கப்பட்டது', 'Birth place selected') : t('பிறந்த ஊரைத் தேர்ந்தெடுக்க வேண்டும்', 'Birth place still needed')}
                          style={[
                            styles.partnerPill,
                            { backgroundColor: selected ? (isBride ? theme.roseSoft : theme.greenSoft) : theme.bgSubtle, borderColor: selected ? tone[0] : theme.border },
                          ]}
                        >
                          <LinearGradient colors={tone} style={styles.partnerDot}>
                            <Text style={styles.partnerDotTxt}>{isBride ? '♀' : '♂'}</Text>
                          </LinearGradient>
                          <View style={styles.pairCopy}>
                            <Text style={[styles.partnerLabel, { color: theme.textMuted }]}>{label}</Text>
                            <Text style={[styles.partnerName, { color: theme.textPrimary }]} numberOfLines={2}>{name || t('விவரங்களைச் சேர்க்கவும்', 'Add details')}</Text>
                          </View>
                          {place ? <Check size={17} color={theme.green} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </Card>
              </Reveal>

              {savedProfiles.length > 0 ? (
                <Reveal delay={30} style={{ gap: 8 }}>
                  <Text style={[styles.overline, { color: theme.textMuted }]}>
                    {t('சேமித்த ஜாதகத்திலிருந்து நிரப்பு', 'QUICK FILL FROM SAVED CHARTS')} · {active === 'bride' ? t('மணமகள்', 'BRIDE') : t('மணமகன்', 'GROOM')}
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                    {savedProfiles.map((p) => (
                      <PressScale key={p.id} onPress={() => fillFrom(p)} style={[styles.chip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.accentBlue }}>{p.name}</Text>
                      </PressScale>
                    ))}
                  </ScrollView>
                </Reveal>
              ) : null}

              <Reveal key={active} delay={20} distance={10} style={{ zIndex: 30 }}>
                <Card style={[styles.formCard, { borderTopWidth: 3, borderTopColor: active === 'bride' ? theme.brideTone[0] : theme.groomTone[0] }]}>
                  <View style={styles.formHead}>
                    <LinearGradient colors={active === 'bride' ? theme.brideTone : theme.groomTone} style={styles.formBadge}>
                      <Text style={styles.formBadgeTxt}>{active === 'bride' ? '♀' : '♂'}</Text>
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.formTitle, { color: theme.textPrimary }]}>
                        {active === 'bride' ? t('மணமகள் விபரம்', 'Bride details') : t('மணமகன் விபரம்', 'Groom details')}
                      </Text>
                      <Text style={[styles.formHint, { color: theme.textMuted }]}>{t('துல்லியமான நேரம் முக்கியம்', 'An accurate birth time matters')}</Text>
                    </View>
                    <Text style={[styles.step, { color: theme.textMuted, backgroundColor: theme.bgSubtle }]}>{active === 'bride' ? '1/2' : '2/2'}</Text>
                  </View>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>{t('பெயர்', 'Name')}</Text>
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
                    onFocusInput={() => scrollToY(300)}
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

              <PressScale
                onPress={runMatch}
                scaleTo={0.98}
                style={bothReady ? { borderRadius: 18, shadowColor: theme.accentBlue, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 } : undefined}
              >
                <LinearGradient colors={bothReady ? theme.gradientPrimary : [theme.bgSubtle, theme.bgSubtle]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.matchBtn}>
                  <Heart size={18} color={bothReady ? '#FFF' : theme.textMuted} fill={bothReady ? '#FFF' : theme.textMuted} />
                  <Text style={[styles.matchBtnText, { color: bothReady ? '#FFF' : theme.textMuted }]}>{t('பொருத்தம் பார்', 'Check compatibility')}</Text>
                </LinearGradient>
              </PressScale>
              {!bothReady ? (
                <Text style={[styles.formHint, { color: theme.textMuted, textAlign: 'center' }]}>{t('இருவரின் பிறந்த ஊரையும் தேர்ந்தெடுக்கவும்', 'Choose both birth places to continue')}</Text>
              ) : null}
            </>
          ) : null}

          {mainView === 'match' && phase === 'calculating' ? (
            <Reveal distance={16}>
              <MatchingLoader names={loaderNames} bride={bride} groom={groom} />
            </Reveal>
          ) : null}

          {mainView === 'match' && phase === 'result' && result ? (
            <View key={runId} style={{ gap: 12 }}>
              {/* Verdict */}
              <Reveal distance={18} duration={480}>
                <LinearGradient colors={result.isMatched ? theme.verdictMatch : theme.verdictCaution} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.verdictCard}>
                  <SkyCardBackground planet="Ve" side="left" />
                  {result.isMatched ? <FloatingHearts color="rgba(255,255,255,0.65)" /> : null}
                  <View style={[styles.vTop, isCompact && styles.vTopCompact]}>
                    <ScoreRing size={ringSize} score={result.totalScore} total={10} color="#FFFFFF" track="rgba(255,255,255,0.22)" textColor="#FFFFFF" />
                    <View style={[styles.verdictCopy, isCompact && styles.verdictCopyCompact]}>
                      <View style={styles.verdictBadge}>
                        <Sparkles size={11} color="#FDE68A" />
                        <Text style={styles.verdictBadgeTxt}>
                          {result.isMatched ? t('பொருத்தமான ஜோடி', 'COMPATIBLE MATCH') : t('கவனம் தேவை', 'NEEDS REVIEW')}
                        </Text>
                      </View>
                      <Text style={[styles.verdictText, isCompact && styles.verdictTextCompact]}>
                        {t(result.verdictTa, result.verdictEn)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.coupleRow}>
                    <View style={styles.couplePill}>
                      <Text style={styles.coupleName} numberOfLines={1}>♀ {bride}</Text>
                      <Text style={styles.coupleLine} numberOfLines={1}>{result.brideNakTa} · {result.brideRasiTa}</Text>
                    </View>
                    <View style={styles.couplePill}>
                      <Text style={styles.coupleName} numberOfLines={1}>♂ {groom}</Text>
                      <Text style={styles.coupleLine} numberOfLines={1}>{result.groomNakTa} · {result.groomRasiTa}</Text>
                    </View>
                  </View>
                  <View style={styles.mapGrid}>
                    {result.items.map((it, i) => (
                      <View key={it.id} style={styles.mapCell}>
                      <Pop delay={380 + i * 55}>
                        <View
                          style={[
                            styles.mapDot,
                            it.status === 'match'
                              ? { backgroundColor: '#FFFFFF' }
                              : it.status === 'partial'
                                ? { backgroundColor: 'rgba(255,255,255,0.5)' }
                                : { backgroundColor: 'rgba(0,0,0,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
                          ]}
                        >
                          <Text style={{ fontSize: 15, opacity: it.status === 'mismatch' ? 0.55 : 1 }}>{meta(it.id).emoji}</Text>
                        </View>
                      </Pop>
                      </View>
                    ))}
                  </View>
                  <View style={styles.statStrip} accessibilityLabel={`${counts.match} ${t('உண்டு', 'Match')}, ${counts.partial} ${t('மத்திமம்', 'Partial')}, ${counts.mismatch} ${t('இல்லை', 'Avoid')}`}>
                    <View style={styles.statPill}>
                      <Text style={styles.statNum}>{counts.match}</Text>
                      <Text style={styles.statLbl}>{t('உண்டு', 'Match')}</Text>
                    </View>
                    <View style={styles.statPill}>
                      <Text style={styles.statNum}>{counts.partial}</Text>
                      <Text style={styles.statLbl}>{t('மத்திமம்', 'Partial')}</Text>
                    </View>
                    <View style={styles.statPill}>
                      <Text style={styles.statNum}>{counts.mismatch}</Text>
                      <Text style={styles.statLbl}>{t('இல்லை', 'Avoid')}</Text>
                    </View>
                  </View>
                </LinearGradient>
              </Reveal>

              {/* Section tabs */}
              <View style={[styles.tileRow, { backgroundColor: theme.bgSubtle, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }]}>
                {tiles.map((x) => {
                  const on = tab === x.id;
                  const col = statusColor(x.status);
                  const soft = statusSoft(x.status);
                  return (
                    <Pressable
                      key={x.id}
                      onPress={() => setTab(x.id)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: on }}
                      style={[
                        styles.tile,
                        on && { backgroundColor: theme.bgSurface, borderColor: col, borderWidth: 1.5, shadowColor: col, shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
                      ]}
                    >
                      <x.Icon size={16} color={theme.textMuted} strokeWidth={1.7} />
                      <Text style={{ color: on ? theme.textPrimary : theme.textMuted, fontSize: 11.5, fontWeight: '800' }} numberOfLines={1}>
                        {lang === 'ta' ? x.ta : x.en}
                      </Text>
                      <View style={[styles.tileValuePill, on && { backgroundColor: soft }]}>
                        <Text style={{ color: col, fontSize: 12.5, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                          {x.value}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <SwipeDeck index={TAB_ORDER.indexOf(tab)} count={TAB_ORDER.length} onIndexChange={(i) => setTab(TAB_ORDER[i])}>
                <View style={{ gap: 16 }}>
              {tab === 'porutham' ? (
                <View style={{ gap: 16 }}>
              <Reveal delay={80} distance={10}>
                <AttentionCard items={attention} />
              </Reveal>
              {/* All ten poruthams in one list: the two mandatory ones first, flagged. */}
              <Reveal delay={120} distance={12}>
                <View style={{ gap: 18 }}>
                  {([
                    { key: 'mand', title: t('கட்டாய பொருத்தங்கள்', 'MANDATORY · MUST PASS'), emoji: '⚖️', list: mandatory },
                    { key: 'other', title: t('மற்ற 8 பொருத்தங்கள்', 'THE OTHER 8 PORUTHAMS'), emoji: '✨', list: others },
                  ] as const).map((sec) => {
                    const passed = sec.list.filter((x) => x.status === 'match').length;
                    return (
                    <View key={sec.key} style={{ gap: 8 }}>
                      <View style={styles.secHeader}>
                        <Text style={[styles.overline, { color: theme.textMuted }]}>
                          {sec.emoji} {sec.title}
                        </Text>
                        <View style={[styles.secCountPill, { backgroundColor: theme.bgSubtle }]}>
                          <Text style={[styles.secCountTxt, { color: theme.textPrimary }]}>{passed}/{sec.list.length}</Text>
                        </View>
                      </View>
                      <Card style={styles.listCard}>
                        {sec.list.map((it, i) => {
                          const open = openId === it.id || (sec.key === 'mand' && it.status !== 'match' && openId === null);
                          const M = meta(it.id);
                          const col = statusColor(it.status);
                          return (
                            <View key={it.id} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border } : undefined}>
                              <Pressable
                                onPress={() => setOpenId(openId === it.id ? '' : it.id)}
                                accessibilityRole="button"
                                accessibilityState={{ expanded: open }}
                                style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: theme.bgSubtle }]}
                              >
                                <View style={[styles.gridIcon, { backgroundColor: statusSoft(it.status), borderWidth: 1.5, borderColor: col }]}>
                                  <Text style={styles.rowEmoji}>{M.emoji}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={[styles.listName, { color: theme.textPrimary }]} numberOfLines={1}>
                                    {nm(it).main}
                                  </Text>
                                  <Text style={[styles.formHint, { color: theme.textMuted }]} numberOfLines={1}>
                                    {lang === 'ta' ? M.ta : M.en}
                                  </Text>
                                </View>
                                <View style={[styles.statusPill, { backgroundColor: statusSoft(it.status) }]}>
                                  {statusIcon(it.status, 12)}
                                  <Text style={{ color: col, fontSize: 11, fontWeight: '800' }}>{statusLabel(it.status)}</Text>
                                </View>
                                <ChevronDown size={16} color={theme.textMuted} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
                              </Pressable>
                              {open ? (
                                <Reveal distance={4} duration={220}>
                                  <View style={[styles.listNote, { backgroundColor: theme.bgSubtle, borderLeftColor: col }]}>
                                    <Text style={[styles.itemNote, { color: theme.textPrimary }]}>{lang === 'ta' ? it.noteTa : it.noteEn}</Text>
                                  </View>
                                </Reveal>
                              ) : null}
                            </View>
                          );
                        })}
                      </Card>
                    </View>
                    );
                  })}
                </View>
              </Reveal>
                </View>
              ) : null}

              {tab === 'dosham' && result.dosham ? (
                <Reveal key="dosham" distance={10} duration={260}>
                  <View style={{ gap: 12 }}>
                    <Text style={[styles.sectionNote, { color: theme.textMuted }]}>
                      {t('இருவருக்கும் ஒரே தோஷம் இருந்தால் சமனாகும்; ஒருவருக்கு மட்டும் இருந்தால் கவனம் தேவை.', 'A dosham in both charts balances out; in only one chart it needs attention.')}
                    </Text>
                    {result.dosham.map((d) => (
                      <Card key={d.id} style={[styles.doshaCard, { borderLeftWidth: 4, borderLeftColor: statusColor(d.status) }]}>
                        <View style={styles.rowHead}>
                          <View style={[styles.doshaIcon, { backgroundColor: statusSoft(d.status) }]}>{statusIcon(d.status, 16)}</View>
                          <Text style={[styles.formTitle, { color: theme.textPrimary, flex: 1 }]} numberOfLines={2}>
                            {lang === 'ta' ? d.nameTa : d.nameEn}
                          </Text>
                          <View style={[styles.statusPill, { backgroundColor: statusSoft(d.status) }]}>
                            <Text style={{ color: statusColor(d.status), fontSize: 11, fontWeight: '800' }}>{statusLabel(d.status)}</Text>
                          </View>
                        </View>
                        <View style={[styles.sevRow, isCompact && { flexDirection: 'column' }]}>
                          {([['bride', bride, d.bride], ['groom', groom, d.groom]] as const).map(([k, who, c]) => {
                            const chip = personChip(c);
                            return (
                              <View key={k} style={[styles.sevCol, { backgroundColor: theme.bgSubtle }]}>
                                <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }} numberOfLines={1}>
                                  {k === 'bride' ? '♀ ' : '♂ '}
                                  {who}
                                </Text>
                                <View style={[styles.statusPill, { backgroundColor: chip.soft, alignSelf: 'flex-start' }]}>
                                  <Text style={{ color: chip.color, fontSize: 11, fontWeight: '800' }}>{chip.label}</Text>
                                </View>
                                <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{lang === 'ta' ? c.noteTa : c.noteEn}</Text>
                              </View>
                            );
                          })}
                        </View>
                        <Text style={[styles.doshaMain, { color: theme.textPrimary }]}>{lang === 'ta' ? d.noteTa : d.noteEn}</Text>
                        {d.status !== 'match' ? <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{lang === 'ta' ? REMEDY[d.id].ta : REMEDY[d.id].en}</Text> : null}
                      </Card>
                    ))}
                  </View>
                </Reveal>
              ) : null}

              {tab === 'sandhi' && result.dashaSandhi ? (
                <Reveal key="sandhi" distance={10} duration={260}>
                  <View style={{ gap: 12 }}>
                    <Card style={[styles.doshaCard, { borderLeftWidth: 4, borderLeftColor: statusColor(result.dashaSandhi.status) }]}>
                      <View style={styles.rowHead}>
                        <View style={[styles.doshaIcon, { backgroundColor: statusSoft(result.dashaSandhi.status) }]}>
                          <Hourglass size={16} color={statusColor(result.dashaSandhi.status)} />
                        </View>
                        <Text style={[styles.formTitle, { color: theme.textPrimary, flex: 1 }]}>{t('தசா சந்தி நிலை', 'Dasa Sandhi verdict')}</Text>
                        <View style={[styles.statusPill, { backgroundColor: statusSoft(result.dashaSandhi.status) }]}>
                          <Text style={{ color: statusColor(result.dashaSandhi.status), fontSize: 11, fontWeight: '800' }}>{statusLabel(result.dashaSandhi.status)}</Text>
                        </View>
                      </View>
                      <Text style={[styles.doshaMain, { color: theme.textPrimary }]}>{lang === 'ta' ? result.dashaSandhi.noteTa : result.dashaSandhi.noteEn}</Text>
                      {result.dashaSandhi.transitionGapMonths !== null && (
                        <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                          {t(`இடைவெளி ${result.dashaSandhi.transitionGapMonths.toFixed(1)} மாதங்கள் · குறைந்தது ${DASHA_SANDHI_MIN_MONTHS}, சிறந்தது ${DASHA_SANDHI_PREFERRED_MONTHS}`,
                            `${result.dashaSandhi.transitionGapMonths.toFixed(1)} months apart · minimum ${DASHA_SANDHI_MIN_MONTHS}, preferred ${DASHA_SANDHI_PREFERRED_MONTHS}`)}
                        </Text>
                      )}
                    </Card>

                    {result.dashaSandhi.transitionGapMonths !== null && ([['bride', bride, result.dashaSandhi.bride], ['groom', groom, result.dashaSandhi.groom]] as const).map(([k, who, d]) => {
                      const col = d.state === 'sandhi' ? theme.rose : d.state === 'approaching' ? theme.amber : theme.green;
                      const soft = d.state === 'sandhi' ? theme.roseSoft : d.state === 'approaching' ? theme.amberSoft : theme.greenSoft;
                      const frac = Math.min(1, d.monthsSince / Math.max(d.monthsSince + d.monthsLeft, 1));
                      return (
                        <Card key={k} style={styles.doshaCard}>
                          <View style={styles.rowHead}>
                            <Text style={{ color: theme.textPrimary, fontSize: 14, fontWeight: '800', flex: 1 }} numberOfLines={1}>
                              {k === 'bride' ? '♀ ' : '♂ '}
                              {who}
                            </Text>
                            <View style={[styles.statusPill, { backgroundColor: soft }]}>
                              <Text style={{ color: col, fontSize: 11, fontWeight: '800' }}>
                                {d.state === 'sandhi' ? t('சந்தி காலம்', 'In sandhi') : d.state === 'approaching' ? t('நெருங்குகிறது', 'Approaching') : t('நிலையானது', 'Steady')}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.dashaFlow}>
                            <View style={[styles.dashaLordBox, { backgroundColor: theme.bgSubtle }]}>
                              <Text style={[styles.dashaCap, { color: theme.textMuted }]}>{t('நடப்பு தசை', 'RUNNING')}</Text>
                              <Text style={{ color: theme.textPrimary, fontSize: 16, fontWeight: '800' }}>{lang === 'ta' ? d.lordTa : d.lordEn}</Text>
                            </View>
                            <ArrowRight size={16} color={theme.textMuted} />
                            <View style={[styles.dashaLordBox, { backgroundColor: theme.bgSubtle }]}>
                              <Text style={[styles.dashaCap, { color: theme.textMuted }]}>{t('அடுத்து', 'NEXT')}</Text>
                              <Text style={{ color: theme.textPrimary, fontSize: 16, fontWeight: '800' }}>{lang === 'ta' ? d.nextLordTa : d.nextLordEn}</Text>
                            </View>
                          </View>
                          <View style={[styles.progTrack, { backgroundColor: theme.bgSubtle }]}>
                            <View style={[styles.progFill, { width: `${Math.round(frac * 100)}%`, backgroundColor: col }]} />
                          </View>
                          <View style={styles.dashaDates}>
                            <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{d.startIso.slice(0, 7)}</Text>
                            <Text style={[styles.doshaTxt, { color: col, fontWeight: '800' }]}>
                              {t(`${Math.round(d.monthsLeft)} மாதம் மீதம்`, `${Math.round(d.monthsLeft)} months left`)}
                            </Text>
                            <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{localDateOf(new Date(d.endIso), (k === 'bride' ? result.brideChart : result.groomChart)?.input.timezone ?? 'Asia/Kolkata')}</Text>
                          </View>
                          <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{lang === 'ta' ? d.noteTa : d.noteEn}</Text>
                        </Card>
                      );
                    })}
                  </View>
                </Reveal>
              ) : null}
                </View>
              </SwipeDeck>

              <Reveal delay={200} distance={12}>
                <MatchAiSwitch title={t('உங்கள் எதிர்கால வாழ்க்கை எப்படி இருக்கும்?', 'How will your life together unfold?')} build={promptFor(result, bride, groom)} />
              </Reveal>

              <Text style={[styles.sectionNote, { color: theme.textMuted }]}>
                {t(
                  '10 பொருத்தங்களில் குறைந்தது 6 வேண்டும்; ரஜ்ஜு, வேதை கட்டாயம்; 8+ உத்தமம். இது வழிகாட்டி மட்டுமே — இறுதி முடிவுக்கு அனுபவமுள்ள ஜோதிடரை அணுகவும்.',
                  'This score uses the strict Rajju and Vedhai rules. A score of 6 or more passes if both are clear. Some schools review opposite Rajju directions separately.'
                )}
              </Text>

              <View style={styles.actionRow}>
                <Pressable onPress={editDetails} style={[styles.editBtn, { flex: 1, borderColor: theme.border, backgroundColor: theme.bgSurface }]} accessibilityRole="button">
                  <Pencil size={15} color={theme.accentBlue} />
                  <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800' }}>{t('விபரங்களை மாற்று', 'Edit details')}</Text>
                </Pressable>
                <Pressable onPress={shareResult} style={[styles.editBtn, { flex: 1, borderColor: theme.accentBlue, backgroundColor: theme.accentBlueSoft }]} accessibilityRole="button" accessibilityLabel={t('முடிவைப் பகிர்', 'Share result')}>
                  <Share2 size={15} color={theme.accentBlue} />
                  <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800' }}>{t('பகிர்', 'Share')}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loaderCard: { borderRadius: 28, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center', gap: 12, overflow: 'hidden' },
  stage: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  orbitHost: { position: 'absolute', left: 100, top: 100, width: 0, height: 0, alignItems: 'flex-start', justifyContent: 'flex-start' },
  loaderTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', maxWidth: '100%', letterSpacing: -0.2 },
  loaderWord: { color: 'rgba(255,255,255,0.92)', fontSize: 20, fontWeight: '800', letterSpacing: -0.3, minHeight: 28 },
  dots: { flexDirection: 'row', gap: 7, alignItems: 'center', height: 14 },
  dotLight: { width: 6, height: 6, borderRadius: 3 },
  loaderSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  progTrack: { alignSelf: 'stretch', height: 6, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: 6, borderRadius: 3 },
  root: { flex: 1 },
  emptyHist: { alignItems: 'center', gap: 8, padding: 26 },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  histCard: { padding: 0, overflow: 'hidden' },
  histTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  histScore: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  histNames: { fontSize: 16, fontWeight: '800' },
  histActions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  histBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10 },
  body: { padding: 16, gap: 14 },
  pageHero: { position: 'relative', minHeight: 150, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(253,226,173,0.32)', overflow: 'hidden', justifyContent: 'center' },
  pageCopy: { paddingVertical: 20, paddingLeft: 20, paddingRight: 114, gap: 6 },
  pageCopyCompact: { paddingLeft: 15, paddingRight: 76 },
  pageKicker: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: 'rgba(255,243,194,0.10)' },
  pageKickerText: { color: '#FDE2AD', fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  pageTitle: { color: '#FFF9F3', fontSize: 24, lineHeight: 33, fontWeight: '800' },
  pageSubtitle: { color: '#F5DBE2', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  bodyWide: { maxWidth: 680, width: '100%', alignSelf: 'center' },
  strip: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  formCard: { padding: 14, gap: 10, overflow: 'visible' },
  fieldLabel: { fontSize: 11.5, fontWeight: '700', marginBottom: -4 },
  formHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  formTitle: { fontSize: 16, lineHeight: 22, fontWeight: '800' },
  formHint: { fontSize: 11.5, lineHeight: 16 },
  step: { fontSize: 11, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, minHeight: 42, fontSize: 14, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 8 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, borderRadius: 12 },
  matchBtn: { borderRadius: 18, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  matchBtnText: { fontSize: 16, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  overline: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  tileRow: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 18 },
  tile: { flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', gap: 1, borderWidth: 1.5, borderColor: 'transparent' },
  sectionNote: { fontSize: 12, lineHeight: 18, paddingHorizontal: 2 },
  dashaFlow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dashaLordBox: { flex: 1, borderRadius: 14, padding: 10, gap: 2 },
  dashaCap: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8 },
  dashaDates: { flexDirection: 'row', justifyContent: 'space-between' },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verdictCard: { borderRadius: 28, padding: 18, gap: 13, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  vTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vTopCompact: { flexDirection: 'column', gap: 8 },
  verdictCopy: { flex: 1, minWidth: 0, gap: 6 },
  verdictCopyCompact: { flex: 0, alignItems: 'center' },
  verdictTextCompact: { fontSize: 17, lineHeight: 23, textAlign: 'center' },
  verdictBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  verdictBadgeTxt: { color: '#FDE68A', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  coupleLine: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  statStrip: { flexDirection: 'row', gap: 8 },
  statPill: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 12, paddingVertical: 8 },
  statNum: { color: '#FFF', fontSize: 13.5, fontWeight: '800' },
  statLbl: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  secHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  secCountPill: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  secCountTxt: { fontSize: 11, fontWeight: '800' },
  mapGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, backgroundColor: 'rgba(0,0,0,0.14)', borderRadius: 18, paddingVertical: 10 },
  mapCell: { width: '20%', alignItems: 'center' },
  mapDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  verdictText: { color: '#FFF', fontSize: 19, fontWeight: '800', lineHeight: 25 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
  listCard: { padding: 0, overflow: 'hidden', borderRadius: 22 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 11 },
  listName: { fontSize: 14.5, fontWeight: '800' },
  listNote: { paddingHorizontal: 16, paddingVertical: 12, borderLeftWidth: 4 },
  rowEmoji: { fontSize: 17 },
  gridIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  pairCard: { borderRadius: 24, padding: 14, gap: 12 },
  pairHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pairCopy: { flex: 1, minWidth: 0, gap: 2 },
  partnerRow: { flexDirection: 'row', gap: 8 },
  partnerRowCompact: { flexDirection: 'column' },
  partnerPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, minHeight: 62, borderRadius: 16, borderWidth: 1 },
  partnerDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  partnerDotTxt: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  partnerLabel: { fontSize: 11, lineHeight: 15, fontWeight: '700' },
  partnerName: { fontSize: 13, lineHeight: 18, fontWeight: '800' },
  formBadge: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  formBadgeTxt: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  coupleRow: { flexDirection: 'row', gap: 8 },
  couplePill: { flex: 1, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 1 },
  coupleName: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  tileValuePill: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  doshaCard: { padding: 14, gap: 8 },
  doshaIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doshaMain: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  sevRow: { flexDirection: 'row', gap: 10 },
  sevCol: { flex: 1, borderRadius: 14, padding: 10, gap: 6 },
  doshaTxt: { fontSize: 12, lineHeight: 18 },
  itemNote: { fontSize: 12.5, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 10 },
  editBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 14, borderWidth: 1 },
});
