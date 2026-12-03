import React, { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown } from 'lucide-react-native';
import { useVinnoli } from '../../context/AppContext';
import { GRAHAS } from '../../vedic/constants';
import type { DashaPeriod } from '../../vedic/dasha';
import { Card } from '../ui';
import { fmtDate } from './parts';

/** Current dasha summary plus every Mahadasha, expandable to Bhukti and Antaram. */
export function DashaTab() {
  const { theme, t, lang, chart } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const ta = lang === 'ta';
  const d = chart.dasha;
  const cur = d.currentMahadasha;
  const [nowMs] = useState(() => Date.now());
  const [openM, setOpenM] = useState<string | null>(cur.startIso);
  const [openB, setOpenB] = useState<string | null>(d.currentBhukti.startIso);

  const frac = Math.min(1, Math.max(0, (nowMs - Date.parse(cur.startIso)) / (Date.parse(cur.endIso) - Date.parse(cur.startIso))));
  const isNow = (p: DashaPeriod) => nowMs >= Date.parse(p.startIso) && nowMs <= Date.parse(p.endIso);
  const color = (p: DashaPeriod) => GRAHAS[p.lord].color;
  const range = (p: DashaPeriod) => `${fmtDate(p.startIso, ta)} – ${fmtDate(p.endIso, ta)}`;

  return (
    <View style={{ gap: 14 }}>
      <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.cap}>{t('நடப்புக் காலம்', 'RUNNING NOW')}</Text>
        <View style={styles.heroRow}>
          <Text style={styles.heroLord}>{L(cur.lordTa, cur.lordEn)}</Text>
          <Text style={styles.heroSub}>
            {t('மஹாதசை', 'Mahadasha')} · {Math.round(cur.durationYears)} {t('ஆண்டு', 'yr')}
          </Text>
        </View>
        <View style={styles.heroTrack}>
          <View style={[styles.heroFill, { width: `${Math.round(frac * 100)}%` }]} />
        </View>
        <View style={styles.heroDates}>
          <Text style={styles.heroDate}>{new Date(cur.startIso).getUTCFullYear()}</Text>
          <Text style={styles.heroDate}>
            {Math.round(frac * 100)}% · {L(d.currentBhukti.lordTa, d.currentBhukti.lordEn)} {t('புக்தி', 'bhukti')}
          </Text>
          <Text style={styles.heroDate}>{new Date(cur.endIso).getUTCFullYear()}</Text>
        </View>
        <View style={styles.subRow}>
          <View style={styles.subPill}>
            <Text style={styles.subTxt}>
              {t('புக்தி', 'Bhukti')}: {L(d.currentBhukti.lordTa, d.currentBhukti.lordEn)} · {fmtDate(d.currentBhukti.endIso, ta)}
            </Text>
          </View>
          <View style={styles.subPill}>
            <Text style={styles.subTxt}>
              {t('அந்தரம்', 'Antaram')}: {L(d.currentAntaram.lordTa, d.currentAntaram.lordEn)} · {fmtDate(d.currentAntaram.endIso, ta)}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <Card style={styles.listCard}>
        <View style={styles.listHead}>
          <Text style={[styles.listTitle, { color: theme.textPrimary }]}>{t('அனைத்து மஹாதசை காலங்கள்', 'All Mahadasha periods')}</Text>
          <Text style={{ color: theme.textMuted, fontSize: 11.5 }}>{t('தட்டி விரிவாக்கவும்', 'Tap to expand')}</Text>
        </View>
        {d.mahadashas.map((m, i) => {
          const openedM = openM === m.startIso;
          const now = isNow(m);
          return (
            <View key={m.startIso} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border } : undefined}>
              <Pressable
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setOpenM(openedM ? null : m.startIso);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: openedM }}
                style={[styles.row, now && { backgroundColor: theme.accentBlueSoft }]}
              >
                <View style={[styles.dot, { backgroundColor: color(m) + '26' }]}>
                  <Text style={{ color: color(m), fontSize: 13, fontWeight: '800' }}>{GRAHAS[m.lord].taShort}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lord, { color: now ? theme.accentBlue : theme.textPrimary }]}>{L(m.lordTa, m.lordEn)}</Text>
                  <Text style={[styles.dates, { color: theme.textMuted }]}>{range(m)}</Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '700' }}>
                  {Math.round(m.durationYears)} {t('ஆ', 'y')}
                </Text>
                <ChevronDown size={17} color={theme.textMuted} style={{ transform: [{ rotate: openedM ? '180deg' : '0deg' }] }} />
              </Pressable>

              {openedM && m.subPeriods ? (
                <View style={{ backgroundColor: theme.bgSubtle }}>
                  <Text style={[styles.cap2, { color: theme.textMuted }]}>{t('புக்தி', 'BHUKTI')}</Text>
                  {m.subPeriods.map((b) => {
                    const openedB = openB === b.startIso;
                    const bNow = isNow(b);
                    return (
                      <View key={b.startIso}>
                        <Pressable onPress={() => {
                          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                          setOpenB(openedB ? null : b.startIso);
                        }} accessibilityRole="button" style={[styles.row, styles.rowB, bNow && { backgroundColor: theme.accentBlueSoft }]}>
                          <View style={[styles.dotS, { backgroundColor: color(b) + '26' }]}>
                            <Text style={{ color: color(b), fontSize: 11, fontWeight: '800' }}>{GRAHAS[b.lord].taShort}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.lordS, { color: bNow ? theme.accentBlue : theme.textPrimary }]}>{L(b.lordTa, b.lordEn)}</Text>
                            <Text style={[styles.dates, { color: theme.textMuted }]}>{range(b)}</Text>
                          </View>
                          {b.subPeriods ? <ChevronDown size={15} color={theme.textMuted} style={{ transform: [{ rotate: openedB ? '180deg' : '0deg' }] }} /> : null}
                        </Pressable>
                        {openedB && b.subPeriods ? (
                          <View style={[styles.antaram, { backgroundColor: theme.bgSurface }]}>
                            <Text style={[styles.cap2, { color: theme.textMuted, paddingLeft: 12 }]}>{t('அந்தரம்', 'ANTARAM')}</Text>
                            {b.subPeriods.map((a) => (
                              <View key={a.startIso} style={[styles.aRow, isNow(a) && { backgroundColor: theme.accentBlueSoft }]}>
                                <View style={[styles.dotXs, { backgroundColor: color(a) }]} />
                                <Text style={{ color: isNow(a) ? theme.accentBlue : theme.textPrimary, fontSize: 13, fontWeight: '700', width: 78 }} numberOfLines={1}>
                                  {L(a.lordTa, a.lordEn)}
                                </Text>
                                <Text style={{ color: theme.textMuted, fontSize: 11.5, flex: 1, textAlign: 'right' }} numberOfLines={1}>
                                  {range(a)}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 26, padding: 18, gap: 10, overflow: 'hidden' },
  cap: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
  heroLord: { color: '#FFF', fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '700' },
  heroTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  heroFill: { height: 8, borderRadius: 4, backgroundColor: '#FFF' },
  heroDates: { flexDirection: 'row', justifyContent: 'space-between' },
  heroDate: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' },
  subRow: { gap: 6 },
  subPill: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  subTxt: { color: '#FFF', fontSize: 12.5, fontWeight: '700' },
  listCard: { padding: 0, overflow: 'hidden' },
  listHead: { padding: 16, paddingBottom: 10, gap: 2 },
  listTitle: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  rowB: { paddingLeft: 26, paddingVertical: 10 },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dotS: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dotXs: { width: 8, height: 8, borderRadius: 4 },
  lord: { fontSize: 16, fontWeight: '800' },
  lordS: { fontSize: 14.5, fontWeight: '800' },
  dates: { fontSize: 12, marginTop: 1 },
  cap2: { fontSize: 10, fontWeight: '800', letterSpacing: 1, paddingLeft: 26, paddingTop: 8 },
  antaram: { marginLeft: 26, marginRight: 12, marginBottom: 10, borderRadius: 14, overflow: 'hidden', paddingBottom: 4 },
  aRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 7 },
});
