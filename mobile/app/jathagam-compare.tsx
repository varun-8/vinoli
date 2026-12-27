import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, ChevronDown, GitCompareArrows, X } from 'lucide-react-native';
import { Text } from '../src/components/AppText';
import { DetailSheet } from '../src/components/DetailSheet';
import { MobileVedicChart } from '../src/components/MobileVedicChart';
import { fmtDate } from '../src/components/chart/parts';
import { pageStyles } from '../src/components/pageStyles';
import { Card, NavHeader, Reveal, Segmented, SheetGrabber, StateView } from '../src/components/ui';
import { useVinnoli, useVinnoliAppearance, type SavedProfile } from '../src/context/AppContext';
import { castBirthChart, type FullChartResult } from '../src/vedic/chart';
import type { DashaPeriod } from '../src/vedic/dasha';

type CompareTab = 'placements' | 'charts' | 'dasha';
type Side = 'left' | 'right';
type Value = { title: string; sub?: string };

function ComparisonRow({ label, left, right }: { label: string; left: Value; right: Value }) {
  const { theme } = useVinnoliAppearance();
  return (
    <View style={[styles.dataRow, { borderBottomColor: theme.border }]}>
      <Text style={[styles.dataLabel, { color: theme.textMuted }]}>{label}</Text>
      <View style={styles.pair}>
        {[left, right].map((value, index) => (
          <View key={index} style={[styles.value, { backgroundColor: index === 0 ? theme.accentBlueSoft : theme.bgSubtle }]}>
            <Text style={[styles.valueTitle, { color: theme.textPrimary }]}>{value.title}</Text>
            {value.sub ? <Text style={[styles.secondary, { color: theme.textMuted }]}>{value.sub}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function chartFor(profile: SavedProfile, ayanamsa: FullChartResult['input']['ayanamsa']) {
  try { return castBirthChart({ ...profile, ayanamsa }); } catch { return null; }
}

export default function JathagamCompareScreen() {
  const { theme, t, lang, activeInput, savedProfiles, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [leftId, setLeftId] = useState(activeInput.id);
  const [rightId, setRightId] = useState(() => savedProfiles.find(profile => profile.id !== activeInput.id)?.id);
  const [picking, setPicking] = useState<Side | null>(null);
  const [tab, setTab] = useState<CompareTab>('placements');
  const left = savedProfiles.find(profile => profile.id === leftId) ?? savedProfiles[0];
  const right = savedProfiles.find(profile => profile.id === rightId && profile.id !== left?.id)
    ?? savedProfiles.find(profile => profile.id !== left?.id);
  const leftChart = useMemo(() => left && right ? chartFor(left, ayanamsa) : null, [left, right, ayanamsa]);
  const rightChart = useMemo(() => right ? chartFor(right, ayanamsa) : null, [right, ayanamsa]);
  const date = (iso: string) => fmtDate(iso, lang === 'ta');
  const unknown = t('நேரம் தெரியவில்லை', 'Time unknown');
  const periodValue = (period?: DashaPeriod): Value => period ? {
    title: t(period.lordTa, period.lordEn), sub: `${date(period.startIso)} – ${date(period.endIso)}`,
  } : { title: '—' };
  const nextPeriods = (chart: FullChartResult) => chart.dasha.mahadashas
    .filter(period => period.startIso >= chart.dasha.currentMahadasha.endIso).slice(0, 3);
  const leftUpcoming = leftChart ? nextPeriods(leftChart) : [];
  const rightUpcoming = rightChart ? nextPeriods(rightChart) : [];
  const chartWidth = Math.max(270, Math.floor((Math.min(width, 720) - 44) / 2));

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.bgCanvas }}>
      <NavHeader title={t('ஜாதக ஒப்பீடு', 'Compare Jathagams')} />
      <ScrollView contentContainerStyle={[pageStyles.column, styles.body, { paddingBottom: insets.bottom + 24 }]}>
        {!left || !right ? <StateView kind="empty" title={t('இரண்டு ஜாதகங்கள் தேவை', 'Two saved charts are needed')}
          message={t('ஜாதகப் பக்கத்தில் மற்றொரு ஜாதகத்தைச் சேர்க்கவும்.', 'Add one more chart in My Jathagam.')} /> : <>
          <View style={styles.pair}>
            {([['left', left], ['right', right]] as const).map(([side, profile]) => (
              <Pressable key={side} accessibilityRole="button" accessibilityLabel={side === 'left'
                ? t(`முதல் ஜாதகம்: ${profile.name}`, `First chart: ${profile.name}`)
                : t(`இரண்டாம் ஜாதகம்: ${profile.name}`, `Second chart: ${profile.name}`)}
                onPress={() => setPicking(side)} style={[styles.person, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                <View style={[styles.avatar, { backgroundColor: side === 'left' ? theme.accentBlueSoft : theme.goldSoft }]}>
                  <Text style={{ color: side === 'left' ? theme.accentBlue : theme.gold, fontWeight: '800' }}>{profile.name.trim().slice(0, 1).toUpperCase()}</Text>
                </View>
                <Text style={[styles.name, { color: theme.textPrimary }]}>{profile.name}</Text>
                <Text style={[styles.secondary, { color: theme.textMuted }]}>{date(profile.date)} · {profile.unknownTime ? unknown : profile.time}</Text>
                <ChevronDown size={17} color={theme.accentBlue} />
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => { setLeftId(right.id); setRightId(left.id); }} style={styles.swap}>
            <ArrowLeftRight size={16} color={theme.accentBlue} />
            <Text style={{ color: theme.accentBlue, fontWeight: '800' }}>{t('இடம் மாற்று', 'Swap sides')}</Text>
          </Pressable>
          {left.unknownTime || right.unknownTime ? <Text style={[styles.note, { backgroundColor: theme.amberSoft, color: theme.amber }]}>{t(
            'பிறந்த நேரம் தெரியாத ஜாதகத்தின் கட்டமும் தசைத் தேதிகளும் மதிப்பீடுகள்.',
            'For a chart with an unknown birth time, placements and Dasha dates are estimates.',
          )}</Text> : null}
          <Segmented<CompareTab> value={tab} onChange={setTab} options={[
            { id: 'placements', label: t('கிரகங்கள்', 'Placements') },
            { id: 'charts', label: t('கட்டங்கள்', 'Charts') },
            { id: 'dasha', label: t('தசை', 'Dasha') },
          ]} />
          {!leftChart || !rightChart ? <StateView kind="error" title={t('ஜாதகத்தைக் கணக்கிட முடியவில்லை', 'Could not calculate one of the charts')} /> : (
            <Reveal key={tab} distance={8}>
              {tab === 'placements' && <Card style={{ overflow: 'hidden' }}>
                <ComparisonRow label={t('லக்னம்', 'Ascendant')}
                  left={{ title: t(leftChart.ascendant.ta, leftChart.ascendant.en) }} right={{ title: t(rightChart.ascendant.ta, rightChart.ascendant.en) }} />
                <ComparisonRow label={t('ஜென்ம நட்சத்திரம்', 'Birth star')}
                  left={{ title: t(leftChart.nakshatra.ta, leftChart.nakshatra.en), sub: `${t('பாதம்', 'Pada')} ${leftChart.nakshatra.pada}` }}
                  right={{ title: t(rightChart.nakshatra.ta, rightChart.nakshatra.en), sub: `${t('பாதம்', 'Pada')} ${rightChart.nakshatra.pada}` }} />
                {leftChart.placements.filter(planet => planet.id !== 'La').map(planet => {
                  const other = rightChart.placements.find(item => item.id === planet.id);
                  const value = (p: typeof planet): Value => ({ title: t(p.signTa, p.signEn), sub: `${p.degFormatted} · ${t('பாவம்', 'House')} ${p.house}` });
                  return <ComparisonRow key={planet.id} label={t(planet.ta, planet.en)} left={value(planet)} right={other ? value(other) : { title: '—' }} />;
                })}
              </Card>}
              {tab === 'charts' && <ScrollView horizontal contentContainerStyle={styles.pair} showsHorizontalScrollIndicator>
                {[leftChart, rightChart].map((chart, index) => {
                  const rasi = chart.shodasavarga.find(varga => varga.meta.code === 'D1');
                  return rasi ? <View key={index} style={{ width: chartWidth }}>
                    <MobileVedicChart title={t('D1 · ராசி', 'D1 · Rasi')} centerTitle={chart.input.name}
                      lagnaSign={rasi.lagnaSign} positions={rasi.positions} placements={chart.placements} />
                  </View> : null;
                })}
              </ScrollView>}
              {tab === 'dasha' && <Card style={{ overflow: 'hidden' }}>
                <ComparisonRow label={t('நடப்பு மகாதசை', 'Current Mahadasha')} left={periodValue(leftChart.dasha.currentMahadasha)} right={periodValue(rightChart.dasha.currentMahadasha)} />
                <ComparisonRow label={t('நடப்பு புக்தி', 'Current Bhukti')} left={periodValue(leftChart.dasha.currentBhukti)} right={periodValue(rightChart.dasha.currentBhukti)} />
                <ComparisonRow label={t('நடப்பு அந்தரம்', 'Current Antaram')} left={periodValue(leftChart.dasha.currentAntaram)} right={periodValue(rightChart.dasha.currentAntaram)} />
                {Array.from({ length: Math.max(leftUpcoming.length, rightUpcoming.length) }, (_, index) => (
                  <ComparisonRow key={index} label={t(`அடுத்த மகாதசை · ${index + 1}`, `Upcoming Mahadasha ${index + 1}`)}
                    left={periodValue(leftUpcoming[index])} right={periodValue(rightUpcoming[index])} />
                ))}
              </Card>}
            </Reveal>
          )}
        </>}
      </ScrollView>
      {picking && <DetailSheet onClose={() => setPicking(null)} style={[styles.sheet, { backgroundColor: theme.bgSurface, paddingBottom: insets.bottom + 12 }]}>
        {close => <>
          <SheetGrabber />
          <View style={styles.pickerHeader}>
            <GitCompareArrows size={21} color={theme.accentBlue} />
            <Text accessibilityRole="header" style={[styles.name, { flex: 1, color: theme.textPrimary }]}>{t('ஜாதகத்தைத் தேர்ந்தெடு', 'Choose a saved chart')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')} onPress={close} style={styles.close}><X size={22} color={theme.textPrimary} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {savedProfiles.filter(profile => profile.id !== (picking === 'left' ? right?.id : left?.id)).map(profile => (
              <Pressable key={profile.id} accessibilityRole="button" onPress={() => {
                if (picking === 'left') setLeftId(profile.id);
                else setRightId(profile.id);
                close();
              }} style={[styles.choice, { borderTopColor: theme.border }]}>
                <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{profile.name}</Text>
                <Text style={[styles.secondary, { color: theme.textMuted }]}>{date(profile.date)} · {profile.place}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>}
      </DetailSheet>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
  person: { flex: 1, minWidth: 0, padding: 12, borderWidth: 1, borderRadius: 19, gap: 5 },
  avatar: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800' },
  swap: { alignSelf: 'center', minHeight: 44, alignItems: 'center', flexDirection: 'row', gap: 8 },
  dataRow: { padding: 10, gap: 5, borderBottomWidth: StyleSheet.hairlineWidth },
  dataLabel: { fontSize: 12, fontWeight: '800' },
  value: { flex: 1, minWidth: 0, borderRadius: 10, padding: 8, gap: 3 },
  valueTitle: { fontSize: 14, fontWeight: '800' },
  secondary: { fontSize: 12, lineHeight: 17 },
  note: { padding: 10, borderRadius: 12, fontSize: 13 },
  sheet: { maxHeight: '72%', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 10 },
  pickerHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  choice: { minHeight: 48, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 3 },
});
