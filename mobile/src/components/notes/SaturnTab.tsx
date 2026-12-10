import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, CalendarClock, ListChecks, Orbit, TriangleAlert } from 'lucide-react-native';
import { Text } from '../AppText';
import { Reveal } from '../ui';
import { useVinnoli } from '../../context/AppContext';
import { RASIS } from '../../vedic/constants';
import type { Pair } from './content';
import { Bullets, CardHead, Glyph } from './parts';
import { HOUSE_MEAN, KIND, PHASE_NAME } from './satContent';
import { houseFromMoon, kindOf, SatKind, saturnPath, sadeSatiSpan, spanBetween } from './saturn';

const C = { text: '#F4F1FF', muted: 'rgba(244,241,255,0.62)', sub: 'rgba(255,255,255,0.07)', line: 'rgba(255,255,255,0.12)', card: 'rgba(255,255,255,0.06)' };

function Card({ style, children }: { style?: object | object[]; children: React.ReactNode }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

const MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function SaturnTab() {
  const { theme, t, lang, chart, ayanamsa } = useVinnoli();
  const tamil = lang === 'ta';
  const L = (a: string, b: string) => (tamil ? a : b);
  const P = (p: Pair) => (tamil ? p[0] : p[1]);
  const [now] = useState(() => new Date());

  const fmt = (d: Date) => `${d.getDate()} ${tamil ? MONTHS_TA[d.getMonth()] : MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`;
  const toneColor = (tone: 'good' | 'mixed' | 'hard') => (tone === 'good' ? theme.green : tone === 'hard' ? theme.rose : theme.amber);

  const path = useMemo(() => saturnPath(now, ayanamsa), [now, ayanamsa]);
  const moon = chart.moonSign.index;
  const dm = chart.dasha.currentMahadasha;

  const d = useMemo(() => {
    const { segments, seg } = path;
    const curIdx = Math.max(0, segments.indexOf(seg));
    const house = houseFromMoon(seg.sign, moon);
    const kind = kindOf(house);
    const info = KIND[kind];
    const remain = spanBetween(now, seg.end);
    const total = seg.end.getTime() - seg.start.getTime();
    const progress = Math.min(1, Math.max(0, (now.getTime() - seg.start.getTime()) / total));
    const sade = sadeSatiSpan(segments, moon, curIdx);
    const next = segments[curIdx + 1];
    const nextHouse = next ? houseFromMoon(next.sign, moon) : null;
    const nextKind = nextHouse ? kindOf(nextHouse) : null;
    const natal = chart.placements.find((x) => x.id === 'Sa');
    return { curIdx, house, kind, info, remain, progress, sade, next, nextHouse, nextKind, natal, upcoming: segments.slice(curIdx, curIdx + 8) };
  }, [path, moon, now, chart.placements]);

  const curSign = path.seg.sign;
  const satTa = RASIS[curSign].ta;
  const satEn = RASIS[curSign].en;
  const moonTa = RASIS[moon].ta;
  const moonEn = RASIS[moon].en;
  const phaseTitle = d.kind === 'sade' ? PHASE_NAME[d.house - 1] : d.info.title;
  const tc = toneColor(d.info.tone);
  const sadeLeft = d.sade?.end ? spanBetween(now, d.sade.end) : null;

  const message = useMemo(() => {
    const ta: string[] = [];
    const en: string[] = [];
    ta.push(`உங்கள் ராசி ${moonTa}. சனி இப்போது ${satTa} ராசியில் சஞ்சரிக்கிறார்; இது உங்கள் ராசிக்கு ${d.house}-ம் இடம் — ${d.info.title[0]}.`);
    en.push(`Your Moon sign is ${moonEn}. Saturn is now in ${satEn}, the ${d.house}th house from your Moon — ${d.info.title[1]}.`);
    if (d.info.tone === 'hard') {
      if (d.natal && (d.natal.verdict === 'Strong' || d.natal.verdict === 'Stable')) {
        ta.push('உங்கள் ஜாதகத்தில் சனி பலமான நிலையில் இருப்பதால் இதன் கடுமை குறைவாகவே இருக்கும்.');
        en.push('Saturn is well placed in your own chart, so the pressure should be milder.');
      } else if (d.natal && d.natal.verdict === 'Burdened') {
        ta.push('உங்கள் ஜாதகத்தில் சனி சற்று பலவீனமாக இருப்பதால் கூடுதல் கவனமும் பொறுமையும் தேவை.');
        en.push('Saturn is somewhat weak in your chart, so extra care and patience help.');
      }
    }
    if (dm.lord === 'Sa') {
      ta.push('தற்போது சனி தசையும் நடப்பதால் சனி தொடர்பான பாடங்கள் இரட்டிப்பாக உணரப்படும்; ஒழுக்கமும் நேர்மையும் பெரிய பாதுகாப்பு.');
      en.push('Your Saturn dasha is also running, so Saturn’s lessons feel doubled; discipline and honesty protect you most.');
    }
    if (d.next && d.nextHouse && d.nextKind) {
      ta.push(`அடுத்த பெயர்ச்சி ${fmt(d.next.start)} அன்று; அப்போது சனி ${RASIS[d.next.sign].ta}க்கு மாறுவார் — உங்களுக்கு ${d.nextHouse}-ம் இடம் (${KIND[d.nextKind].short[0]}).`);
      en.push(`The next transit is on ${fmt(d.next.start)}, when Saturn moves to ${RASIS[d.next.sign].en} — the ${d.nextHouse}th house for you (${KIND[d.nextKind].short[1]}).`);
    }
    return (tamil ? ta : en).join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, tamil, dm.lord]);

  // all twelve Moon signs against Saturn right now
  const table = useMemo(
    () =>
      RASIS.map((r) => {
        const h = houseFromMoon(curSign, r.index);
        return { r, h, kind: kindOf(h) as SatKind };
      }),
    [curSign]
  );
  const groups: { kind: SatKind; names: string[] }[] = (['sade', 'ashtama', 'ardha', 'kandaka'] as SatKind[]).map((k) => ({
    kind: k,
    names: table.filter((x) => x.kind === k).map((x) => L(x.r.ta, x.r.en)),
  }));

  const num = (n: number, ta: string, en: string) => (
    <View style={styles.numBox}>
      <Text style={styles.numVal}>{n}</Text>
      <Text style={styles.numCap}>{t(ta, en)}</Text>
    </View>
  );

  return (
    <>
      {/* hero: countdown */}
      <Reveal>
        <LinearGradient colors={['#17122E', '#2C2460', '#17122E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View pointerEvents="none" style={styles.ring} />
          <View style={styles.heroHead}>
            <Glyph id="Sa" size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cap}>{t('சனிப் பெயர்ச்சி', 'SATURN TRANSIT')}</Text>
              <Text style={styles.heroTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {t('சனி இப்போது', 'Saturn now in')} · {L(satTa, satEn)} {RASIS[curSign].symbol}
              </Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillTxt}>{path.retrograde ? t('வக்ரம்', 'Retrograde') : t('நேர்கதி', 'Direct')}</Text>
            </View>
          </View>
          <Text style={styles.degLine}>
            {path.inDip ? `${L(RASIS[path.sign].ta, RASIS[path.sign].en)} · ` : ''}
            {Math.floor(path.degInSign)}° {String(Math.floor((path.degInSign % 1) * 60)).padStart(2, '0')}′
          </Text>
          {path.inDip ? (
            <View style={styles.dipBox}>
              <Text style={styles.dipTxt}>
                {t(`வக்ரத்தால் சனி தற்காலிகமாக ${RASIS[path.sign].ta} ராசிக்குத் திரும்பியுள்ளார்; ${fmt(path.inDip.to)} அன்று மீண்டும் ${satTa}க்குச் செல்வார்.`, `Being retrograde, Saturn has stepped back into ${RASIS[path.sign].en} and re-enters ${satEn} on ${fmt(path.inDip.to)}.`)}
              </Text>
            </View>
          ) : null}

          <View style={styles.phaseBox}>
            <Text style={styles.phaseCap}>{t(`உங்கள் ராசி ${moonTa} — சனி ${d.house}-ம் இடம்`, `YOUR MOON SIGN ${moonEn.toUpperCase()} — SATURN IN HOUSE ${d.house}`)}</Text>
            <View style={styles.phaseRow}>
              <View style={[styles.dot, { backgroundColor: tc }]} />
              <Text style={styles.phaseTitle}>{P(phaseTitle)}</Text>
            </View>
          </View>

          <Text style={styles.cap}>{t('இந்த இடப்பெயர்ச்சி முடிய (அடுத்த பெயர்ச்சி வரை)', 'TIME LEFT IN THIS SIGN (UNTIL NEXT TRANSIT)')}</Text>
          <View style={styles.numRow}>
            {num(d.remain.years, 'ஆண்டு', 'YEARS')}
            {num(d.remain.months, 'மாதம்', 'MONTHS')}
            {num(d.remain.days, 'நாள்', 'DAYS')}
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(d.progress * 100)}%` }]} />
          </View>
          <View style={styles.dates}>
            <Text style={styles.dateTxt}>{fmt(path.seg.start)}</Text>
            <Text style={styles.dateTxtB}>{Math.round(d.progress * 100)}%</Text>
            <Text style={styles.dateTxt}>{fmt(path.seg.end)}</Text>
          </View>
        </LinearGradient>
      </Reveal>

      {/* whole Sade Sati span */}
      {d.sade ? (
        <Reveal delay={40}>
          <Card style={[styles.card, { borderColor: theme.rose, borderWidth: 1.2 }]}>
            <CardHead dark icon={<CalendarClock size={16} color={theme.rose} />} color={theme.rose} title={t('உங்கள் ஏழரைச் சனி முழுக் காலம்', 'Your whole Sade Sati')} />
            <View style={styles.spanRow}>
              <View style={[styles.spanBox, { backgroundColor: C.sub }]}>
                <Text style={[styles.spanCap, { color: C.muted }]}>{t('தொடக்கம்', 'STARTED')}</Text>
                <Text style={[styles.spanVal, { color: C.text }]}>{d.sade.start ? fmt(d.sade.start) : t('சில ஆண்டுகளுக்கு முன்', 'Some years ago')}</Text>
              </View>
              <View style={[styles.spanBox, { backgroundColor: C.sub }]}>
                <Text style={[styles.spanCap, { color: C.muted }]}>{t('முடிவு', 'ENDS')}</Text>
                <Text style={[styles.spanVal, { color: C.text }]}>{d.sade.end ? fmt(d.sade.end) : '—'}</Text>
              </View>
            </View>
            {sadeLeft ? (
              <Text style={[styles.para, { color: C.muted }]}>
                {t(`ஏழரைச் சனி முழுவதும் முடிய இன்னும் ${sadeLeft.years} ஆண்டு ${sadeLeft.months} மாதம் ${sadeLeft.days} நாள் உள்ளது.`, `Time left until the whole Sade Sati is over: ${sadeLeft.years} years ${sadeLeft.months} months ${sadeLeft.days} days.`)}
              </Text>
            ) : null}
          </Card>
        </Reveal>
      ) : null}

      {/* personal message */}
      <Reveal delay={70}>
        <Card style={styles.card}>
          <CardHead dark icon={<Orbit size={16} color={theme.accentBlue} />} color={theme.accentBlue} title={t('உங்களுக்கான செய்தி', 'A message for you')} />
          <Text style={[styles.para, { color: C.text }]}>{message}</Text>
          <View style={[styles.expect, { backgroundColor: tc + '18' }]}>
            <Text style={[styles.expectCap, { color: tc }]}>{t('இந்த நிலையில் என்ன நடக்கும்', 'WHAT THIS MEANS')}</Text>
            <Text style={[styles.para, { color: C.text }]}>{P(d.info.expect)}</Text>
            <Text style={[styles.paraSm, { color: C.muted }]}>{P(HOUSE_MEAN[d.house - 1])}</Text>
          </View>
        </Card>
      </Reveal>

      <Reveal delay={100}>
        <Card style={styles.card}>
          <CardHead dark icon={<Check size={16} color={theme.green} strokeWidth={3} />} color={theme.green} title={t('பின்பற்ற வேண்டியவை', 'Things to follow')} />
          <Bullets dark items={d.info.dos} kind="do" tamil={tamil} color={theme.green} />
          <View style={[styles.sep, { backgroundColor: C.line }]} />
          <CardHead dark icon={<TriangleAlert size={16} color={theme.amber} />} color={theme.amber} title={t('கவனிக்க வேண்டியவை', 'Things to note')} />
          <Bullets dark items={d.info.notes} kind="dot" tamil={tamil} color={theme.amber} />
        </Card>
      </Reveal>

      {/* timeline */}
      <Reveal delay={130}>
        <Card style={styles.card}>
          <CardHead dark icon={<ListChecks size={16} color={theme.accentBlue} />} color={theme.accentBlue} title={t('உங்கள் சனிப் பெயர்ச்சி வரிசை', 'Your Saturn timeline')} />
          <View style={{ gap: 10 }}>
            {d.upcoming.map((s, i) => {
              const h = houseFromMoon(s.sign, moon);
              const k = KIND[kindOf(h)];
              const c = toneColor(k.tone);
              return (
                <View key={i} style={[styles.tl, { backgroundColor: C.sub, borderLeftColor: c }]}>
                  <View style={styles.tlTop}>
                    <Text style={[styles.tlSign, { color: C.text }]}>
                      {L(RASIS[s.sign].ta, RASIS[s.sign].en)} · {h}{t('-ம் இடம்', 'th')}
                    </Text>
                    {i === 0 ? (
                      <View style={[styles.nowPill, { backgroundColor: theme.accentBlue }]}>
                        <Text style={styles.nowTxt}>{t('இப்போது', 'NOW')}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.tlKind, { color: c }]}>{P(k.title)}</Text>
                  <Text style={[styles.tlDate, { color: C.muted }]}>
                    {i === 0 ? t('தொடக்கம்', 'Since') + ` ${fmt(s.start)} → ` : `${fmt(s.start)} → `}
                    {fmt(s.end)}
                  </Text>
                  {s.dips.map((dp, j) => (
                    <Text key={j} style={[styles.tlDip, { color: theme.amber }]}>
                      {t(`↺ வக்ரம்: ${fmt(dp.from)} – ${fmt(dp.to)} சனி மீண்டும் ${RASIS[(s.sign + 11) % 12].ta}ல்`, `↺ Retrograde: ${fmt(dp.from)} – ${fmt(dp.to)} Saturn is back in ${RASIS[(s.sign + 11) % 12].en}`)}
                    </Text>
                  ))}
                </View>
              );
            })}
          </View>
        </Card>
      </Reveal>

      {/* all twelve rasis */}
      <Reveal delay={160}>
        <Card style={styles.card}>
          <CardHead dark icon={<Orbit size={16} color={theme.gold} />} color={theme.gold} title={t('12 ராசிகளுக்கும் இப்போதைய சனி', 'Saturn now, for all 12 Moon signs')} />
          <View style={{ gap: 8 }}>
            {groups.map((g) => (
              <View key={g.kind} style={styles.group}>
                <View style={[styles.dot, { backgroundColor: toneColor(KIND[g.kind].tone) }]} />
                <Text style={[styles.groupTxt, { color: C.text }]}>
                  <Text style={{ fontWeight: '800' }}>{P(KIND[g.kind].short)}: </Text>
                  {g.names.length ? g.names.join(', ') : t('எந்த ராசிக்கும் இல்லை', 'none')}
                </Text>
              </View>
            ))}
          </View>
          <View style={[styles.sep, { backgroundColor: C.line }]} />
          <View style={{ gap: 8 }}>
            {table.map(({ r, h, kind }) => {
              const k = KIND[kind];
              const c = toneColor(k.tone);
              const mine = r.index === moon;
              return (
                <View key={r.index} style={[styles.rRow, { backgroundColor: C.sub }, mine && { borderColor: theme.accentBlue, borderWidth: 1.5 }]}>
                  <View style={[styles.rSym, { backgroundColor: c + '22' }]}>
                    <Text style={[styles.rSymTxt, { color: c }]}>{r.symbol}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.rTop}>
                      <Text style={[styles.rName, { color: C.text }]}>
                        {L(r.ta, r.en)}
                        {mine ? <Text style={{ color: theme.accentBlue }}> · {t('உங்கள் ராசி', 'You')}</Text> : null}
                      </Text>
                      <Text style={[styles.rHouse, { color: c }]}>
                        {h}{t('-ம் இடம்', 'th')}
                      </Text>
                    </View>
                    <Text style={[styles.rKind, { color: c }]}>{P(k.short)}</Text>
                    <Text style={[styles.rMean, { color: C.muted }]}>{P(HOUSE_MEAN[h - 1])}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      </Reveal>

      <Text style={[styles.foot, { color: C.muted }]}>
        {t(
          'பெயர்ச்சி தேதி என்பது சனி அந்த ராசிக்குள் முதலில் நுழையும் நாள் (பஞ்சாங்க முறை). சனி வக்ரமாகும் போது சில மாதங்கள் முந்தைய ராசிக்குத் திரும்பி மீண்டும் வரலாம்; அதை "வக்ரம்" குறிப்பாகக் காட்டியுள்ளோம். கணிப்பு திருக்கணித முறை; வாக்கிய பஞ்சாங்கத்தில் தேதி சில வாரங்கள்–மாதங்கள் வேறுபடலாம்.',
          'A transit date is the day Saturn first enters the sign (panchangam convention). While retrograde he can step back into the previous sign for some months — shown as a “Retrograde” note. Calculated by Thirukanitha; Vakya panchangam dates can differ by weeks to months.'
        )}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 18, gap: 10, overflow: 'hidden' },
  ring: { position: 'absolute', right: -70, top: -70, width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cap: { color: 'rgba(255,255,255,0.62)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  heroTitle: { color: '#FFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.3, marginTop: 2 },
  pill: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  pillTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  degLine: { color: 'rgba(255,255,255,0.65)', fontSize: 12.5, fontWeight: '700', marginTop: -4, marginLeft: 58 },
  phaseBox: { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 18, padding: 14, gap: 6, marginTop: 4 },
  phaseCap: { color: 'rgba(255,255,255,0.62)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  phaseTitle: { color: '#FFF', fontSize: 19, fontWeight: '800', flex: 1, letterSpacing: -0.2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  numRow: { flexDirection: 'row', gap: 10 },
  numBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingVertical: 12, alignItems: 'center', gap: 2 },
  numVal: { color: '#FFE9A8', fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  numCap: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4, backgroundColor: '#FFE9A8' },
  dates: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateTxt: { color: 'rgba(255,255,255,0.62)', fontSize: 11, fontWeight: '700' },
  dateTxtB: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  card: { padding: 18, gap: 14 },
  glass: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  dipBox: { backgroundColor: 'rgba(251,191,36,0.14)', borderRadius: 14, padding: 10 },
  dipTxt: { color: '#FDE68A', fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  spanRow: { flexDirection: 'row', gap: 10 },
  spanBox: { flex: 1, borderRadius: 16, padding: 12, gap: 3 },
  spanCap: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  spanVal: { fontSize: 14.5, fontWeight: '800' },
  para: { fontSize: 14.5, fontWeight: '500', lineHeight: 22 },
  paraSm: { fontSize: 12.5, fontWeight: '600', lineHeight: 19 },
  expect: { borderRadius: 18, padding: 14, gap: 6 },
  expectCap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  sep: { height: StyleSheet.hairlineWidth },
  tl: { borderRadius: 16, padding: 12, borderLeftWidth: 4, gap: 2 },
  tlTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tlSign: { fontSize: 15, fontWeight: '800' },
  tlKind: { fontSize: 12.5, fontWeight: '800' },
  tlDip: { fontSize: 11.5, fontWeight: '700', marginTop: 2 },
  tlDate: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  nowPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  nowTxt: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  group: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  groupTxt: { flex: 1, fontSize: 13.5, fontWeight: '500', lineHeight: 20 },
  rRow: { flexDirection: 'row', gap: 12, borderRadius: 16, padding: 12, alignItems: 'flex-start' },
  rSym: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rSymTxt: { fontSize: 20, fontWeight: '700' },
  rTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rName: { fontSize: 15, fontWeight: '800' },
  rHouse: { fontSize: 12, fontWeight: '800' },
  rKind: { fontSize: 12, fontWeight: '800' },
  rMean: { fontSize: 12, fontWeight: '500', lineHeight: 17 },
  foot: { fontSize: 11.5, lineHeight: 17, textAlign: 'center', paddingHorizontal: 8 },
});
