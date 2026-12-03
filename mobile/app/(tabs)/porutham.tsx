import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../../src/components/jathagam/SkyCardBackground';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowRight,
  Baby,
  Check,
  ChevronDown,
  Coins,
  Crown,
  Flame,
  Heart,
  HeartPulse,
  History,
  Hourglass,
  Link2,
  Minus,
  Moon,
  Pencil,
  ScrollText,
  Sparkles,
  ShieldCheck,
  Trash2,
  Users,
  X as XIcon,
} from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { CheckStatus, computeFullMarriageMatch, DoshamPerson, PoruthamResult } from '../../src/vedic/porutham';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal, Segmented, StateView } from '../../src/components/ui';
import { MatchAiCard } from '../../src/components/MatchAiCard';
import { buildMatchPrompt } from '../../src/vedic/poruthamPrompt';
import { deleteMatch, loadMatchHistory, MatchRecord, saveMatch } from '../../src/services/poruthamHistory';
import type { BirthInput } from '../../src/vedic/chart';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** What each porutham stands for, in plain words. */
const PORUTHAM_META: Record<string, { icon: IconType; en: string; ta: string }> = {
  dinam: { icon: HeartPulse, en: 'Health & longevity', ta: 'ஆரோக்கியம், ஆயுள்' },
  ganam: { icon: Users, en: 'Temperament', ta: 'குணம், மனப்பொருத்தம்' },
  mahendram: { icon: Baby, en: 'Children & growth', ta: 'சந்ததி, வளர்ச்சி' },
  'sthree-dheergam': { icon: Coins, en: 'Prosperity of the wife', ta: 'மனைவி நலம், செல்வம்' },
  yoni: { icon: Flame, en: 'Intimacy & harmony', ta: 'தாம்பத்யம்' },
  rasi: { icon: Moon, en: 'Moon-sign harmony', ta: 'ராசி இணக்கம்' },
  rasiyathipathi: { icon: Crown, en: 'Rasi lords friendship', ta: 'ராசி அதிபதி நட்பு' },
  vasyam: { icon: Link2, en: 'Mutual attraction', ta: 'ஈர்ப்பு, வசியம்' },
  rajju: { icon: ShieldCheck, en: 'Strength of the marriage', ta: 'மாங்கல்ய பலம்' },
  vedhai: { icon: ShieldCheck, en: 'Free from obstruction', ta: 'தடையின்மை' },
};

const splitName = (full: string) => {
  const i = full.indexOf(' (');
  return i < 0 ? { main: full, sub: '' } : { main: full.slice(0, i), sub: full.slice(i + 2).replace(/\)$/, '') };
};

/* ---------- Animated pieces ---------- */

/** Two stars travel toward each other, meet in a heart, while the 10 poruthams tick off one by one. */
function MatchingLoader({ names, bride, groom }: { names: string[]; bride: string; groom: string }) {
  const { theme, t } = useVinnoli();
  const conv = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(0);

  useEffect(() => {
    const move = Animated.timing(conv, { toValue: 1, duration: 2300, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    const ring = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
    const loops = [
      ring(ripple, 0),
      ring(ripple2, 750),
      Animated.loop(
        Animated.sequence([
          Animated.timing(beat, { toValue: 1.18, duration: 360, useNativeDriver: true }),
          Animated.timing(beat, { toValue: 1, duration: 420, useNativeDriver: true }),
        ])
      ),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 5200, easing: Easing.linear, useNativeDriver: true })),
    ];
    move.start();
    loops.forEach((l) => l.start());
    const id = setInterval(() => setDone((d) => Math.min(d + 1, names.length)), 270);
    return () => {
      move.stop();
      loops.forEach((l) => l.stop());
      clearInterval(id);
    };
  }, [conv, ripple, ripple2, beat, spin, names.length]);

  const brideX = conv.interpolate({ inputRange: [0, 1], outputRange: [-104, -22] });
  const groomX = conv.interpolate({ inputRange: [0, 1], outputRange: [104, 22] });
  const heartOp = conv.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 1] });
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rippleStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.4] }) }],
  });

  return (
    <Card style={styles.loaderCard}>
      <View style={styles.stage}>
        <Animated.View style={[styles.dashRing, { borderColor: theme.border, transform: [{ rotate: rot }] }]} />
        <Animated.View style={[styles.ripple, { borderColor: theme.rose }, rippleStyle(ripple)]} />
        <Animated.View style={[styles.ripple, { borderColor: theme.accentBlue }, rippleStyle(ripple2)]} />
        <Animated.View style={[styles.orbWrap, { transform: [{ translateX: brideX }] }]}>
          <LinearGradient colors={theme.brideTone} style={styles.orb}>
            <Text style={styles.orbGlyph}>♀</Text>
          </LinearGradient>
        </Animated.View>
        <Animated.View style={[styles.orbWrap, { transform: [{ translateX: groomX }] }]}>
          <LinearGradient colors={theme.groomTone} style={styles.orb}>
            <Text style={styles.orbGlyph}>♂</Text>
          </LinearGradient>
        </Animated.View>
        <Animated.View style={{ opacity: heartOp, transform: [{ scale: beat }] }}>
          <Heart size={34} color={theme.rose} fill={theme.rose} />
        </Animated.View>
      </View>

      <Text style={[styles.loaderTitle, { color: theme.textPrimary }]} numberOfLines={1}>
        {bride} ♥ {groom}
      </Text>
      <Text style={[styles.loaderSub, { color: theme.textMuted }]}>{t('பொருத்தங்களை ஆராய்கிறது…', 'Weighing the poruthams…')}</Text>

      <View style={[styles.progTrack, { backgroundColor: theme.bgSubtle }]}>
        <LinearGradient
          colors={theme.gradientPrimary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progFill, { width: `${(done / Math.max(names.length, 1)) * 100}%` }]}
        />
      </View>

      <View style={styles.checkGrid}>
        {names.map((n, i) => {
          const ok = i < done;
          const now = i === done;
          return (
            <View
              key={n}
              style={[styles.checkChip, { backgroundColor: ok ? theme.greenSoft : theme.bgSubtle, borderColor: now ? theme.accentBlue : 'transparent' }]}
            >
              <View style={[styles.checkDot, { backgroundColor: ok ? theme.green : theme.border }]}>
                {ok ? <Check size={10} color="#FFF" strokeWidth={3.4} /> : null}
              </View>
              <Text style={{ color: ok ? theme.textPrimary : theme.textMuted, fontSize: 11.5, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                {n}
              </Text>
            </View>
          );
        })}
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
    Animated.sequence([Animated.delay(delay), Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true })]).start();
  }, [delay, s]);
  return <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>;
}

/* ---------- Screen ---------- */

type Who = 'bride' | 'groom';

export default function PoruthamScreen() {
  const { lang, theme, t, savedProfiles, ayanamsa } = useVinnoli();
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
  const [tab, setTab] = useState<'porutham' | 'dosham' | 'sandhi'>('porutham');
  const [mainView, setMainView] = useState<'match' | 'history'>('match');
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [histOpen, setHistOpen] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadMatchHistory().then((h) => alive && setHistory(h));
    return () => {
      alive = false;
    };
  }, []);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const link = useRef(new Animated.Value(0)).current;
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const bothReady = !!bridePlace && !!groomPlace;
  useEffect(() => {
    Animated.timing(link, {
      toValue: bothReady ? 1 : bridePlace || groomPlace ? 0.4 : 0,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [bothReady, bridePlace, groomPlace, link]);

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
    }).then(setHistory);
    setResult(res);
    setOpenId(res.items.find((i) => !i.critical && i.status === 'mismatch')?.id ?? null);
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
    deleteMatch(id).then(setHistory);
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
  const tone = active === 'bride' ? theme.brideTone : theme.groomTone;

  const mandatory = result?.items.filter((i) => i.critical) ?? [];
  const others = result?.items.filter((i) => !i.critical) ?? [];
  const counts = {
    match: result?.items.filter((i) => i.status === 'match').length ?? 0,
    partial: result?.items.filter((i) => i.status === 'partial').length ?? 0,
    mismatch: result?.items.filter((i) => i.status === 'mismatch').length ?? 0,
  };
  const nm = (it: { nameTa: string; nameEn: string }) => splitName(lang === 'ta' ? it.nameTa : it.nameEn);
  const loaderNames = (result?.items ?? []).map((i) => nm(i).main);
  const meta = (id: string) => PORUTHAM_META[id];

  /** Big tappable avatar used as the Bride / Groom selector in the hero. */
  const avatar = (who: Who) => {
    const isActive = active === who;
    const p = person(who);
    const tn = who === 'bride' ? theme.brideTone : theme.groomTone;
    return (
      <Pressable onPress={() => setActive(who)} accessibilityRole="tab" accessibilityState={{ selected: isActive }} style={styles.avatarCol}>
        <View style={[styles.avatarRing, { borderColor: isActive ? '#FFF' : 'rgba(255,255,255,0.28)' }]}>
          <LinearGradient colors={tn} style={styles.avatarBig}>
            <Text style={styles.avatarGlyphBig}>{who === 'bride' ? '♀' : '♂'}</Text>
          </LinearGradient>
          {p.place ? (
            <View style={[styles.avatarBadge, { backgroundColor: theme.green }]}>
              <Check size={11} color="#FFF" strokeWidth={3.4} />
            </View>
          ) : null}
        </View>
        <Text style={[styles.avatarName, { opacity: isActive ? 1 : 0.75 }]} numberOfLines={1}>
          {who === 'bride' ? bride : groom}
        </Text>
        <Text style={styles.avatarSub} numberOfLines={1}>
          {p.place ? p.place.label.split(',')[0] : t('ஊர் தேவை', 'Place needed')}
        </Text>
      </Pressable>
    );
  };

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
  const tiles: { id: typeof tab; icon: IconType; ta: string; en: string; value: string; status: CheckStatus }[] = [
    { id: 'porutham', icon: Heart, ta: '10 பொருத்தம்', en: '10 Porutham', value: `${result?.totalScore ?? 0}/10`, status: poruthamStatus },
    { id: 'dosham', icon: Flame, ta: 'தோஷம்', en: 'Dosham', value: `${doshamClear}/${result?.dosham?.length ?? 3} ${t('தெளிவு', 'clear')}`, status: doshamStatus },
    { id: 'sandhi', icon: Hourglass, ta: 'தசா சந்தி', en: 'Dasa Sandhi', value: sandhiStatus === 'match' ? t('நிலையானது', 'Steady') : sandhiStatus === 'partial' ? t('கவனம்', 'Caution') : t('காத்திருக்கவும்', 'Wait'), status: sandhiStatus },
  ];

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: 64 + Math.max(insets.bottom, 12) + 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <LinearGradient colors={skyColors('Ve')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <SkyCardBackground planet="Ve" side="left" />
          <Heart pointerEvents="none" size={190} color="rgba(255,255,255,0.07)" fill="rgba(255,255,255,0.07)" style={styles.heroMark} />
          <Text style={styles.heroTitle}>{t('திருமணப் பொருத்தம்', 'Marriage Porutham')}</Text>
          <Text style={styles.heroSub}>{t('10 பொருத்தம் · செவ்வாய் தோஷம் · தசா சந்தி', '10 poruthams · Sevvai dosham · Dasha sandhi')}</Text>

          {phase === 'form' ? (
            <View style={styles.coupleStage}>
              {avatar('bride')}
              <View style={styles.linkBox}>
                <View style={styles.linkTrack}>
                  <Animated.View style={[styles.linkFill, { width: link.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
                </View>
                <View style={[styles.linkHeart, { backgroundColor: bothReady ? '#FFF' : 'rgba(255,255,255,0.22)' }]}>
                  <Heart size={16} color={bothReady ? theme.rose : '#FFF'} fill={bothReady ? theme.rose : 'transparent'} />
                </View>
              </View>
              {avatar('groom')}
            </View>
          ) : null}
        </LinearGradient>

        <View style={styles.body}>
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
                history.map((rec) => {
                  const open = histOpen === rec.id;
                  const col = rec.isMatched ? theme.green : rec.totalScore >= 5 ? theme.amber : theme.rose;
                  const soft = rec.isMatched ? theme.greenSoft : rec.totalScore >= 5 ? theme.amberSoft : theme.roseSoft;
                  return (
                    <Card key={rec.id} style={styles.histCard}>
                      <Pressable onPress={() => openRecord(rec)} accessibilityRole="button" style={styles.histTop}>
                        <View style={[styles.histScore, { backgroundColor: soft }]}>
                          <Text style={{ color: col, fontSize: 20, fontWeight: '800' }}>{rec.totalScore}</Text>
                          <Text style={{ color: col, fontSize: 10, fontWeight: '800' }}>/10</Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[styles.histNames, { color: theme.textPrimary }]} numberOfLines={1}>
                            {rec.bride.name} ♥ {rec.groom.name}
                          </Text>
                          <Text style={[styles.formHint, { color: theme.textMuted }]} numberOfLines={1}>
                            {fmtWhen(rec.savedAt)} · {t(rec.verdictTa, rec.verdictEn)}
                          </Text>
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
                          <MatchAiCard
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
                      <Text style={[styles.formHint, { color: theme.textMuted }]}>{t('துல்லியமான நேரம் முக்கியம்', 'An accurate birth time matters')}</Text>
                    </View>
                    <Text style={[styles.step, { color: theme.textMuted, backgroundColor: theme.bgSubtle }]}>{active === 'bride' ? '1/2' : '2/2'}</Text>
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
                <LinearGradient colors={bothReady ? theme.gradientPrimary : [theme.border, theme.border]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.matchBtn}>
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
            <View key={runId} style={{ gap: 16 }}>
              {/* Verdict */}
              <Reveal distance={18} duration={480}>
                <LinearGradient colors={result.isMatched ? theme.verdictMatch : theme.verdictCaution} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.verdictCard}>
                  {result.isMatched ? <FloatingHearts color="rgba(255,255,255,0.7)" /> : null}
                  <View style={styles.coupleRow}>
                    <View style={styles.coupleSide}>
                      <View style={styles.coupleAvatar}>
                        <Text style={styles.avatarGlyph}>♀</Text>
                      </View>
                      <Text style={styles.coupleName} numberOfLines={1}>
                        {bride}
                      </Text>
                      <Text style={styles.coupleStar} numberOfLines={1}>
                        {result.brideNakTa} · {result.brideRasiTa}
                      </Text>
                    </View>
                    <Pop delay={300}>
                      <Heart size={26} color="#FFF" fill="#FFF" />
                    </Pop>
                    <View style={styles.coupleSide}>
                      <View style={styles.coupleAvatar}>
                        <Text style={styles.avatarGlyph}>♂</Text>
                      </View>
                      <Text style={styles.coupleName} numberOfLines={1}>
                        {groom}
                      </Text>
                      <Text style={styles.coupleStar} numberOfLines={1}>
                        {result.groomNakTa} · {result.groomRasiTa}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'center' }}>
                    <ScoreRing score={result.totalScore} total={10} color="#FFFFFF" track="rgba(255,255,255,0.25)" />
                  </View>

                  <Text style={styles.verdictText}>{t(result.verdictTa, result.verdictEn)}</Text>

                  <View style={styles.segRow}>
                    {result.items.map((it, i) => (
                      <Pop key={it.id} delay={500 + i * 70}>
                        <View style={[styles.seg, { backgroundColor: it.status === 'match' ? '#FFFFFF' : it.status === 'partial' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)' }]} />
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

              {/* Section tabs */}
              <View style={styles.tileRow}>
                {tiles.map((x) => {
                  const on = tab === x.id;
                  const col = statusColor(x.status);
                  return (
                    <Pressable
                      key={x.id}
                      onPress={() => setTab(x.id)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: on }}
                      style={[styles.tile, { backgroundColor: on ? statusSoft(x.status) : theme.bgSurface, borderColor: on ? col : theme.border, borderWidth: on ? 2 : 1 }]}
                    >
                      <View style={[styles.tileIcon, { backgroundColor: on ? theme.bgSurface : statusSoft(x.status) }]}>
                        <x.icon size={16} color={col} strokeWidth={2.4} />
                      </View>
                      <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '800' }} numberOfLines={1}>
                        {lang === 'ta' ? x.ta : x.en}
                      </Text>
                      <Text style={{ color: col, fontSize: 14.5, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>
                        {x.value}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {tab === 'porutham' ? (
                <View style={{ gap: 16 }}>
              {/* Mandatory pair */}
              <Reveal delay={120} distance={12}>
                <View style={{ gap: 10 }}>
                  <View style={styles.rowHead}>
                    <ShieldCheck size={15} color={theme.rose} />
                    <Text style={[styles.overline, { color: theme.textMuted }]}>{t('கட்டாய பொருத்தங்கள்', 'MANDATORY — MUST PASS')}</Text>
                  </View>
                  {mandatory.map((it) => {
                    const M = meta(it.id);
                    return (
                      <View key={it.id} style={[styles.mandCard, { backgroundColor: theme.bgSurface, borderColor: statusColor(it.status) + '55' }]}>
                        <View style={[styles.mandBar, { backgroundColor: statusColor(it.status) }]} />
                        <View style={[styles.mandIcon, { backgroundColor: statusSoft(it.status) }]}>
                          <M.icon size={20} color={statusColor(it.status)} strokeWidth={2.2} />
                        </View>
                        <View style={{ flex: 1, gap: 3 }}>
                          <View style={styles.mandTop}>
                            <Text style={[styles.mandName, { color: theme.textPrimary }]} numberOfLines={1}>
                              {nm(it).main}
                            </Text>
                            <View style={[styles.statusPill, { backgroundColor: statusSoft(it.status) }]}>
                              {statusIcon(it.status, 12)}
                              <Text style={{ color: statusColor(it.status), fontSize: 11, fontWeight: '800' }}>{statusLabel(it.status)}</Text>
                            </View>
                          </View>
                          <Text style={[styles.itemNote, { color: theme.textMuted }]}>{lang === 'ta' ? it.noteTa : it.noteEn}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Reveal>

              {/* Other 8 as an accordion list */}
              <Reveal delay={170} distance={12}>
                <View style={{ gap: 8 }}>
                  <Text style={[styles.overline, { color: theme.textMuted, paddingHorizontal: 2 }]}>{t('மற்ற 8 பொருத்தங்கள்', 'THE OTHER 8 PORUTHAMS')}</Text>
                  <Card style={styles.listCard}>
                    {others.map((it, i) => {
                      const open = openId === it.id;
                      const M = meta(it.id);
                      return (
                        <View key={it.id} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border } : undefined}>
                          <Pressable
                            onPress={() => setOpenId(open ? null : it.id)}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: open }}
                            style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: theme.bgSubtle }]}
                          >
                            <View style={[styles.gridIcon, { backgroundColor: statusSoft(it.status) }]}>
                              <M.icon size={17} color={statusColor(it.status)} strokeWidth={2.2} />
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
                              <Text style={{ color: statusColor(it.status), fontSize: 11, fontWeight: '800' }}>{statusLabel(it.status)}</Text>
                            </View>
                            <ChevronDown size={16} color={theme.textMuted} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
                          </Pressable>
                          {open ? (
                            <Reveal distance={4} duration={220}>
                              <Text style={[styles.itemNote, styles.listNote, { color: theme.textMuted, backgroundColor: theme.bgSubtle }]}>{lang === 'ta' ? it.noteTa : it.noteEn}</Text>
                            </Reveal>
                          ) : null}
                        </View>
                      );
                    })}
                  </Card>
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
                        <View style={styles.sevRow}>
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
                      <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{lang === 'ta' ? result.dashaSandhi.lordsNoteTa : result.dashaSandhi.lordsNoteEn}</Text>
                    </Card>

                    {([['bride', bride, result.dashaSandhi.bride], ['groom', groom, result.dashaSandhi.groom]] as const).map(([k, who, d]) => {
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
                            <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{d.endIso.slice(0, 7)}</Text>
                          </View>
                          <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>{lang === 'ta' ? d.noteTa : d.noteEn}</Text>
                        </Card>
                      );
                    })}
                  </View>
                </Reveal>
              ) : null}

              <Reveal delay={200} distance={12}>
                <MatchAiCard title={t('உங்கள் எதிர்கால வாழ்க்கை எப்படி இருக்கும்?', 'How will your life together unfold?')} build={promptFor(result, bride, groom)} />
              </Reveal>

              <Card style={styles.doshaCard}>
                <View style={styles.rowHead}>
                  <ScrollText size={16} color={theme.accentBlue} />
                  <Text style={[styles.formTitle, { color: theme.textPrimary }]}>{t('பாரம்பரிய விதி', 'Traditional rule of thumb')}</Text>
                </View>
                <Text style={[styles.doshaTxt, { color: theme.textMuted }]}>
                  {t(
                    '10 பொருத்தங்களில் குறைந்தது 6 இருக்க வேண்டும்; ரஜ்ஜு, வேதை இரண்டும் கட்டாயம். 8+ மிகவும் உத்தமம். தேவ–மனித கணம், ராசி நட்பு ஆகியவை அரை மதிப்பெண்.',
                    'At least 6 of 10 should match, and Rajju & Vedhai are mandatory. 8+ is highly recommended. Deva–Manushya ganam and a friendly-lords Rasi count as half a point.'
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
  emptyHist: { alignItems: 'center', gap: 8, padding: 26 },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  histCard: { padding: 0, overflow: 'hidden' },
  histTop: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  histScore: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  histNames: { fontSize: 16, fontWeight: '800' },
  histActions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  histBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 12 },
  hero: { overflow: 'hidden', paddingHorizontal: 18, paddingBottom: 22, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, gap: 4 },
  heroMark: { position: 'absolute', right: -20, top: -14 },
  heroTitle: { color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5 },
  coupleStage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  avatarCol: { width: 96, alignItems: 'center', gap: 3 },
  avatarRing: { padding: 4, borderRadius: 44, borderWidth: 2.5 },
  avatarBig: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  avatarGlyphBig: { color: '#FFF', fontSize: 30, fontWeight: '800' },
  avatarBadge: { position: 'absolute', right: -2, bottom: 0, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF' },
  avatarName: { color: '#FFF', fontSize: 14, fontWeight: '800', marginTop: 4, maxWidth: 96 },
  avatarSub: { color: 'rgba(255,255,255,0.78)', fontSize: 11, maxWidth: 96 },
  linkBox: { flex: 1, height: 36, justifyContent: 'center', marginHorizontal: 6, marginBottom: 30 },
  linkTrack: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  linkFill: { height: 4, borderRadius: 2, backgroundColor: '#FFF' },
  linkHeart: { position: 'absolute', alignSelf: 'center', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabGlyph: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  body: { padding: 16, gap: 14 },
  strip: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  formCard: { padding: 16, gap: 12, overflow: 'visible' },
  formHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  formAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  formTitle: { fontSize: 15, fontWeight: '800' },
  formHint: { fontSize: 11.5, lineHeight: 16 },
  step: { fontSize: 11, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, borderRadius: 14 },
  matchBtn: { borderRadius: 18, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  matchBtnText: { fontSize: 16, fontWeight: '800' },
  overline: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  tileRow: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 18, padding: 10, gap: 4 },
  tileIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  sectionNote: { fontSize: 12, lineHeight: 18, paddingHorizontal: 2 },
  dashaFlow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dashaLordBox: { flex: 1, borderRadius: 14, padding: 10, gap: 2 },
  dashaCap: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8 },
  dashaDates: { flexDirection: 'row', justifyContent: 'space-between' },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loaderCard: { padding: 20, alignItems: 'center', gap: 12 },
  stage: { width: '100%', height: 150, alignItems: 'center', justifyContent: 'center' },
  dashRing: { position: 'absolute', width: 132, height: 132, borderRadius: 66, borderWidth: 1.5, borderStyle: 'dashed' },
  ripple: { position: 'absolute', width: 70, height: 70, borderRadius: 35, borderWidth: 2 },
  orbWrap: { position: 'absolute' },
  orb: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  orbGlyph: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  loaderTitle: { fontSize: 16, fontWeight: '800', maxWidth: '100%' },
  loaderSub: { fontSize: 12.5, fontWeight: '600', marginTop: -6 },
  progTrack: { alignSelf: 'stretch', height: 6, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: 6, borderRadius: 3 },
  checkGrid: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  checkChip: { width: '48.8%', flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 7 },
  checkDot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  verdictCard: { borderRadius: 28, padding: 20, gap: 16, overflow: 'hidden' },
  coupleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  coupleSide: { flex: 1, alignItems: 'center', gap: 3 },
  coupleAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  avatarGlyph: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  coupleName: { color: '#FFF', fontSize: 14, fontWeight: '800', maxWidth: '100%' },
  coupleStar: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600', maxWidth: '100%' },
  segRow: { flexDirection: 'row', gap: 5, justifyContent: 'center' },
  seg: { width: 22, height: 6, borderRadius: 3 },
  legendRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  legendPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  legendNum: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  legendTxt: { color: 'rgba(255,255,255,0.85)', fontSize: 11.5, fontWeight: '700' },
  verdictText: { color: '#FFF', fontSize: 18, fontWeight: '800', textAlign: 'center', lineHeight: 25 },
  mandCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, borderWidth: 1, padding: 14, paddingLeft: 18, overflow: 'hidden' },
  mandBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  mandIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  mandTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mandName: { fontSize: 14, fontWeight: '800', flex: 1 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
  listCard: { padding: 0, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  listName: { fontSize: 14, fontWeight: '800' },
  listNote: { paddingHorizontal: 16, paddingVertical: 12 },
  gridIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  doshaCard: { padding: 16, gap: 10 },
  doshaIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doshaMain: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  sevRow: { flexDirection: 'row', gap: 10 },
  sevCol: { flex: 1, borderRadius: 16, padding: 12, gap: 8 },
  doshaTxt: { fontSize: 12, lineHeight: 18 },
  itemNote: { fontSize: 12.5, lineHeight: 18 },
  editBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 16, borderWidth: 1 },
});
