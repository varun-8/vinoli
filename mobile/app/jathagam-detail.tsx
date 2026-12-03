import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Activity, CalendarDays, ChevronLeft, ChevronRight, Clock, Crown, Globe2, Grid, Hourglass, LayoutDashboard, MapPin, Moon, Orbit, Pencil, ScrollText, Sparkles, Star, TrendingUp } from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { AYANAMSA_OPTIONS } from '../src/services/ayanamsa';
import { Card, PressScale, Reveal } from '../src/components/ui';
import { PlanetsTab } from '../src/components/chart/PlanetsTab';
import { DashaTab } from '../src/components/chart/DashaTab';
import { StrengthsTab } from '../src/components/chart/StrengthsTab';
import { MobileVedicChart } from '../src/components/MobileVedicChart';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
type Tab = 'overview' | 'planets' | 'dasha' | 'strengths' | 'charts';

function Badge({ icon: Icon, color }: { icon: IconType; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <Icon size={17} color={color} strokeWidth={2.2} />
    </View>
  );
}

/** Full, elaborated Jathagam: chart, planets, insights and birth details, one tab at a time. */
export default function JathagamDetail() {
  const { theme, t, lang, activeInput, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>((['overview', 'planets', 'dasha', 'strengths', 'charts'] as string[]).includes(params.tab ?? '') ? (params.tab as Tab) : 'overview');
  const [varga, setVarga] = useState('D1');
  const [nowMs] = useState(() => Date.now());

  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const vSel = chart.shodasavarga.find((v) => v.meta.code === varga);

  const yogaCount = chart.yogas.filter((y) => y.present).length;
  const highlights: { icon: IconType; color: string; label: string; value: string; sub: string }[] = [
    {
      icon: Star,
      color: theme.gold,
      label: t('ஜென்ம நட்சத்திரம்', 'Birth star'),
      value: L(chart.nakshatra.ta, chart.nakshatra.en),
      sub: `${t('பாதம்', 'Pada')} ${chart.nakshatra.pada} · ${chart.nakshatra.lord}`,
    },
    { icon: Crown, color: theme.green, label: t('பலமான கிரகம்', 'Strongest planet'), value: L(chart.strongest.ta, chart.strongest.en), sub: t('சாதகமான பலம்', 'Natural support') },
    { icon: Activity, color: theme.rose, label: t('கவனிக்க வேண்டிய கிரகம்', 'Needs attention'), value: L(chart.weakest.ta, chart.weakest.en), sub: t('பலவீனமான நிலை', 'Weakest placement') },
    { icon: ScrollText, color: theme.indigo, label: t('யோகங்கள் / தோஷங்கள்', 'Yogas & doshas'), value: String(yogaCount), sub: t('கண்டறியப்பட்டவை', 'detected') },
  ];

  const presentYogas = chart.yogas.filter((y) => y.present);
  const big3: { icon: IconType; label: string; value: string }[] = [
    { icon: Sparkles, label: t('லக்னம்', 'Lagna'), value: L(chart.ascendant.ta, chart.ascendant.en) },
    { icon: Moon, label: t('ராசி', 'Rasi'), value: L(chart.moonSign.ta, chart.moonSign.en) },
    { icon: Star, label: t('நட்சத்திரம்', 'Star'), value: L(chart.nakshatra.ta, chart.nakshatra.en) },
  ];
  const birthRows: { icon: IconType; color: string; label: string; value: string; sub?: string }[] = [
    { icon: CalendarDays, color: theme.accentBlue, label: t('பிறந்த தேதி', 'Date of birth'), value: activeInput.date },
    { icon: Clock, color: theme.gold, label: t('பிறந்த நேரம்', 'Time of birth'), value: activeInput.time },
    {
      icon: MapPin,
      color: theme.rose,
      label: t('பிறந்த ஊர்', 'Birth place'),
      value: activeInput.place,
      sub: `${activeInput.lat.toFixed(3)}°, ${activeInput.lng.toFixed(3)}° · ${activeInput.timezone}`,
    },
    { icon: Globe2, color: theme.indigo, label: t('அயனாம்சம்', 'Ayanamsa'), value: (AYANAMSA_OPTIONS.find((o) => o.id === chart.input.ayanamsa) ?? AYANAMSA_OPTIONS[0]).en },
  ];

  const dm = chart.dasha.currentMahadasha;
  const dashaProgress = Math.min(1, Math.max(0, (nowMs - Date.parse(dm.startIso)) / (Date.parse(dm.endIso) - Date.parse(dm.startIso))));

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்செல்', 'Back')} style={[styles.barBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <ChevronLeft size={22} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.barTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {activeInput.name}
          </Text>
          <Text style={[styles.barSub, { color: theme.textMuted }]} numberOfLines={1}>
            {L(rel.ta, rel.en)} · {L(chart.moonSign.ta, chart.moonSign.en)} · {L(chart.ascendant.ta, chart.ascendant.en)}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push({ pathname: '/newchart', params: { id: activeInput.id } } as Href)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('திருத்து', 'Edit')}
          style={[styles.barBtn, { backgroundColor: theme.accentBlueSoft, borderColor: 'transparent' }]}
        >
          <Pencil size={18} color={theme.accentBlue} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
        {([
          ['overview', t('கண்ணோட்டம்', 'Overview'), LayoutDashboard],
          ['planets', t('கிரகங்கள்', 'Planets'), Orbit],
          ['dasha', t('தசை', 'Dasha'), Hourglass],
          ['strengths', t('பலங்கள்', 'Strengths'), TrendingUp],
          ['charts', t('கட்டங்கள்', 'Charts'), Grid],
        ] as [Tab, string, IconType][]).map(([id, label, Icon]) => {
          const on = tab === id;
          return (
            <PressScale
              key={id}
              onPress={() => setTab(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.tabBtn, { backgroundColor: on ? theme.accentBlue : theme.bgSurface, borderColor: on ? theme.accentBlue : theme.border }]}
            >
              <Icon size={15} color={on ? '#FFF' : theme.textMuted} strokeWidth={2.4} />
              <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 13.5, fontWeight: '800' }}>{label}</Text>
            </PressScale>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) + 32 }]} showsVerticalScrollIndicator={false}>
        {tab === 'charts' ? (
          <Reveal key="chart" distance={10}>
            <View style={{ gap: 16 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip} style={{ marginHorizontal: -16 }}>
                {chart.shodasavarga.map((v) => {
                  const on = v.meta.code === varga;
                  return (
                    <Pressable
                      key={v.meta.code}
                      onPress={() => setVarga(v.meta.code)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={[styles.chip, { backgroundColor: on ? theme.accentBlue : theme.bgSurface, borderColor: on ? theme.accentBlue : theme.border }]}
                    >
                      <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{v.meta.code}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {vSel ? (
                <Reveal key={varga} distance={8} duration={260} style={{ gap: 12 }}>
                  <MobileVedicChart
                    title={`${vSel.meta.code} · ${L(vSel.meta.ta, vSel.meta.en)}`}
                    subtitle={L(vSel.meta.domainTa, vSel.meta.domainEn)}
                    centerTitle={activeInput.name}
                    centerSub={`${L(chart.moonSign.ta, chart.moonSign.en)} · ${L(chart.nakshatra.ta, chart.nakshatra.en)}`}
                    centerLines={[`${activeInput.date} · ${activeInput.time}`, activeInput.place]}
                    lagnaDeg={varga === 'D1' ? chart.lagna.degFormatted : undefined}
                    lagnaSign={vSel.lagnaSign}
                    positions={vSel.positions}
                    placements={varga === 'D1' ? chart.placements : undefined}
                  />
                </Reveal>
              ) : null}
              <Pressable onPress={() => router.push('/charts' as Href)} accessibilityRole="button" style={[styles.moreBtn, { backgroundColor: theme.accentBlueSoft }]}>
                <Grid size={18} color={theme.accentBlue} />
                <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800', flex: 1 }}>{t('அனைத்து வர்க்க சக்கரங்கள் (D1–D60)', 'All divisional charts (D1–D60)')}</Text>
                <ChevronRight size={18} color={theme.accentBlue} />
              </Pressable>
            </View>
          </Reveal>
        ) : null}

        {tab === 'overview' ? (
          <Reveal key="overview" distance={10} style={{ gap: 16 }}>
            <LinearGradient colors={skyColors('Sa')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
                <SkyCardBackground planet="Sa" />
              <View style={styles.heroTop}>
                <View style={styles.heroAvatar}>
                  <Text style={styles.heroInitial}>{(activeInput.name || '?').trim().charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroName} numberOfLines={1}>
                    {activeInput.name}
                  </Text>
                  <Text style={styles.heroRel} numberOfLines={1}>
                    {L(rel.ta, rel.en)} · {activeInput.date} · {activeInput.time}
                  </Text>
                </View>
              </View>
              <View style={styles.big3}>
                {big3.map((b3) => (
                  <View key={b3.label} style={styles.big3Cell}>
                    <b3.icon size={15} color="rgba(255,255,255,0.85)" />
                    <Text style={styles.big3Label}>{b3.label}</Text>
                    <Text style={styles.big3Value} numberOfLines={1} adjustsFontSizeToFit>
                      {b3.value}
                    </Text>
                  </View>
                ))}
              </View>
            </LinearGradient>

            <View style={styles.hlGrid}>
              {highlights.map((h) => (
                <Card key={h.label} style={styles.hlCard}>
                  <Badge icon={h.icon} color={h.color} />
                  <Text style={[styles.hlLabel, { color: theme.textMuted }]} numberOfLines={1}>
                    {h.label}
                  </Text>
                  <Text style={[styles.hlValue, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                    {h.value}
                  </Text>
                  <Text style={[styles.hlSub, { color: theme.textMuted }]} numberOfLines={1}>
                    {h.sub}
                  </Text>
                </Card>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>{t('நடப்பு தசை', 'CURRENT DASHA')}</Text>
            <Card style={styles.dashaCard}>
              <View style={styles.dashaTop}>
                <Badge icon={Hourglass} color={theme.green} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{t('மகா தசை', 'Mahadasha')}</Text>
                  <Text style={[styles.dashaLord, { color: theme.textPrimary }]}>{L(dm.lordTa, dm.lordEn)}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: theme.accentBlueSoft }]}>
                  <Text style={{ color: theme.accentBlue, fontSize: 12, fontWeight: '800' }}>
                    {t('புக்தி', 'Bhukti')}: {L(chart.dasha.currentBhukti.lordTa, chart.dasha.currentBhukti.lordEn)}
                  </Text>
                </View>
              </View>
              <View style={[styles.track, { backgroundColor: theme.bgSubtle }]}>
                <LinearGradient colors={theme.gradientSuccess} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${Math.round(dashaProgress * 100)}%` }]} />
              </View>
              <View style={styles.dashaDates}>
                <Text style={[styles.coords, { color: theme.textMuted }]}>{dm.startIso.slice(0, 10)}</Text>
                <Text style={[styles.coords, { color: theme.textPrimary, fontWeight: '800' }]}>{Math.round(dashaProgress * 100)}%</Text>
                <Text style={[styles.coords, { color: theme.textMuted }]}>{dm.endIso.slice(0, 10)}</Text>
              </View>
            </Card>

            {presentYogas.length ? (
              <>
                <Text style={[styles.label, { color: theme.textMuted }]}>{t('யோகங்கள் & தோஷங்கள்', 'YOGAS & DOSHAS')}</Text>
                <Card style={{ overflow: 'hidden' }}>
                  {presentYogas.map((y, i) => {
                    const bad = y.category === 'Dosha' || y.category === 'Combustion';
                    const tone = bad ? theme.rose : theme.green;
                    return (
                      <View key={y.id} style={[styles.yogaRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                        <View style={[styles.yogaBar, { backgroundColor: tone }]} />
                        <View style={{ flex: 1, gap: 3 }}>
                          <View style={styles.yogaHead}>
                            <Text style={[styles.yogaName, { color: theme.textPrimary }]} numberOfLines={1}>
                              {L(y.nameTa, y.nameEn)}
                            </Text>
                            <View style={[styles.pill, { backgroundColor: bad ? theme.roseSoft : theme.greenSoft, paddingVertical: 3, paddingHorizontal: 9 }]}>
                              <Text style={{ color: tone, fontSize: 10.5, fontWeight: '800' }}>{bad ? t('கவனம்', 'Watch') : t('நன்மை', 'Boon')}</Text>
                            </View>
                          </View>
                          <Text style={[styles.yogaDesc, { color: theme.textMuted }]}>{L(y.descriptionTa, y.descriptionEn)}</Text>
                        </View>
                      </View>
                    );
                  })}
                </Card>
              </>
            ) : null}

            <Text style={[styles.label, { color: theme.textMuted }]}>{t('பிறப்பு விவரங்கள்', 'BIRTH DETAILS')}</Text>
            <Card style={{ overflow: 'hidden' }}>
              {birthRows.map((r, i) => (
                <View key={r.label} style={[styles.bRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                  <Badge icon={r.icon} color={r.color} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{r.label}</Text>
                    <Text style={[styles.detailValue, { color: theme.textPrimary }]} numberOfLines={2}>
                      {r.value}
                    </Text>
                    {r.sub ? <Text style={[styles.coords, { color: theme.textMuted }]}>{r.sub}</Text> : null}
                  </View>
                </View>
              ))}
            </Card>
          </Reveal>
        ) : null}
        {tab === 'planets' ? <PlanetsTab /> : null}
        {tab === 'dasha' ? <DashaTab /> : null}
        {tab === 'strengths' ? <StrengthsTab /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  barBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  barTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  barSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  tabsScroll: { flexGrow: 0 },
  tabs: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  tabBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 99, paddingHorizontal: 15, paddingVertical: 9 },
  chipStrip: { gap: 8, paddingHorizontal: 16 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 9, minWidth: 52, alignItems: 'center' },
  hero: { borderRadius: 28, padding: 18, gap: 16, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroInitial: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  heroName: { color: '#FFF', fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  heroRel: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  big3: { flexDirection: 'row', gap: 8 },
  big3Cell: { flex: 1, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 11, gap: 3 },
  big3Label: { color: 'rgba(255,255,255,0.72)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  big3Value: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  yogaRow: { flexDirection: 'row', gap: 12, padding: 14 },
  yogaBar: { width: 4, borderRadius: 2 },
  yogaHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  yogaName: { fontSize: 14.5, fontWeight: '800', flex: 1 },
  yogaDesc: { fontSize: 12.5, lineHeight: 19 },
  bRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14, minHeight: 52 },
  container: { padding: 16, gap: 16 },
  label: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8 },
  hlGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  hlCard: { width: '48.4%', padding: 14, gap: 4 },
  hlLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 6 },
  hlValue: { fontSize: 18, fontWeight: '800' },
  hlSub: { fontSize: 11.5, fontWeight: '500' },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontSize: 11.5, fontWeight: '700' },
  detailValue: { fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  coords: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  dashaCard: { padding: 16, gap: 12 },
  dashaTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dashaLord: { fontSize: 20, fontWeight: '800', marginTop: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  dashaDates: { flexDirection: 'row', justifyContent: 'space-between' },
});
