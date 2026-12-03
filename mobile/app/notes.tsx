import React, { useMemo, useState } from 'react';
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Hourglass, ShieldCheck, TriangleAlert, X } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { Card, Reveal, Segmented } from '../src/components/ui';
import { GRAHAS, NAKSHATRAS, PlanetId, RASIS } from '../src/vedic/constants';
import { GRAHA_NOTES, HOUSE_AREA, Pair, TERMS } from '../src/components/notes/content';
import { Bullets, Fact, Glyph } from '../src/components/notes/parts';
import { SaturnTab } from '../src/components/notes/SaturnTab';
import { SaturnBackdrop } from '../src/components/notes/SaturnBackdrop';

type Tab = 'me' | 'saturn' | 'planets' | 'learn';
const ORDER: PlanetId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];

export default function NotesScreen() {
  const { theme, t, lang, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tamil = lang === 'ta';
  const L = (a: string, b: string) => (tamil ? a : b);
  const P = (p: Pair) => (tamil ? p[0] : p[1]);

  const dm = chart.dasha.currentMahadasha;
  const bm = chart.dasha.currentBhukti;
  const [tab, setTab] = useState<Tab>('me');
  const night = tab === 'saturn';
  const [pick, setPick] = useState<PlanetId>(dm.lord);
  const [openTerm, setOpenTerm] = useState<number | null>(0);
  const [nowMs] = useState(() => Date.now());

  const me = useMemo(() => {
    const g = GRAHA_NOTES[dm.lord];
    const p = chart.placements.find((x) => x.id === dm.lord);
    const area = p ? HOUSE_AREA[p.house - 1] : null;
    const tone = !p ? 'mixed' : p.verdict === 'Strong' || p.verdict === 'Stable' ? 'good' : p.verdict === 'Burdened' ? 'hard' : 'mixed';
    const hidden = !!p && [6, 8, 12].includes(p.house);
    const ta: string[] = [];
    const en: string[] = [];
    if (p && area) {
      ta.push(`நீங்கள் தற்போது ${dm.lordTa} தசையில், ${bm.lordTa} புக்தியில் இருக்கிறீர்கள். உங்கள் ஜாதகத்தில் ${dm.lordTa} ${p.signTa} ராசியில் ${p.house}-ம் இடத்தில் (${p.dignityTa}) இருக்கிறார். அதனால் இந்தக் காலத்தில் ${area[0]} தொடர்பான விஷயங்கள் வாழ்க்கையில் முன்னிலை பெறும்.`);
      en.push(`You are in the ${dm.lordEn} dasha and ${bm.lordEn} bhukti. In your chart ${dm.lordEn} sits in ${p.signEn}, the ${p.house}th house (${p.dignity}). So ${area[1]} will come to the front in this period.`);
    }
    if (tone === 'good') {
      ta.push(`இந்தக் கிரகம் உங்கள் ஜாதகத்தில் பலமான நிலையில் உள்ளது. ${g.strong[0]}`);
      en.push(`This planet is well supported in your chart. ${g.strong[1]}`);
    } else if (tone === 'hard') {
      ta.push(`இந்தக் கிரகம் உங்கள் ஜாதகத்தில் சற்று பலவீனமாக உள்ளது. ${g.weak[0]} கவலை வேண்டாம்; கீழே உள்ள வழிமுறைகள் உங்களுக்குப் பாதுகாப்பாக இருக்கும்.`);
      en.push(`This planet is a little weak in your chart. ${g.weak[1]} Do not worry; the steps below will protect you.`);
    } else {
      ta.push(`நன்மையும் சவாலும் கலந்த காலம். நன்மைகள்: ${g.strong[0]} கவனிக்க: ${g.weak[0]}`);
      en.push(`A mix of help and challenge. Good side: ${g.strong[1]} Watch for: ${g.weak[1]}`);
    }
    if (hidden) {
      ta.push('இந்தக் கிரகம் மறைவு ஸ்தானத்தில் (6, 8, 12) இருப்பதால், முயற்சிகளுக்குப் பலன் சற்று தாமதமாக வரலாம். பொறுமையுடன் தொடருங்கள்.');
      en.push('Because it sits in a hidden house (6, 8 or 12), results may come late. Stay patient.');
    }
    if (p?.retrograde && dm.lord !== 'Ra' && dm.lord !== 'Ke') {
      ta.push('வக்ர நிலையில் இருப்பதால் பலன்கள் உள்முகமாகவும் தாமதமாகவும் வரலாம்.');
      en.push('Being retrograde, results turn inward and arrive late.');
    }
    if (p?.combust) {
      ta.push('சூரியனுக்கு மிக அருகில் (அஸ்தமனம்) இருப்பதால் இதன் பலம் சற்று குறைந்திருக்கும்.');
      en.push('It is close to the Sun (combust), so its strength is slightly reduced.');
    }
    const start = Date.parse(dm.startIso);
    const end = Date.parse(dm.endIso);
    return {
      g,
      p,
      tone,
      msg: (tamil ? ta : en).join(' '),
      progress: Math.min(1, Math.max(0, (nowMs - start) / (end - start))),
      left: Math.max(0, (end - nowMs) / (365.25 * 864e5)).toFixed(1),
    };
  }, [chart, dm, bm, tamil, nowMs]);

  const bg = GRAHA_NOTES[bm.lord];
  const sh = chart.shaniPhase;
  const strong = chart.strongest;
  const weak = chart.weakest;

  const toggleTerm = (i: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenTerm(openTerm === i ? null : i);
  };

  const selected = GRAHA_NOTES[pick];
  const isClassic = pick !== 'Ra' && pick !== 'Ke';
  const selPlace = chart.placements.find((x) => x.id === pick);

  return (
    <View style={[styles.root, { backgroundColor: night ? '#080618' : theme.bgCanvas, paddingTop: insets.top }]}>
      {night ? <SaturnBackdrop /> : null}
      <View style={[styles.navHeader, { borderBottomColor: night ? 'rgba(255,255,255,0.12)' : theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
          <ChevronLeft size={22} color={night ? '#FFE9A8' : theme.accentBlue} />
          <Text style={[styles.backText, { color: night ? '#FFE9A8' : theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: night ? '#F4F1FF' : theme.textPrimary }]}>{t('குறிப்புகள்', 'Notes')}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { id: 'me', label: t('எனக்காக', 'For you') },
            { id: 'saturn', label: t('சனி', 'Saturn') },
            { id: 'planets', label: t('கிரகங்கள்', 'Planets') },
            { id: 'learn', label: t('அறிக', 'Learn') },
          ]}
        />

        {tab === 'me' ? (
          <>
            {/* current period + personal message */}
            <Reveal key="hero">
              <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
                <View style={styles.heroHead}>
                  <Glyph id={dm.lord} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroCap}>{t('உங்கள் தற்போதைய காலம்', 'YOUR CURRENT PERIOD')}</Text>
                    <Text style={styles.heroTitle}>
                      {L(dm.lordTa, dm.lordEn)} {t('தசை', 'Dasha')}
                    </Text>
                  </View>
                  <View style={styles.leftPill}>
                    <Hourglass size={12} color="#FFE9A8" />
                    <Text style={styles.leftTxt}>{t(`${me.left} ஆண்டு`, `${me.left} yrs`)}</Text>
                  </View>
                </View>
                <Text style={styles.heroSub}>
                  {t('புக்தி', 'Bhukti')} · {L(bm.lordTa, bm.lordEn)}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.round(me.progress * 100)}%` }]} />
                </View>
                <View style={styles.yearsRow}>
                  <Text style={styles.yearTxt}>{new Date(dm.startIso).getFullYear()}</Text>
                  <Text style={styles.yearTxt}>{new Date(dm.endIso).getFullYear()}</Text>
                </View>
                <View style={styles.msgBox}>
                  <Text style={styles.msgCap}>{t('உங்களுக்கான செய்தி', 'A MESSAGE FOR YOU')}</Text>
                  <Text style={styles.msgTxt}>{me.msg}</Text>
                </View>
              </LinearGradient>
            </Reveal>

            <Reveal delay={60}>
              <Card style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.green + '22' }]}>
                    <Check size={16} color={theme.green} strokeWidth={3} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('இந்தக் காலத்தில் செய்யவும்', 'Do in this period')}</Text>
                </View>
                <Bullets items={me.g.dos} kind="do" tamil={tamil} color={theme.green} />
              </Card>
            </Reveal>

            <Reveal delay={90}>
              <Card style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.rose + '22' }]}>
                    <X size={16} color={theme.rose} strokeWidth={3} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('தவிர்க்கவும்', 'Avoid in this period')}</Text>
                </View>
                <Bullets items={me.g.donts} kind="dont" tamil={tamil} color={theme.rose} />
              </Card>
            </Reveal>

            <Reveal delay={120}>
              <Card style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.accentBlueSoft }]}>
                    <ShieldCheck size={16} color={theme.accentBlue} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('பாதுகாப்பு வழிபாடு', 'Protection & remedies')}</Text>
                </View>
                <View style={styles.facts}>
                  <Fact cap={t('நாள்', 'DAY')} value={P(me.g.day)} />
                  <Fact cap={t('தெய்வம்', 'DEITY')} value={P(me.g.deity)} />
                </View>
                <View style={styles.facts}>
                  <Fact cap={t('நிறம்', 'COLOUR')} value={P(me.g.color)} />
                  <Fact cap={t('தானம்', 'DONATE')} value={P(me.g.grain)} />
                </View>
                <Bullets items={me.g.remedy} kind="dot" tamil={tamil} color={theme.accentBlue} />
              </Card>
            </Reveal>

            <Reveal delay={150}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('தற்போதைய புக்தி', 'CURRENT BHUKTI')}</Text>
                <View style={styles.bhRow}>
                  <Glyph id={bm.lord} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bhTitle, { color: theme.textPrimary }]}>
                      {L(bm.lordTa, bm.lordEn)} {t('புக்தி', 'Bhukti')}
                    </Text>
                    <Text style={[styles.bhSub, { color: theme.textMuted }]}>
                      {new Date(bm.startIso).getFullYear()} – {new Date(bm.endIso).getFullYear()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.para, { color: theme.textPrimary }]}>{P(bg.sub)}</Text>
                <Text style={[styles.paraMuted, { color: theme.textMuted }]}>{P(bg.remedy[0])}</Text>
              </Card>
            </Reveal>

            <Reveal delay={180}>
              <Pressable onPress={() => setTab('saturn')} accessibilityRole="button">
                <Card style={[styles.card, sh.active && { borderColor: theme.amber, borderWidth: 1.2 }]}>
                  <View style={styles.cardHead}>
                    <View style={[styles.headIcon, { backgroundColor: (sh.active ? theme.amber : theme.green) + '22' }]}>
                      <TriangleAlert size={16} color={sh.active ? theme.amber : theme.green} />
                    </View>
                    <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('சனிப் பெயர்ச்சி நிலை', 'Saturn transit')}</Text>
                    <ChevronRight size={18} color={theme.textMuted} />
                  </View>
                  <Text style={[styles.para, { color: theme.textPrimary, fontWeight: '800' }]}>{L(sh.titleTa, sh.titleEn)}</Text>
                  <Text style={[styles.paraMuted, { color: theme.textMuted }]}>{t('மீதமுள்ள காலம், செய்ய வேண்டியவை, 12 ராசி பலன் — முழு விவரம் காண தட்டவும்.', 'Time left, what to do and all 12 signs — tap for the full view.')}</Text>
                </Card>
              </Pressable>
            </Reveal>

            <Reveal delay={195}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('உங்கள் தசை வரிசை', 'YOUR DASHA TIMELINE')}</Text>
                <View style={{ gap: 8 }}>
                  {chart.dasha.mahadashas.map((m) => {
                    const cur = m.lord === dm.lord && m.startIso === dm.startIso;
                    const past = Date.parse(m.endIso) < nowMs;
                    return (
                      <View key={m.startIso} style={[styles.dRow, { backgroundColor: cur ? theme.accentBlueSoft : theme.bgSubtle, opacity: past ? 0.55 : 1 }]}>
                        <Glyph id={m.lord} size={30} />
                        <Text style={[styles.dName, { color: cur ? theme.accentBlue : theme.textPrimary }]}>{L(m.lordTa, m.lordEn)}</Text>
                        <View style={{ flex: 1 }} />
                        <Text style={[styles.dYears, { color: theme.textMuted }]}>
                          {new Date(m.startIso).getFullYear()} – {new Date(m.endIso).getFullYear()}
                        </Text>
                        {cur ? (
                          <View style={[styles.dNow, { backgroundColor: theme.accentBlue }]}>
                            <Text style={styles.dNowTxt}>{t('இப்போது', 'NOW')}</Text>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </Card>
            </Reveal>

            <Reveal delay={210}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('உங்கள் பலமும் கவனமும்', 'YOUR STRENGTH & WATCH-POINT')}</Text>
                <View style={styles.swRow}>
                  <Glyph id={strong.id as PlanetId} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.swTitle, { color: theme.green }]}>
                      {t('பலமான கிரகம்', 'Strongest')} · {L(strong.ta, strong.en)}
                    </Text>
                    <Text style={[styles.paraMuted, { color: theme.textMuted }]}>
                      {strong.id !== 'La' ? P(GRAHA_NOTES[strong.id as PlanetId].strong) : ''}
                    </Text>
                  </View>
                </View>
                <View style={[styles.sep, { backgroundColor: theme.border }]} />
                <View style={styles.swRow}>
                  <Glyph id={weak.id as PlanetId} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.swTitle, { color: theme.rose }]}>
                      {t('கவனிக்க வேண்டிய கிரகம்', 'Needs care')} · {L(weak.ta, weak.en)}
                    </Text>
                    <Text style={[styles.paraMuted, { color: theme.textMuted }]}>
                      {weak.id !== 'La' ? `${P(GRAHA_NOTES[weak.id as PlanetId].weak)} ${P(GRAHA_NOTES[weak.id as PlanetId].remedy[0])}` : ''}
                    </Text>
                  </View>
                </View>
              </Card>
            </Reveal>

            <Text style={[styles.disclaimer, { color: theme.textMuted }]}>
              {t('இவை பாரம்பரிய ஜோதிட வழிகாட்டுதல்கள் மட்டுமே. உடல்நலம், சட்டம், பணம் தொடர்பான முடிவுகளுக்கு உரிய நிபுணரை அணுகவும்.', 'These are traditional guidance only. For health, legal or money decisions, consult a qualified professional.')}
            </Text>
          </>
        ) : null}

        {tab === 'saturn' ? <SaturnTab /> : null}

        {tab === 'planets' ? (
          <>
            <Reveal>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={styles.chips}>
                {ORDER.map((id) => {
                  const on = id === pick;
                  return (
                    <Pressable key={id} onPress={() => setPick(id)} style={styles.chip} accessibilityRole="button" accessibilityLabel={L(GRAHAS[id].ta, GRAHAS[id].en)}>
                      <View style={[styles.chipRing, { borderColor: on ? GRAHAS[id].color : 'transparent' }]}>
                        <Glyph id={id} size={44} />
                      </View>
                      <Text style={[styles.chipTxt, { color: on ? theme.textPrimary : theme.textMuted, fontWeight: on ? '800' : '600' }]} numberOfLines={1}>
                        {L(GRAHAS[id].ta, GRAHAS[id].en)}
                      </Text>
                      {id === dm.lord ? <View style={[styles.liveDot, { backgroundColor: theme.accentBlue }]} /> : <View style={styles.liveDot} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Reveal>

            <Reveal key={pick} distance={10} duration={260}>
              <Card style={styles.card}>
                <View style={styles.bhRow}>
                  <Glyph id={pick} size={52} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.planetName, { color: theme.textPrimary }]}>{L(GRAHAS[pick].ta, GRAHAS[pick].en)}</Text>
                    <Text style={[styles.bhSub, { color: theme.textMuted }]}>{P(selected.nick)}</Text>
                  </View>
                </View>
                {pick === dm.lord || selPlace ? (
                  <View style={[styles.mine, { backgroundColor: theme.accentBlueSoft }]}>
                    <Text style={[styles.mineTxt, { color: theme.accentBlue }]}>
                      {pick === dm.lord ? t('உங்கள் தற்போதைய தசை · ', 'Your running dasha · ') : t('உங்கள் ஜாதகத்தில் · ', 'In your chart · ')}
                      {selPlace ? `${L(selPlace.signTa, selPlace.signEn)} · ${selPlace.house}${t('-ம் இடம்', 'th house')} · ${L(selPlace.dignityTa, selPlace.dignity)}` : ''}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.para, { color: theme.textPrimary }]}>{P(selected.who)}</Text>
                <View style={styles.facts}>
                  <Fact cap={t('காரகம்', 'GOVERNS')} value={P(selected.rules)} />
                </View>
                <View style={styles.facts}>
                  <Fact cap={t('நாள்', 'DAY')} value={P(selected.day)} />
                  <Fact cap={t('தசை ஆண்டுகள்', 'DASHA YEARS')} value={`${selected.years}`} />
                </View>
                <View style={styles.facts}>
                  <Fact cap={t('தெய்வம்', 'DEITY')} value={P(selected.deity)} />
                  <Fact cap={t('ரத்தினம்', 'GEM')} value={P(selected.gem)} />
                </View>
                {isClassic ? (
                  <>
                    <View style={styles.facts}>
                      <Fact cap={t('உச்ச ராசி', 'EXALTED IN')} value={RASIS[GRAHAS[pick].exaltSign ?? 0].ta + (tamil ? '' : ` / ${RASIS[GRAHAS[pick].exaltSign ?? 0].en}`)} />
                      <Fact cap={t('நீச ராசி', 'DEBILITATED IN')} value={RASIS[GRAHAS[pick].debilSign ?? 0].ta + (tamil ? '' : ` / ${RASIS[GRAHAS[pick].debilSign ?? 0].en}`)} />
                    </View>
                    <View style={styles.facts}>
                      <Fact cap={t('ஆட்சி ராசி', 'OWN SIGNS')} value={GRAHAS[pick].ownSigns.map((i) => L(RASIS[i].ta, RASIS[i].en)).join(', ')} />
                    </View>
                    <View style={styles.facts}>
                      <Fact cap={t('நட்பு', 'FRIENDS')} value={GRAHAS[pick].friends.map((i) => L(GRAHAS[i].ta, GRAHAS[i].en)).join(', ') || '—'} />
                      <Fact cap={t('பகை', 'ENEMIES')} value={GRAHAS[pick].enemies.map((i) => L(GRAHAS[i].ta, GRAHAS[i].en)).join(', ') || '—'} />
                    </View>
                  </>
                ) : (
                  <Text style={[styles.paraMuted, { color: theme.textMuted }]}>
                    {t('ராகு-கேதுவின் உச்ச/நீச/நட்பு நிலைகள் நூல்களுக்கு நூல் வேறுபடும்; அதனால் இங்கு குறிப்பிடவில்லை.', 'Exaltation, debilitation and friendships of Rahu/Ketu differ between texts, so they are not listed here.')}
                  </Text>
                )}
              </Card>
            </Reveal>

            <Reveal key={`s-${pick}`} delay={50} distance={10} duration={260}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.green }]}>{t('நன்றாக இருந்தால்', 'WHEN STRONG')}</Text>
                <Text style={[styles.para, { color: theme.textPrimary }]}>{P(selected.strong)}</Text>
                <View style={[styles.sep, { backgroundColor: theme.border }]} />
                <Text style={[styles.cap, { color: theme.rose }]}>{t('பலவீனமாக இருந்தால்', 'WHEN TROUBLED')}</Text>
                <Text style={[styles.para, { color: theme.textPrimary }]}>{P(selected.weak)}</Text>
              </Card>
            </Reveal>

            <Reveal key={`d-${pick}`} delay={90} distance={10} duration={260}>
              <Card style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.green + '22' }]}>
                    <Check size={16} color={theme.green} strokeWidth={3} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('செய்யவும்', 'Do')}</Text>
                </View>
                <Bullets items={selected.dos} kind="do" tamil={tamil} color={theme.green} />
                <View style={[styles.sep, { backgroundColor: theme.border }]} />
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.rose + '22' }]}>
                    <X size={16} color={theme.rose} strokeWidth={3} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('தவிர்க்கவும்', 'Avoid')}</Text>
                </View>
                <Bullets items={selected.donts} kind="dont" tamil={tamil} color={theme.rose} />
                <View style={[styles.sep, { backgroundColor: theme.border }]} />
                <View style={styles.cardHead}>
                  <View style={[styles.headIcon, { backgroundColor: theme.accentBlueSoft }]}>
                    <ShieldCheck size={16} color={theme.accentBlue} />
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('பரிகாரம்', 'Remedies')}</Text>
                </View>
                <Bullets items={selected.remedy} kind="dot" tamil={tamil} color={theme.accentBlue} />
              </Card>
            </Reveal>
          </>
        ) : null}

        {tab === 'learn' ? (
          <>
            <Reveal>
              <Text style={[styles.intro, { color: theme.textMuted }]}>
                {t('ஜோதிடம் தெரியாதவர்களுக்கான எளிய விளக்கம். தட்டி விரித்துப் படிக்கவும்.', 'A plain-words guide for beginners. Tap to expand.')}
              </Text>
            </Reveal>
            <Reveal delay={80}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('தசை வரிசை & ஆண்டுகள் (மொத்தம் 120)', 'DASHA ORDER & YEARS (TOTAL 120)')}</Text>
                <View style={styles.chipsWrap}>
                  {(['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'] as PlanetId[]).map((id) => (
                    <View key={id} style={[styles.orderChip, { backgroundColor: theme.bgSubtle }]}>
                      <Glyph id={id} size={24} />
                      <Text style={[styles.orderTxt, { color: theme.textPrimary }]}>
                        {L(GRAHAS[id].ta, GRAHAS[id].en)} · {GRAHA_NOTES[id].years}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={[styles.paraMuted, { color: theme.textMuted }]}>
                  {t('இந்த வரிசையிலேயே தசைகள் நடக்கும்; உங்கள் ஜென்ம நட்சத்திர அதிபதியின் தசையில் தொடங்கி, பிறப்பின் போது மீதமிருந்த ஆண்டுகள் கணக்கிடப்படும்.', 'Dashas always follow this order, starting from the dasha of your birth-star lord with only the balance left at birth.')}
                </Text>
              </Card>
            </Reveal>

            <Reveal delay={100}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('12 ராசிகளும் அதிபதிகளும்', 'THE 12 SIGNS & THEIR LORDS')}</Text>
                <View style={{ gap: 8 }}>
                  {RASIS.map((r) => {
                    const mine = r.index === chart.moonSign.index;
                    return (
                      <View key={r.index} style={[styles.rasiRow, { backgroundColor: mine ? theme.accentBlueSoft : theme.bgSubtle }]}>
                        <Text style={[styles.rasiSym, { color: mine ? theme.accentBlue : theme.textPrimary }]}>{r.symbol}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rasiName, { color: theme.textPrimary }]}>
                            {L(r.ta, r.en)}
                            {mine ? <Text style={{ color: theme.accentBlue }}> · {t('உங்கள் ராசி', 'You')}</Text> : null}
                          </Text>
                          <Text style={[styles.rasiSub, { color: theme.textMuted }]}>
                            {t('அதிபதி', 'Lord')}: {L(GRAHAS[r.lord].ta, GRAHAS[r.lord].en)} · {L(r.elementTa, r.element)} · {r.quality === 'Movable' ? t('சர ராசி', 'Movable') : r.quality === 'Fixed' ? t('ஸ்திர ராசி', 'Fixed') : t('உபய ராசி', 'Dual')}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Card>
            </Reveal>

            <Reveal delay={120}>
              <Card style={styles.card}>
                <Text style={[styles.cap, { color: theme.textMuted }]}>{t('27 நட்சத்திரங்களும் தசை அதிபதிகளும்', 'THE 27 STARS & THEIR DASHA LORDS')}</Text>
                <View style={styles.chipsWrap}>
                  {NAKSHATRAS.map((n) => {
                    const mine = n.index === chart.nakshatra.index;
                    return (
                      <View key={n.index} style={[styles.starChip, { backgroundColor: mine ? theme.accentBlue : theme.bgSubtle }]}>
                        <Text style={[styles.starTxt, { color: mine ? '#FFF' : theme.textPrimary }]}>
                          {n.index + 1}. {L(n.ta, n.en)}
                        </Text>
                        <Text style={[styles.starLord, { color: mine ? 'rgba(255,255,255,0.8)' : theme.textMuted }]}>{L(GRAHAS[n.lord].ta, GRAHAS[n.lord].en)}</Text>
                      </View>
                    );
                  })}
                </View>
                <Text style={[styles.paraMuted, { color: theme.textMuted }]}>
                  {t('நீல நிறத்தில் இருப்பது உங்கள் ஜென்ம நட்சத்திரம்.', 'Your birth star is highlighted in blue.')}
                </Text>
              </Card>
            </Reveal>
            {TERMS.map((term, i) => {
              const open = openTerm === i;
              return (
                <Reveal key={term.en} delay={Math.min(i, 6) * 30} distance={8}>
                  <Card style={styles.termCard}>
                    <Pressable onPress={() => toggleTerm(i)} style={styles.termHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
                      <View style={[styles.termNum, { backgroundColor: theme.accentBlueSoft }]}>
                        <Text style={[styles.termNumTxt, { color: theme.accentBlue }]}>{i + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.termTitle, { color: theme.textPrimary }]}>{L(term.ta, term.en)}</Text>
                        {tamil ? <Text style={[styles.termSub, { color: theme.textMuted }]}>{term.en}</Text> : null}
                      </View>
                      <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
                        <ChevronDown size={18} color={theme.textMuted} />
                      </View>
                    </Pressable>
                    {open ? <Text style={[styles.termBody, { color: theme.textPrimary }]}>{L(term.bodyTa, term.bodyEn)}</Text> : null}
                  </Card>
                </Reveal>
              );
            })}
          </>
        ) : null}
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
  hero: { borderRadius: 28, padding: 18, gap: 10, overflow: 'hidden' },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroCap: { color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  heroTitle: { color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.3, marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '700' },
  leftPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,233,168,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  leftTxt: { color: '#FFE9A8', fontSize: 11.5, fontWeight: '800' },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden', marginTop: 4 },
  fill: { height: 7, borderRadius: 4, backgroundColor: '#FFE9A8' },
  yearsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  yearTxt: { color: 'rgba(255,255,255,0.65)', fontSize: 11, fontWeight: '700' },
  msgBox: { backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 20, padding: 14, gap: 6, marginTop: 4 },
  msgCap: { color: '#FFE9A8', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  msgTxt: { color: '#FFF', fontSize: 14, fontWeight: '500', lineHeight: 22 },
  card: { padding: 18, gap: 14 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, borderRadius: 16, padding: 12, gap: 3 },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  bhRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bhTitle: { fontSize: 18, fontWeight: '800' },
  bhSub: { fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  para: { fontSize: 14.5, fontWeight: '500', lineHeight: 22 },
  paraMuted: { fontSize: 13, fontWeight: '500', lineHeight: 20 },
  swRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  swTitle: { fontSize: 14, fontWeight: '800', marginBottom: 3 },
  sep: { height: StyleSheet.hairlineWidth },
  disclaimer: { fontSize: 11.5, textAlign: 'center', lineHeight: 17, paddingHorizontal: 8 },
  chips: { paddingHorizontal: 16, gap: 12 },
  chip: { alignItems: 'center', gap: 5, width: 64 },
  chipRing: { padding: 3, borderRadius: 30, borderWidth: 2 },
  chipTxt: { fontSize: 12, maxWidth: 64, textAlign: 'center' },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  planetName: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  mine: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 },
  mineTxt: { fontSize: 12.5, fontWeight: '700', lineHeight: 18 },
  intro: { fontSize: 13, fontWeight: '500', lineHeight: 19, paddingHorizontal: 4 },
  dRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10 },
  dName: { fontSize: 14.5, fontWeight: '800' },
  dYears: { fontSize: 12, fontWeight: '700' },
  dNow: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  dNowTxt: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  orderChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 99, paddingVertical: 6, paddingLeft: 6, paddingRight: 12 },
  orderTxt: { fontSize: 13, fontWeight: '800' },
  rasiRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 10 },
  rasiSym: { fontSize: 24, fontWeight: '700', width: 34, textAlign: 'center' },
  rasiName: { fontSize: 14.5, fontWeight: '800' },
  rasiSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  starChip: { borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 },
  starTxt: { fontSize: 12.5, fontWeight: '800' },
  starLord: { fontSize: 10.5, fontWeight: '700' },
  termCard: { padding: 0, overflow: 'hidden' },
  termHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  termNum: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  termNumTxt: { fontSize: 13, fontWeight: '800' },
  termTitle: { fontSize: 15.5, fontWeight: '800' },
  termSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  termBody: { fontSize: 14, fontWeight: '500', lineHeight: 22, paddingHorizontal: 16, paddingBottom: 18 },
});
