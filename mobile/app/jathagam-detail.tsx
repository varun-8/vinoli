import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Activity, CalendarDays, ChevronLeft, ChevronRight, Clock, Crown, Globe2, Grid, Hourglass, LayoutDashboard, MapPin, Moon, Orbit, Pencil, ScrollText, Sparkles, Star, TrendingUp } from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli, useVinnoliAppearance } from '../src/context/AppContext';
import { AYANAMSA_OPTIONS } from '../src/services/ayanamsa';
import { Card, Reveal, TabStrip } from '../src/components/ui';
import { PlanetsTab } from '../src/components/chart/PlanetsTab';
import { DashaTab } from '../src/components/chart/DashaTab';
import { StrengthsTab } from '../src/components/chart/StrengthsTab';
import { BirthReadingSummary } from '../src/components/jathagam/BirthReadingSummary';
import { ReminderButton } from '../src/components/ReminderButton';
import { MobileVedicChart } from '../src/components/MobileVedicChart';
import { GlowPulse } from '../src/components/chart/GlowPulse';
import { SwipeDeck, SwipeDeckHandle } from '../src/components/SwipeDeck';
import { fmtDate } from '../src/components/chart/parts';
import { GRAHAS } from '../src/vedic/constants';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
type Tab = 'overview' | 'planets' | 'dasha' | 'strengths' | 'charts';

/** Full, elaborated Jathagam: chart, planets, insights and birth details, one tab at a time. */
export default function JathagamDetail() {
  const { theme, t, lang, activeInput, chart } = useVinnoli();
  const { reduceMotion } = useVinnoliAppearance();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>((['overview', 'planets', 'dasha', 'strengths', 'charts'] as string[]).includes(params.tab ?? '') ? (params.tab as Tab) : 'overview');
  const [printing, setPrinting] = useState(false);
  const [varga, setVarga] = useState('D1');
  const [readingDetailsFor, setReadingDetailsFor] = useState<string | null>(null);
  const readingKey = `${activeInput.id}:${chart.utcIso}:${chart.input.ayanamsa}`;
  const showReadingDetails = readingDetailsFor === readingKey;
  const [nowMs] = useState(() => Date.now());

  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const vSel = chart.shodasavarga.find((v) => v.meta.code === varga);
  const vIndex = Math.max(0, chart.shodasavarga.findIndex((v) => v.meta.code === varga));
  const deck = useRef<SwipeDeckHandle>(null);
  const [glowOn, setGlowOn] = useState(true);
  const endGlow = React.useCallback(() => setGlowOn(false), []);
  const contentRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const stripRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chipX = useRef<Record<string, { x: number; w: number }>>({});
  const stripW = useRef(0);
  // Keep the selected kattam's chip centred in the strip, also when it changes by swiping.
  useEffect(() => {
    const c = chipX.current[varga];
    if (c) stripRef.current?.scrollTo({ x: Math.max(0, c.x + c.w / 2 - stripW.current / 2), animated: !reduceMotion });
  }, [reduceMotion, varga]);

  const yogaCount = chart.yogas.filter((y) => y.present).length;
  const birthDate = fmtDate(activeInput.date, lang === 'ta');
  const birthTime = activeInput.unknownTime ? t('நேரம் தெரியவில்லை', 'Time unknown') : activeInput.time;
  const starLord = GRAHAS[chart.nakshatra.lord];
  const method = AYANAMSA_OPTIONS.find((o) => o.id === chart.input.ayanamsa) ?? AYANAMSA_OPTIONS[0];
  const highlights: { icon: IconType; color: string; label: string; value: string; sub: string }[] = [
    {
      icon: Star,
      color: theme.gold,
      label: t('ஜென்ம நட்சத்திரம்', 'Birth star'),
      value: L(chart.nakshatra.ta, chart.nakshatra.en),
      sub: `${t('பாதம்', 'Pada')} ${chart.nakshatra.pada} · ${L(starLord.ta, starLord.en)}`,
    },
    { icon: Crown, color: theme.green, label: t('பலமான கிரகம்', 'Strongest planet'), value: L(chart.strongest.ta, chart.strongest.en), sub: t('சாதகமான பலம்', 'Natural support') },
    { icon: Activity, color: theme.rose, label: t('கவனிக்க வேண்டிய கிரகம்', 'Needs attention'), value: L(chart.weakest.ta, chart.weakest.en), sub: t('பலவீனமான நிலை', 'Weakest placement') },
    { icon: ScrollText, color: theme.indigo, label: t('யோகங்கள் / தோஷங்கள்', 'Yogas & doshas'), value: String(yogaCount), sub: t('கண்டறியப்பட்டவை', 'detected') },
  ];

  const isBad = (y: { category: string }) => y.category === 'Dosha' || y.category === 'Combustion';
  // Cautions first (the app never buries a problem under good news), then the boons.
  const presentYogas = chart.yogas.filter((y) => y.present).sort((a, b) => Number(isBad(b)) - Number(isBad(a)));
  const cautionCount = presentYogas.filter(isBad).length;
  const big3: { icon: IconType; label: string; value: string }[] = [
    { icon: Sparkles, label: t('லக்னம்', 'Lagna'), value: L(chart.ascendant.ta, chart.ascendant.en) },
    { icon: Moon, label: t('ராசி', 'Rasi'), value: L(chart.moonSign.ta, chart.moonSign.en) },
    { icon: Star, label: t('நட்சத்திரம்', 'Star'), value: L(chart.nakshatra.ta, chart.nakshatra.en) },
  ];
  const birthRows: { icon: IconType; color: string; label: string; value: string; sub?: string }[] = [
    { icon: CalendarDays, color: theme.accentBlue, label: t('பிறந்த தேதி', 'Date of birth'), value: birthDate },
    { icon: Clock, color: theme.gold, label: t('பிறந்த நேரம்', 'Time of birth'), value: birthTime },
    {
      icon: MapPin,
      color: theme.rose,
      label: t('பிறந்த ஊர்', 'Birth place'),
      value: activeInput.place,
      sub: `${activeInput.lat.toFixed(3)}°, ${activeInput.lng.toFixed(3)}° · ${activeInput.timezone}`,
    },
    { icon: Globe2, color: theme.indigo, label: t('அயனாம்சம்', 'Ayanamsa'), value: L(method.ta, method.en) },
  ];

  const dm = chart.dasha.currentMahadasha;
  const monthYear = (iso: string) => new Date(iso).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-GB', { month: 'short', year: 'numeric' });
  const dashaProgress = Math.min(1, Math.max(0, (nowMs - Date.parse(dm.startIso)) / (Date.parse(dm.endIso) - Date.parse(dm.startIso))));

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={[pageStyles.column, styles.bar]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்செல்', 'Back')} style={[styles.barBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <ChevronLeft size={22} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[styles.barTitle, { color: theme.textPrimary }]} numberOfLines={2}>
            {activeInput.name}
          </Text>
          <Text style={[styles.barSub, { color: theme.textMuted }]} numberOfLines={1}>
            {L(rel.ta, rel.en)} · {t('ஜாதக விவரங்கள்', 'Chart details')}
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

      <View style={[pageStyles.column, styles.tabsWrap]}>
        <TabStrip<Tab>
          value={tab}
          onChange={(next) => {
            if (next === tab) return;
            contentRef.current?.scrollTo({ y: 0, animated: false });
            setTab(next);
          }}
          tabs={[
            { id: 'overview', label: t('கண்ணோட்டம்', 'Overview'), icon: LayoutDashboard },
            { id: 'charts', label: t('கட்டங்கள்', 'Kattangal'), icon: Grid },
            { id: 'planets', label: t('கிரகங்கள்', 'Planets'), icon: Orbit },
            { id: 'dasha', label: t('தசை', 'Dasha'), icon: Hourglass },
            { id: 'strengths', label: t('பலங்கள்', 'Strengths'), icon: TrendingUp },
          ]}
        />
      </View>

      <ScrollView ref={contentRef} contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: Math.max(insets.bottom, 12) + 32 }]} showsVerticalScrollIndicator={false}>
        {activeInput.unknownTime && tab !== 'overview' && (
          <Text style={[styles.estimateNote, { backgroundColor: theme.amberSoft, color: theme.amber }]}>{t(
            'பிறந்த நேரம் தெரியாததால், இவை மாதிரி நேரக் கணக்குகள்.', 'These calculations use an estimated birth time.',
          )}</Text>
        )}
        {tab === 'charts' ? (
          <Reveal key="chart" distance={10}>
            <View style={{ gap: 16 }}>
              <ScrollView ref={stripRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip} style={{ marginHorizontal: -16 }} onLayout={(e) => { stripW.current = e.nativeEvent.layout.width; }}>
                {chart.shodasavarga.map((v) => {
                  const on = v.meta.code === varga;
                  return (
                    <Pressable
                      key={v.meta.code}
                      onLayout={(e) => { chipX.current[v.meta.code] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; }}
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
                <View>
                {glowOn ? <GlowPulse color={theme.gold} onDone={endGlow} /> : null}
                <SwipeDeck deckRef={deck} index={vIndex} count={chart.shodasavarga.length} onIndexChange={(i) => setVarga(chart.shodasavarga[i].meta.code)}>
                  <View style={{ gap: 12 }}>
                  <MobileVedicChart
                    title={`${vSel.meta.code} · ${L(vSel.meta.ta, vSel.meta.en)}`}
                    subtitle={L(vSel.meta.domainTa, vSel.meta.domainEn)}
                    centerTitle={activeInput.name}
                    centerSub={`${L(chart.moonSign.ta, chart.moonSign.en)} · ${L(chart.nakshatra.ta, chart.nakshatra.en)}`}
                    centerLines={[`${birthDate} · ${birthTime}`, activeInput.place]}
                    lagnaDeg={varga === 'D1' ? chart.lagna.degFormatted : undefined}
                    lagnaSign={vSel.lagnaSign}
                    positions={vSel.positions}
                    placements={varga === 'D1' ? chart.placements : undefined}
                  />
                  </View>
                </SwipeDeck>
                </View>
              ) : null}
              <View style={styles.pager}>
                <Pressable disabled={vIndex === 0} onPress={() => deck.current?.go(-1)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('முந்தைய கட்டம்', 'Previous kattam')} style={[styles.pagerBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border, opacity: vIndex === 0 ? 0.35 : 1 }]}>
                  <ChevronLeft size={20} color={theme.textPrimary} />
                </Pressable>
                <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }}>
                    {vSel?.meta.code} · {vIndex + 1} / {chart.shodasavarga.length}
                  </Text>
                  <Text style={{ color: theme.textMuted, fontSize: 11.5, fontWeight: '600' }}>{t('இழுத்து அடுத்த கட்டத்திற்குச் செல்லவும்', 'Swipe for the next kattam')}</Text>
                </View>
                <Pressable disabled={vIndex === chart.shodasavarga.length - 1} onPress={() => deck.current?.go(1)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('அடுத்த கட்டம்', 'Next kattam')} style={[styles.pagerBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border, opacity: vIndex === chart.shodasavarga.length - 1 ? 0.35 : 1 }]}>
                  <ChevronRight size={20} color={theme.textPrimary} />
                </Pressable>
              </View>
              <Pressable onPress={() => router.push('/charts' as Href)} accessibilityRole="button" style={[styles.moreBtn, { backgroundColor: theme.accentBlueSoft }]}>
                <Grid size={18} color={theme.accentBlue} />
                <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800', flex: 1 }}>{t('அனைத்து வர்க்க சக்கரங்கள் (D1–D60)', 'All divisional charts (D1–D60)')}</Text>
                <ChevronRight size={18} color={theme.accentBlue} />
              </Pressable>
            </View>
          </Reveal>
        ) : null}

        {tab === 'overview' ? (
          <Reveal key="overview" distance={10} style={{ gap: 18 }}>
            {!activeInput.unknownTime && <Card style={styles.big3}>
              {big3.map((fact, i) => (
                <View key={fact.label} style={[styles.big3Cell, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: theme.border }]}>
                  <fact.icon size={18} color={theme.accentBlue} />
                  <Text style={[styles.big3Label, { color: theme.textMuted }]}>{fact.label}</Text>
                  <Text style={[styles.big3Value, { color: theme.textPrimary }]}>{fact.value}</Text>
                </View>
              ))}
            </Card>}
            <BirthReadingSummary
              chart={chart}
              expanded={showReadingDetails}
              onToggle={() => setReadingDetailsFor(showReadingDetails ? null : readingKey)}
            />
            <View style={{ gap: 8 }}>
              <Text style={[styles.label, { color: theme.textMuted }]}>{t('பிறப்பு விவரங்கள்', 'BIRTH DETAILS')}</Text>
              <Card style={{ overflow: 'hidden' }}>
                {birthRows.map((r, i) => (
                  <View key={r.label} style={[styles.kvRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                    <View style={[styles.detailIcon, { backgroundColor: theme.bgSubtle }]}><r.icon size={17} color={r.color} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{r.label}</Text>
                      <Text style={[styles.detailValue, { color: theme.textPrimary }]}>
                        {r.value}
                      </Text>
                      {r.sub ? <Text style={[styles.coords, { color: theme.textMuted }]}>{r.sub}</Text> : null}
                    </View>
                  </View>
                ))}
              </Card>
              {Platform.OS !== 'web' && <Pressable accessibilityRole="button" disabled={printing}
                style={{ padding: 15, alignItems: 'center', borderRadius: 16, backgroundColor: theme.accentBlueSoft }}
                onPress={async () => {
                  setPrinting(true);
                  try {
                    const [{ printAsync }, { chartReport }] = await Promise.all([
                      import('expo-print'), import('../src/services/chartReport'),
                    ]);
                    await printAsync({ html: chartReport(chart, lang, birthRows) });
                  } catch {
                    Alert.alert(t('அச்சிடுதல் நிறைவடையவில்லை', 'Printing was cancelled or unavailable'));
                  } finally {
                    setPrinting(false);
                  }
                }}>
                <Text style={{ color: theme.accentBlue, fontWeight: '700' }}>
                  {printing ? t('தயாராகிறது…', 'Preparing…') : t('ஜாதகத்தை அச்சிடு / PDF', 'Print chart / Save as PDF')}
                </Text>
              </Pressable>}
            </View>
            {!activeInput.unknownTime && <>
              <View style={{ gap: 8 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>{t('சுருக்கம்', 'AT A GLANCE')}</Text>
                <Card style={{ overflow: 'hidden' }}>
                  {highlights.map((h, i) => (
                    <View key={h.label} style={[styles.kvRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                      <View style={[styles.detailIcon, { backgroundColor: theme.bgSubtle }]}><h.icon size={17} color={h.color} /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.detailLabel, { color: theme.textPrimary }]}>{h.label}</Text>
                        <Text style={[styles.hlSub, { color: theme.textMuted }]}>{h.sub}</Text>
                      </View>
                      <Text style={[styles.hlValue, { color: h.color }]}>
                        {h.value}
                      </Text>
                    </View>
                  ))}
                </Card>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[styles.label, { color: theme.textMuted }]}>{t('நடப்பு தசை', 'CURRENT DASHA')}</Text>
                <Card style={styles.dashaCard}>
                  <View style={styles.dashaTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{t('மகா தசை', 'Mahadasha')}</Text>
                      <Text style={[styles.dashaLord, { color: theme.textPrimary }]}>{L(dm.lordTa, dm.lordEn)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{t('புக்தி', 'Bhukti')}</Text>
                      <Text style={[styles.dashaLord, { color: theme.accentBlue, fontSize: 17 }]}>{L(chart.dasha.currentBhukti.lordTa, chart.dasha.currentBhukti.lordEn)}</Text>
                    </View>
                  </View>
                  <View style={[styles.track, { backgroundColor: theme.bgSubtle }]}>
                    <View style={[styles.fill, { width: `${Math.round(dashaProgress * 100)}%`, backgroundColor: theme.green }]} />
                  </View>
                  <View style={styles.dashaDates}>
                    <Text style={[styles.coords, { color: theme.textMuted }]}>{monthYear(dm.startIso)}</Text>
                    <Text style={[styles.coords, { color: theme.textPrimary, fontWeight: '800' }]}>{Math.round(dashaProgress * 100)}%</Text>
                    <Text style={[styles.coords, { color: theme.textMuted }]}>{monthYear(dm.endIso)}</Text>
                  </View>
                  <View style={[styles.dashaEnding, { borderTopColor: theme.border }]}>
                    <Text style={[styles.coords, { color: theme.textMuted }]}>
                      {t('புக்தி முடிவு', 'Bhukti ends')}{' · '}{monthYear(chart.dasha.currentBhukti.endIso)}
                    </Text>
                    <Text style={[styles.coords, { color: theme.textMuted }]}>
                      {t('அந்தரம்', 'Antaram')}{' · '}{L(chart.dasha.currentAntaram.lordTa, chart.dasha.currentAntaram.lordEn)}{' · '}{monthYear(chart.dasha.currentAntaram.endIso)}
                    </Text>
                  </View>
                </Card>
              </View>

              <ReminderButton key={activeInput.id + dm.endIso}
                id={`dasha-${activeInput.id}-${dm.endIso}`} at={Date.parse(dm.endIso)}
                title={t('மகாதசை மாற்றம்', 'Mahadasha transition')}
                label={t('மகாதசை மாற்றத்தை நினைவூட்டு', 'Remind me when Mahadasha changes')} />

              {presentYogas.length ? (
                <View style={{ gap: 8 }}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    {t('யோகங்கள் & தோஷங்கள்', 'YOGAS & DOSHAS')}
                    {cautionCount ? `  ·  ${t(`${cautionCount} கவனம்`, `${cautionCount} to watch`)}` : ''}
                  </Text>
                  <Card style={{ overflow: 'hidden' }}>
                    {presentYogas.map((y, i) => {
                      const bad = isBad(y);
                      const tone = bad ? theme.rose : theme.green;
                      return (
                        <View key={y.id} style={[styles.yogaRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                          <View style={[styles.yogaBar, { backgroundColor: tone }]} />
                          <View style={{ flex: 1, gap: 3 }}>
                            <View style={styles.yogaHead}>
                              <Text style={[styles.yogaName, { color: theme.textPrimary }]}>
                                {L(y.nameTa, y.nameEn)}
                              </Text>
                              <Text style={{ color: tone, fontSize: 12, fontWeight: '800' }}>{bad ? t('கவனம்', 'Watch') : t('நன்மை', 'Boon')}</Text>
                            </View>
                            <Text style={[styles.yogaDesc, { color: theme.textMuted }]}>{L(y.descriptionTa, y.descriptionEn)}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </Card>
                </View>
              ) : null}
            </>}
          </Reveal>
        ) : null}
        {tab === 'planets' ? (
          <Reveal key="planets" distance={12} duration={340}>
            <PlanetsTab />
          </Reveal>
        ) : null}
        {tab === 'dasha' ? (
          <Reveal key="dasha" distance={12} duration={340}>
            <DashaTab />
          </Reveal>
        ) : null}
        {tab === 'strengths' ? (
          <Reveal key="strengths" distance={12} duration={340}>
            <StrengthsTab />
          </Reveal>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  barBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  barTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  barSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  tabsWrap: { paddingHorizontal: 12 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pagerBtn: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipStrip: { gap: 8, paddingHorizontal: 16 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 9, minWidth: 52, alignItems: 'center' },
  big3: { flexDirection: 'row', paddingVertical: 13 },
  big3Cell: { flex: 1, minWidth: 0, paddingHorizontal: 6, gap: 4, alignItems: 'center' },
  big3Label: { fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  big3Value: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  kvRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13 },
  detailIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  yogaRow: { flexDirection: 'row', gap: 12, padding: 14 },
  yogaBar: { width: 4, borderRadius: 2 },
  yogaHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  yogaName: { fontSize: 14.5, fontWeight: '800', flex: 1 },
  yogaDesc: { fontSize: 12.5, lineHeight: 19 },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14, minHeight: 52 },
  container: { padding: 16, gap: 16 },
  estimateNote: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontWeight: '700' },
  label: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8 },
  hlValue: { fontSize: 15, fontWeight: '800', maxWidth: '40%', textAlign: 'right' },
  hlSub: { fontSize: 11.5, fontWeight: '500', marginTop: 1 },
  detailLabel: { fontSize: 11.5, fontWeight: '700' },
  detailValue: { fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  coords: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  dashaCard: { padding: 16, gap: 12 },
  dashaTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dashaLord: { fontSize: 20, fontWeight: '800', marginTop: 1 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  dashaDates: { flexDirection: 'row', justifyContent: 'space-between' },
  dashaEnding: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, gap: 3 },
});
