import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { GRAHAS, RASIS } from '../../vedic/constants';
import { computeBhavaBala, computeShadbala, computeVimshopaka, SEVEN, VimshopakaScheme, VIMSHOPAKA_WEIGHTS } from '../../vedic/strengthMetrics';
import { Card } from '../ui';
import { Bar } from './parts';

type Sub = 'shubatvam' | 'shadbala' | 'bhava' | 'vimshopaka' | 'ashtakavarga';

/** Strengths: Shubatvam, Shadbala, Bhava Bala, Vimshopaka and Ashtakavarga. */
export function StrengthsTab() {
  const { theme, t, lang, chart } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const [sub, setSub] = useState<Sub>('shubatvam');
  const [scheme, setScheme] = useState<VimshopakaScheme>('shad');
  const [bavPlanet, setBavPlanet] = useState<(typeof SEVEN)[number]>('Su');

  const vim = useMemo(() => computeVimshopaka(chart), [chart]);
  const shad = useMemo(() => computeShadbala(chart), [chart]);
  const bhava = useMemo(() => computeBhavaBala(chart, shad), [chart, shad]);

  const subs: { id: Sub; ta: string; en: string }[] = [
    { id: 'shubatvam', ta: 'சுபத்துவம்', en: 'Shubatvam' },
    { id: 'shadbala', ta: 'சட்பலம்', en: 'Shadbala' },
    { id: 'bhava', ta: 'பாவ பலம்', en: 'Bhava Bala' },
    { id: 'vimshopaka', ta: 'விம்சோபகம்', en: 'Vimshopaka' },
    { id: 'ashtakavarga', ta: 'அஷ்டகவர்க்கம்', en: 'Ashtakavarga' },
  ];
  const name = (id: string) => L(GRAHAS[id as 'Su'].ta, GRAHAS[id as 'Su'].en);
  const col = (id: string) => GRAHAS[id as 'Su'].color;
  const planets7 = chart.placements.filter((p) => (SEVEN as string[]).includes(p.id));

  const hint = (text: string) => <Text style={[styles.hint, { color: theme.textMuted }]}>{text}</Text>;

  /* ---------------- Shubatvam ---------------- */
  const shubatvam = (
    <View style={{ gap: 12 }}>
      {hint(t('ஒவ்வொரு கிரகத்தின் மீதும் சுப (நன்மை) மற்றும் பாப (தீமை) தாக்கம். மதிப்பெண் அதிகம் = பலமான கிரகம்.', 'Benefic versus malefic influence on each planet. A higher score means a stronger planet.'))}
      {[...planets7].sort((a, b) => b.score - a.score).map((p) => {
        const tone = p.verdict === 'Strong' ? theme.green : p.verdict === 'Stable' ? theme.accentBlue : p.verdict === 'Mixed' ? theme.amber : theme.rose;
        const max = Math.max(p.subhatvam, p.papatvam, 1);
        return (
          <Card key={p.id} style={styles.card}>
            <View style={styles.rowHead}>
              <Text style={[styles.pName, { color: col(p.id) }]}>{name(p.id)}</Text>
              <View style={{ flex: 1 }} />
              <View style={[styles.pill, { backgroundColor: tone + '22' }]}>
                <Text style={{ color: tone, fontSize: 11.5, fontWeight: '800' }}>{L(p.verdictTa, p.verdict)}</Text>
              </View>
              <Text style={[styles.big, { color: theme.textPrimary }]}>{Math.round(p.score)}</Text>
            </View>
            <View style={styles.pair}>
              <Text style={[styles.pairLbl, { color: theme.green }]}>{t('சுபம்', 'Benefic')}</Text>
              <Bar value={p.subhatvam} max={max} color={theme.green} track={theme.bgSubtle} />
              <Text style={[styles.pairVal, { color: theme.textMuted }]}>{p.subhatvam}</Text>
            </View>
            <View style={styles.pair}>
              <Text style={[styles.pairLbl, { color: theme.rose }]}>{t('பாபம்', 'Malefic')}</Text>
              <Bar value={p.papatvam} max={max} color={theme.rose} track={theme.bgSubtle} />
              <Text style={[styles.pairVal, { color: theme.textMuted }]}>{p.papatvam}</Text>
            </View>
          </Card>
        );
      })}
    </View>
  );

  /* ---------------- Shadbala ---------------- */
  const compLabel: [keyof typeof shad.planets[number], string, string][] = [
    ['sthana', 'ஸ்தான', 'Sthana'],
    ['dig', 'திக்', 'Dig'],
    ['kala', 'கால', 'Kala'],
    ['cheshta', 'சேஷ்டா', 'Cheshta'],
    ['naisargika', 'நைசர்கிக', 'Naisargika'],
    ['drik', 'திருக்', 'Drik'],
  ];
  const shadbala = (
    <View style={{ gap: 12 }}>
      {hint(t('ஆறு வகை பலம் (விருப ஆகக் கணக்கு). மொத்தம் தேவையான குறைந்தபட்சத்தை விட அதிகம் இருந்தால் கிரகம் பலமுடையது.', 'Six-fold strength in virupas. A planet is strong when its total reaches the classical minimum.'))}
      {[...shad.planets].sort((a, b) => b.ratio - a.ratio).map((p) => (
        <Card key={p.id} style={styles.card}>
          <View style={styles.rowHead}>
            <Text style={[styles.pName, { color: col(p.id) }]}>{name(p.id)}</Text>
            <View style={{ flex: 1 }} />
            <View style={[styles.pill, { backgroundColor: (p.strong ? theme.green : theme.rose) + '22' }]}>
              <Text style={{ color: p.strong ? theme.green : theme.rose, fontSize: 11.5, fontWeight: '800' }}>
                {p.strong ? t('போதுமான பலம்', 'Meets minimum') : t('குறைவு', 'Below minimum')}
              </Text>
            </View>
          </View>
          <View style={styles.rowHead}>
            <Text style={[styles.big, { color: theme.textPrimary }]}>{p.rupas.toFixed(2)}</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>
              {t('ரூபம்', 'rupas')} · {Math.round(p.total)} / {p.required} {t('தேவை', 'needed')}
            </Text>
          </View>
          <Bar value={p.total} max={p.required * 1.6} color={p.strong ? theme.green : theme.rose} track={theme.bgSubtle} height={10} />
          <View style={styles.comps}>
            {compLabel.map(([k, ta, en]) => {
              const v = p[k] as number;
              return (
                <View key={k} style={[styles.comp, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: '800' }}>{L(ta, en)}</Text>
                  <Text style={{ color: v < 0 ? theme.rose : theme.textPrimary, fontSize: 13.5, fontWeight: '800' }}>{Math.round(v)}</Text>
                </View>
              );
            })}
          </View>
        </Card>
      ))}
      {hint(t('குறிப்பு: மாச/அப்த பலம், யுத்த பலம் சேர்க்கப்படவில்லை; சேஷ்டா பலம் கிரக வேகத்தின் அடிப்படையில் கணிக்கப்பட்டது.', 'Note: Masa/Abda and Yuddha bala are not included, and Cheshta bala is estimated from planetary speed.'))}
    </View>
  );

  /* ---------------- Bhava Bala ---------------- */
  const maxBhava = Math.max(...bhava.map((h) => h.total), 1);
  const bhavaView = (
    <View style={{ gap: 12 }}>
      {hint(t('ஒவ்வொரு பாவத்தின் பலம் = பாவாதிபதியின் சட்பலம் + பாவத்தின் மீது சுப/பாப பார்வை.', "Each house's strength = its lord's Shadbala plus net benefic/malefic aspects on the house."))}
      <Card style={styles.card}>
        {bhava.map((h, i) => {
          const tone = h.level === 'strong' ? theme.green : h.level === 'weak' ? theme.rose : theme.accentBlue;
          return (
            <View key={h.house} style={[styles.bhRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
              <View style={[styles.bhNum, { backgroundColor: tone + '22' }]}>
                <Text style={{ color: tone, fontSize: 13, fontWeight: '800' }}>{h.house}</Text>
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <View style={styles.rowHead}>
                  <Text style={{ color: theme.textPrimary, fontSize: 13.5, fontWeight: '800' }}>{L(RASIS[h.signIndex].ta, RASIS[h.signIndex].en)}</Text>
                  <Text style={{ color: col(h.lord), fontSize: 11.5, fontWeight: '800' }}>{name(h.lord)}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>{h.rupas.toFixed(1)} {t('ரூ', 'r')}</Text>
                </View>
                <Bar value={h.total} max={maxBhava} color={tone} track={theme.bgSubtle} />
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );

  /* ---------------- Vimshopaka ---------------- */
  const schemeInfo: { id: VimshopakaScheme; ta: string; en: string; n: number }[] = [
    { id: 'shad', ta: 'சட்', en: 'Shad', n: 6 },
    { id: 'sapta', ta: 'சப்த', en: 'Sapta', n: 7 },
    { id: 'dasa', ta: 'தச', en: 'Dasa', n: 10 },
    { id: 'shodasa', ta: 'ஷோடச', en: 'Shodasa', n: 16 },
  ];
  const cur = schemeInfo.find((s) => s.id === scheme)!;
  const tone20 = (v: number) => (v >= 15 ? theme.green : v >= 10 ? theme.accentBlue : v >= 7 ? theme.amber : theme.rose);
  const sorted = [...SEVEN].sort((a, b) => vim.schemes[scheme][b] - vim.schemes[scheme][a]);
  const vimshopaka = (
    <View style={{ gap: 12 }}>
      <View style={[styles.seg, { backgroundColor: theme.bgSubtle }]}>
        {schemeInfo.map((s) => (
          <Pressable key={s.id} onPress={() => setScheme(s.id)} style={[styles.segBtn, scheme === s.id && { backgroundColor: theme.bgSurface }]} accessibilityRole="button">
            <Text style={{ color: scheme === s.id ? theme.accentBlue : theme.textMuted, fontSize: 12.5, fontWeight: '800' }}>{L(s.ta, s.en)}</Text>
          </Pressable>
        ))}
      </View>
      <Card style={styles.card}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{L(`${cur.ta} வர்க்கம்`, `${cur.en} Varga`)}</Text>
        <Text style={{ color: theme.textMuted, fontSize: 12.5 }}>{t(`${cur.n} வர்க்க சக்கரங்கள், 20-க்கு மதிப்பீடு.`, `${cur.n} divisional charts, weighted to 20.`)}</Text>
        {sorted.map((p) => {
          const v = vim.schemes[scheme][p];
          return (
            <View key={p} style={styles.pair}>
              <Text style={[styles.pairLbl2, { color: col(p) }]}>{name(p)}</Text>
              <Bar value={v} max={20} color={tone20(v)} track={theme.bgSubtle} height={10} />
              <Text style={[styles.pairVal2, { color: theme.textPrimary }]}>{v.toFixed(2)}</Text>
            </View>
          );
        })}
      </Card>
      <View style={[styles.weights, { backgroundColor: theme.bgSubtle }]}>
        <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 }}>{t('பயன்படுத்திய எடை · மொத்தம் 20', 'ACTIVE WEIGHTS · SUM 20')}</Text>
        <Text style={{ color: theme.textMuted, fontSize: 12.5, lineHeight: 19 }}>
          {Object.entries(VIMSHOPAKA_WEIGHTS[scheme]).map(([k, w]) => `${k} ${w}`).join(' · ')}
        </Text>
      </View>
      <Card style={styles.card}>
        <Text style={[styles.cap, { color: theme.textMuted }]}>{t('நான்கு முறைகளும்', 'ALL FOUR SCHEMES')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.tRow}>
              <Text style={[styles.tCell0, { color: theme.textMuted }]} />
              {schemeInfo.map((s) => (
                <Text key={s.id} style={[styles.tCell, { color: theme.textMuted, fontWeight: '800' }]}>
                  {L(s.ta, s.en)}
                </Text>
              ))}
            </View>
            {SEVEN.map((p) => (
              <View key={p} style={styles.tRow}>
                <Text style={[styles.tCell0, { color: col(p), fontWeight: '800' }]}>{name(p)}</Text>
                {schemeInfo.map((s) => (
                  <Text key={s.id} style={[styles.tCell, { color: s.id === scheme ? theme.textPrimary : theme.textMuted, fontWeight: s.id === scheme ? '800' : '600' }]}>
                    {vim.schemes[s.id][p].toFixed(1)}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </Card>
    </View>
  );

  /* ---------------- Ashtakavarga ---------------- */
  const av = chart.ashtakavarga;
  const bav = av.bav[bavPlanet];
  const avView = (
    <View style={{ gap: 12 }}>
      {hint(t('சர்வாஷ்டகவர்க்கம்: ஒவ்வொரு ராசியின் மொத்த பிந்துக்கள் (மொத்தம் 337). 28-க்கு மேல் பலம்.', 'Sarvashtakavarga: total bindus per sign (337 overall). Above 28 is strong.'))}
      <Card style={styles.card}>
        <View style={styles.rowHead}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('சர்வாஷ்டகவர்க்கம்', 'Sarvashtakavarga')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>{av.sav.reduce((a, b) => a + b, 0)}</Text>
        </View>
        {av.sav.map((b, i) => {
          const lagnaRel = ((i - chart.ascendant.index + 12) % 12) + 1;
          const tone = b >= 30 ? theme.green : b >= 25 ? theme.accentBlue : theme.rose;
          return (
            <View key={i} style={styles.pair}>
              <Text style={[styles.pairLbl3, { color: theme.textPrimary }]} numberOfLines={1}>
                {lagnaRel}. {L(RASIS[i].ta, RASIS[i].en)}
              </Text>
              <Bar value={b} max={45} color={tone} track={theme.bgSubtle} height={9} />
              <Text style={[styles.pairVal, { color: theme.textPrimary, fontWeight: '800' }]}>{b}</Text>
            </View>
          );
        })}
        <View style={styles.rowHead}>
          <View style={[styles.pill, { backgroundColor: theme.greenSoft }]}>
            <Text style={{ color: theme.green, fontSize: 11.5, fontWeight: '800' }}>
              {t('பலமான', 'Strongest')}: {L(av.strongestSign.ta, av.strongestSign.en)} {av.strongestSign.bindus}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: theme.roseSoft }]}>
            <Text style={{ color: theme.rose, fontSize: 11.5, fontWeight: '800' }}>
              {t('பலவீனம்', 'Weakest')}: {L(av.weakestSign.ta, av.weakestSign.en)} {av.weakestSign.bindus}
            </Text>
          </View>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{t('பிரஸ்தாராஷ்டகவர்க்கம்', 'Bhinnashtakavarga')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {SEVEN.map((p) => (
            <Pressable key={p} onPress={() => setBavPlanet(p)} style={[styles.chip, { backgroundColor: bavPlanet === p ? col(p) + '26' : theme.bgSubtle, borderColor: bavPlanet === p ? col(p) : 'transparent' }]}>
              <Text style={{ color: col(p), fontSize: 12.5, fontWeight: '800' }}>{name(p)}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.bavGrid}>
          {bav.map((b, i) => (
            <View key={i} style={[styles.bavCell, { backgroundColor: theme.bgSubtle }]}>
              <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '700' }} numberOfLines={1}>
                {L(RASIS[i].ta, RASIS[i].en)}
              </Text>
              <Text style={{ color: b >= 5 ? theme.green : b <= 2 ? theme.rose : theme.textPrimary, fontSize: 17, fontWeight: '800' }}>{b}</Text>
            </View>
          ))}
        </View>
        <Text style={{ color: theme.textMuted, fontSize: 12 }}>
          {t('மொத்தம்', 'Total')}: {bav.reduce((a, b) => a + b, 0)}
        </Text>
      </Card>
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subRow}>
        {subs.map((s) => {
          const on = sub === s.id;
          return (
            <Pressable key={s.id} onPress={() => setSub(s.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.subChip, { backgroundColor: on ? theme.accentBlue : theme.bgSurface, borderColor: on ? theme.accentBlue : theme.border }]}>
              <Text style={{ color: on ? '#FFF' : theme.textMuted, fontSize: 13, fontWeight: '800' }}>{L(s.ta, s.en)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {sub === 'shubatvam' ? shubatvam : null}
      {sub === 'shadbala' ? shadbala : null}
      {sub === 'bhava' ? bhavaView : null}
      {sub === 'vimshopaka' ? vimshopaka : null}
      {sub === 'ashtakavarga' ? avView : null}
    </View>
  );
}

const styles = StyleSheet.create({
  subRow: { gap: 8, paddingRight: 8 },
  subChip: { borderRadius: 99, borderWidth: 1, paddingHorizontal: 15, paddingVertical: 9 },
  hint: { fontSize: 12.5, lineHeight: 18 },
  card: { padding: 16, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pName: { fontSize: 16, fontWeight: '800' },
  big: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  pill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pairLbl: { width: 52, fontSize: 12, fontWeight: '800' },
  pairLbl2: { width: 62, fontSize: 13, fontWeight: '800' },
  pairLbl3: { width: 92, fontSize: 12.5, fontWeight: '700' },
  pairVal: { width: 30, fontSize: 12.5, textAlign: 'right' },
  pairVal2: { width: 50, fontSize: 14, fontWeight: '800', textAlign: 'right' },
  comps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  comp: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, minWidth: 74 },
  bhRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  bhNum: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', borderRadius: 16, padding: 4 },
  segBtn: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  weights: { borderRadius: 18, padding: 14, gap: 6 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  tCell0: { width: 86, fontSize: 13.5 },
  tCell: { width: 80, fontSize: 14, textAlign: 'center' },
  chip: { borderRadius: 99, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 7 },
  bavGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bavCell: { width: '23.6%', borderRadius: 12, paddingVertical: 8, alignItems: 'center', gap: 2 },
});
