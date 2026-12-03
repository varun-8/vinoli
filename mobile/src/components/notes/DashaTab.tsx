import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, ChevronRight, ListChecks, ShieldCheck, Sparkles, TriangleAlert, X } from 'lucide-react-native';
import { Text } from '../AppText';
import { Reveal } from '../ui';
import { useVinnoli } from '../../context/AppContext';
import { GRAHA_NOTES, HOUSE_AREA, Pair } from './content';
import { Bullets, CardHead, Fact, Glyph } from './parts';
import { PALETTE } from './PlanetBackdrop';
import { spanBetween } from './saturn';
import type { PlanetId } from '../../vedic/constants';

const C = { text: '#F4F1FF', muted: 'rgba(244,241,255,0.62)', sub: 'rgba(255,255,255,0.07)', line: 'rgba(255,255,255,0.12)' };
const MONTHS_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function Glass({ style, children }: { style?: object | object[]; children: React.ReactNode }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

/** "For you": the running dasha, dressed in that planet's own night-sky theme. */
export function DashaTab({ onOpenSaturn }: { onOpenSaturn: () => void }) {
  const { theme, t, lang, chart } = useVinnoli();
  const tamil = lang === 'ta';
  const L = (a: string, b: string) => (tamil ? a : b);
  const P = (p: Pair) => (tamil ? p[0] : p[1]);
  const [now] = useState(() => new Date());
  const dm = chart.dasha.currentMahadasha;
  const bm = chart.dasha.currentBhukti;
  const pal = PALETTE[dm.lord];
  const g = GRAHA_NOTES[dm.lord];
  const bg = GRAHA_NOTES[bm.lord];
  const fmtMY = (iso: string) => {
    const d = new Date(iso);
    return `${tamil ? MONTHS_TA[d.getMonth()] : MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`;
  };

  const d = useMemo(() => {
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
      p,
      tone,
      msg: (tamil ? ta : en).join(' '),
      progress: Math.min(1, Math.max(0, (now.getTime() - start) / (end - start))),
      remain: spanBetween(now, new Date(dm.endIso)),
      bRemain: spanBetween(now, new Date(bm.endIso)),
    };
  }, [chart, dm, bm, tamil, now, g]);

  const tc = d.tone === 'good' ? theme.green : d.tone === 'hard' ? theme.rose : theme.amber;
  const sh = chart.shaniPhase;
  const strong = chart.strongest;
  const weak = chart.weakest;
  const subs = dm.subPeriods ?? [];

  const num = (n: number, ta: string, en: string) => (
    <View style={styles.numBox}>
      <Text style={[styles.numVal, { color: pal.accent }]}>{n}</Text>
      <Text style={styles.numCap}>{t(ta, en)}</Text>
    </View>
  );

  return (
    <>
      {/* hero */}
      <Reveal>
        <LinearGradient colors={[pal.bg[1], pal.bg[0], pal.bg[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { borderColor: pal.glow + '55' }]}>
          <View pointerEvents="none" style={[styles.ring, { borderColor: pal.glow + '30' }]} />
          <View style={styles.heroHead}>
            <Glyph id={dm.lord} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cap}>{t('உங்கள் தற்போதைய தசை', 'YOUR RUNNING DASHA')}</Text>
              <Text style={styles.heroTitle}>
                {L(dm.lordTa, dm.lordEn)} {t('தசை', 'Dasha')}
              </Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillTxt}>{P(g.nick).split(' · ')[0]}</Text>
            </View>
          </View>

          <View style={styles.phaseBox}>
            <Text style={styles.phaseCap}>{t('புக்தி', 'BHUKTI')}</Text>
            <View style={styles.phaseRow}>
              <Glyph id={bm.lord} size={26} />
              <Text style={styles.phaseTitle}>
                {L(bm.lordTa, bm.lordEn)} {t('புக்தி', 'Bhukti')}
              </Text>
              <Text style={styles.phaseSub}>{t(`${d.bRemain.years > 0 ? `${d.bRemain.years} ஆ ` : ''}${d.bRemain.months} மா ${d.bRemain.days} நா`, `${d.bRemain.years > 0 ? `${d.bRemain.years}y ` : ''}${d.bRemain.months}m ${d.bRemain.days}d`)}</Text>
            </View>
          </View>

          <Text style={styles.cap}>{t('இந்த தசை முடிய', 'TIME LEFT IN THIS DASHA')}</Text>
          <View style={styles.numRow}>
            {num(d.remain.years, 'ஆண்டு', 'YEARS')}
            {num(d.remain.months, 'மாதம்', 'MONTHS')}
            {num(d.remain.days, 'நாள்', 'DAYS')}
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(d.progress * 100)}%`, backgroundColor: pal.accent }]} />
          </View>
          <View style={styles.dates}>
            <Text style={styles.dateTxt}>{fmtMY(dm.startIso)}</Text>
            <Text style={styles.dateTxtB}>{Math.round(d.progress * 100)}%</Text>
            <Text style={styles.dateTxt}>{fmtMY(dm.endIso)}</Text>
          </View>
        </LinearGradient>
      </Reveal>

      {/* message */}
      <Reveal delay={50}>
        <Glass style={styles.card}>
          <CardHead dark icon={<Sparkles size={16} color={pal.accent} />} color={pal.accent} title={t('உங்களுக்கான செய்தி', 'A message for you')} />
          <Text style={styles.para}>{d.msg}</Text>
          <View style={[styles.expect, { backgroundColor: tc + '18' }]}>
            <Text style={[styles.expectCap, { color: tc }]}>{t('இந்த கிரகத்தின் இயல்பு', 'ABOUT THIS PLANET')}</Text>
            <Text style={styles.paraSm}>{P(g.who)}</Text>
          </View>
        </Glass>
      </Reveal>

      <Reveal delay={80}>
        <Glass style={styles.card}>
          <CardHead dark icon={<Check size={16} color={theme.green} strokeWidth={3} />} color={theme.green} title={t('இந்தக் காலத்தில் செய்யவும்', 'Do in this period')} />
          <Bullets dark items={g.dos} kind="do" tamil={tamil} color={theme.green} />
          <View style={styles.sep} />
          <CardHead dark icon={<X size={16} color={theme.rose} strokeWidth={3} />} color={theme.rose} title={t('தவிர்க்கவும்', 'Avoid in this period')} />
          <Bullets dark items={g.donts} kind="dont" tamil={tamil} color={theme.rose} />
        </Glass>
      </Reveal>

      <Reveal delay={110}>
        <Glass style={styles.card}>
          <CardHead dark icon={<ShieldCheck size={16} color={pal.accent} />} color={pal.accent} title={t('பாதுகாப்பு வழிபாடு', 'Protection & remedies')} />
          <View style={styles.facts}>
            <Fact dark cap={t('நாள்', 'DAY')} value={P(g.day)} />
            <Fact dark cap={t('தெய்வம்', 'DEITY')} value={P(g.deity)} />
          </View>
          <View style={styles.facts}>
            <Fact dark cap={t('நிறம்', 'COLOUR')} value={P(g.color)} />
            <Fact dark cap={t('தானம்', 'DONATE')} value={P(g.grain)} />
          </View>
          <Bullets dark items={g.remedy} kind="dot" tamil={tamil} color={pal.accent} />
        </Glass>
      </Reveal>

      {/* bhukti timeline inside this dasha */}
      {subs.length ? (
        <Reveal delay={140}>
          <Glass style={styles.card}>
            <CardHead dark icon={<ListChecks size={16} color={pal.accent} />} color={pal.accent} title={t(`${dm.lordTa} தசையின் புக்திகள்`, `Bhuktis inside ${dm.lordEn} dasha`)} />
            <View style={{ gap: 8 }}>
              {subs.map((s) => {
                const cur = s.lord === bm.lord && s.startIso === bm.startIso;
                const past = Date.parse(s.endIso) < now.getTime();
                return (
                  <View key={s.startIso} style={[styles.tl, { backgroundColor: cur ? pal.glow + '26' : C.sub, borderLeftColor: cur ? pal.accent : C.line, opacity: past ? 0.5 : 1 }]}>
                    <Glyph id={s.lord} size={28} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.tlName, cur && { color: pal.accent }]}>
                        {L(s.lordTa, s.lordEn)} {t('புக்தி', 'Bhukti')}
                      </Text>
                      <Text style={styles.tlDate}>
                        {fmtMY(s.startIso)} → {fmtMY(s.endIso)}
                      </Text>
                    </View>
                    {cur ? (
                      <View style={[styles.nowPill, { backgroundColor: pal.accent }]}>
                        <Text style={styles.nowTxt}>{t('இப்போது', 'NOW')}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <Text style={styles.paraSm}>{`${L(bm.lordTa, bm.lordEn)} ${t('புக்தி', 'bhukti')}: ${P(bg.sub)}`}</Text>
          </Glass>
        </Reveal>
      ) : null}

      <Reveal delay={170}>
        <Pressable onPress={onOpenSaturn} accessibilityRole="button">
          <Glass style={[styles.card, sh.active && { borderColor: theme.amber }]}>
            <View style={styles.cardRow}>
              <CardHead dark icon={<TriangleAlert size={16} color={sh.active ? theme.amber : theme.green} />} color={sh.active ? theme.amber : theme.green} title={t('சனிப் பெயர்ச்சி நிலை', 'Saturn transit')} />
              <ChevronRight size={18} color={C.muted} />
            </View>
            <Text style={[styles.para, { fontWeight: '800' }]}>{L(sh.titleTa, sh.titleEn)}</Text>
            <Text style={styles.paraSm}>{t('மீதமுள்ள காலம், செய்ய வேண்டியவை, 12 ராசி பலன் — முழு விவரம் காண தட்டவும்.', 'Time left, what to do and all 12 signs — tap for the full view.')}</Text>
          </Glass>
        </Pressable>
      </Reveal>

      {/* whole dasha order */}
      <Reveal delay={190}>
        <Glass style={styles.card}>
          <Text style={styles.cap}>{t('உங்கள் தசை வரிசை', 'YOUR DASHA TIMELINE')}</Text>
          <View style={{ gap: 8 }}>
            {chart.dasha.mahadashas.map((m) => {
              const cur = m.lord === dm.lord && m.startIso === dm.startIso;
              const past = Date.parse(m.endIso) < now.getTime();
              return (
                <View key={m.startIso} style={[styles.dRow, { backgroundColor: cur ? PALETTE[m.lord].glow + '26' : C.sub, opacity: past ? 0.5 : 1 }]}>
                  <Glyph id={m.lord} size={30} />
                  <Text style={[styles.dName, cur && { color: PALETTE[m.lord].accent }]}>{L(m.lordTa, m.lordEn)}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={styles.dYears}>
                    {new Date(m.startIso).getFullYear()} – {new Date(m.endIso).getFullYear()}
                  </Text>
                  {cur ? (
                    <View style={[styles.nowPill, { backgroundColor: PALETTE[m.lord].accent }]}>
                      <Text style={styles.nowTxt}>{t('இப்போது', 'NOW')}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Glass>
      </Reveal>

      <Reveal delay={210}>
        <Glass style={styles.card}>
          <Text style={styles.cap}>{t('உங்கள் பலமும் கவனமும்', 'YOUR STRENGTH & WATCH-POINT')}</Text>
          <View style={styles.swRow}>
            <Glyph id={strong.id as PlanetId} size={34} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.swTitle, { color: theme.green }]}>
                {t('பலமான கிரகம்', 'Strongest')} · {L(strong.ta, strong.en)}
              </Text>
              <Text style={styles.paraSm}>{strong.id !== 'La' ? P(GRAHA_NOTES[strong.id as PlanetId].strong) : ''}</Text>
            </View>
          </View>
          <View style={styles.sep} />
          <View style={styles.swRow}>
            <Glyph id={weak.id as PlanetId} size={34} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.swTitle, { color: theme.rose }]}>
                {t('கவனிக்க வேண்டிய கிரகம்', 'Needs care')} · {L(weak.ta, weak.en)}
              </Text>
              <Text style={styles.paraSm}>{weak.id !== 'La' ? `${P(GRAHA_NOTES[weak.id as PlanetId].weak)} ${P(GRAHA_NOTES[weak.id as PlanetId].remedy[0])}` : ''}</Text>
            </View>
          </View>
        </Glass>
      </Reveal>

      <Text style={styles.foot}>
        {t('இவை பாரம்பரிய ஜோதிட வழிகாட்டுதல்கள் மட்டுமே. உடல்நலம், சட்டம், பணம் தொடர்பான முடிவுகளுக்கு உரிய நிபுணரை அணுகவும்.', 'These are traditional guidance only. For health, legal or money decisions, consult a qualified professional.')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  glass: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  hero: { borderRadius: 28, padding: 18, gap: 10, overflow: 'hidden', borderWidth: 1 },
  ring: { position: 'absolute', right: -70, top: -70, width: 230, height: 230, borderRadius: 115, borderWidth: 1 },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cap: { color: 'rgba(255,255,255,0.62)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  heroTitle: { color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.4, marginTop: 2 },
  pill: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, maxWidth: 130 },
  pillTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  phaseBox: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 18, padding: 14, gap: 8, marginTop: 4 },
  phaseCap: { color: 'rgba(255,255,255,0.62)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  phaseTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', flex: 1 },
  phaseSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' },
  numRow: { flexDirection: 'row', gap: 10 },
  numBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingVertical: 12, alignItems: 'center', gap: 2 },
  numVal: { fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  numCap: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateTxt: { color: 'rgba(255,255,255,0.62)', fontSize: 11, fontWeight: '700' },
  dateTxtB: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  card: { padding: 18, gap: 14 },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  para: { color: '#F4F1FF', fontSize: 14.5, fontWeight: '500', lineHeight: 22 },
  paraSm: { color: 'rgba(244,241,255,0.62)', fontSize: 12.5, fontWeight: '600', lineHeight: 19 },
  expect: { borderRadius: 18, padding: 14, gap: 6 },
  expectCap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.12)' },
  facts: { flexDirection: 'row', gap: 10 },
  tl: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 10, borderLeftWidth: 4 },
  tlName: { color: '#F4F1FF', fontSize: 14.5, fontWeight: '800' },
  tlDate: { color: 'rgba(244,241,255,0.62)', fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  nowPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  nowTxt: { color: '#0B0822', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  dRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10 },
  dName: { color: '#F4F1FF', fontSize: 14.5, fontWeight: '800' },
  dYears: { color: 'rgba(244,241,255,0.62)', fontSize: 12, fontWeight: '700' },
  swRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  swTitle: { fontSize: 14, fontWeight: '800', marginBottom: 3 },
  foot: { color: 'rgba(244,241,255,0.55)', fontSize: 11.5, lineHeight: 17, textAlign: 'center', paddingHorizontal: 8 },
});
