import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronDown, Info } from 'lucide-react-native';
import { Text } from '../AppText';
import { Card } from '../ui';
import { useVinnoliAppearance } from '../../context/AppContext';
import type { FullChartResult } from '../../vedic/chart';
import { compareBirthTime, type SensitivePlacement } from '../../vedic/birthTimeSensitivity';

const LABELS: Record<SensitivePlacement, [string, string]> = {
  lagna: ['லக்னம்', 'Ascendant'],
  moonSign: ['ராசி', 'Moon sign'],
  birthStar: ['நட்சத்திரம்', 'Birth star'],
  navamsaLagna: ['நவாம்ச லக்னம் (D9)', 'Navamsa ascendant (D9)'],
  dasamsaLagna: ['தசாம்ச லக்னம் (D10)', 'Dasamsa ascendant (D10)'],
};

export function BirthReadingSummary({ chart, expanded, onToggle }: {
  chart: FullChartResult;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { theme, t } = useVinnoliAppearance();
  const unknown = !!chart.input.unknownTime;
  const comparison = useMemo(() => expanded && !unknown ? compareBirthTime(chart) : null, [chart, expanded, unknown]);
  const lang = t('ta', 'en');
  const star = t(chart.nakshatra.ta, chart.nakshatra.en);
  const sign = t(chart.moonSign.ta, chart.moonSign.en);
  const rise = t(chart.ascendant.ta, chart.ascendant.en);
  const period = t(chart.dasha.currentMahadasha.lordTa, chart.dasha.currentMahadasha.lordEn);

  return (
    <Card style={styles.card}>
      <View style={styles.heading}>
        <View style={[styles.icon, { backgroundColor: theme.accentBlueSoft }]}>
          <Info size={19} strokeWidth={1.8} color={theme.accentBlue} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.textPrimary }]}>
          {t('ஜாதகச் சுருக்கம்', 'Your chart at a glance')}
        </Text>
      </View>
      <Text style={[styles.copy, { color: theme.textPrimary }]}>
        {unknown
          ? t('பிறந்த நேரம் தெரியவில்லை. அதனால் லக்னம், நட்சத்திரம் அல்லது தசையை உறுதியாகச் சொல்ல முடியாது.', 'Birth time is unknown. The ascendant, birth star, and dasha cannot be confirmed.')
          : t(`உங்கள் ராசி ${sign}, நட்சத்திரம் ${star}. நீங்கள் கொடுத்த நேரப்படி லக்னம் ${rise}; இப்போது ${period} மகாதசை நடக்கிறது.`,
              `Your Moon sign is ${sign} and your birth star is ${star}. At the entered time, the ascendant was ${rise}; the current major period is ${period}.`)}
      </Text>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.toggle, { borderTopColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={[styles.toggleText, { color: theme.accentBlue }]}>
          {t('இந்தப் பலன் எதை வைத்து?', 'How was this calculated?')}
        </Text>
        <ChevronDown size={19} color={theme.accentBlue} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
      </Pressable>
      {expanded ? (
        <View style={styles.details}>
          <Text style={[styles.copy, { color: theme.textMuted }]}>
            {unknown
              ? t('கீழே உள்ள விரிவான கட்டங்கள் ஒரு மாதிரி நேரத்தை வைத்து கணக்கிடப்பட்டவை. அவற்றை உங்கள் உறுதியான பிறப்புக் கட்டமாக எடுத்துக்கொள்ள வேண்டாம்.', 'The detailed charts below are calculated from a placeholder time. Do not treat them as confirmed birth placements.')
              : t(`பதிவு செய்த பிறந்த நேரம்: ${chart.input.time} · ${chart.input.timezone}`,
                  `Entered birth time: ${chart.input.time} · ${chart.input.timezone}`)}
          </Text>
          {comparison ? (
            <>
              <Text accessibilityRole="header" style={[styles.toggleText, { color: theme.textPrimary }]}>
                {t('பிறந்த நேரம் கொஞ்சம் மாறினால்?', 'What if the birth time is off?')}
              </Text>
              {comparison.map(({ minutes, changes }) => (
                <Text key={minutes} style={[styles.copy, { color: theme.textPrimary }]}>
                  {t(`±${minutes} நிமிடம்: `, `±${minutes} min: `)}
                  {changes.length
                    ? changes.map((field) => LABELS[field][lang === 'ta' ? 0 : 1]).join(', ')
                    : t('பார்த்த கட்டங்களில் மாற்றம் இல்லை', 'No change in the placements checked')}
                </Text>
              ))}
              <Text style={[styles.caption, { color: theme.textMuted }]}>
                {t('ஒவ்வொரு நிமிடத்தையும் மாதிரியாகக் கணித்தோம். இது பிறந்த நேரத்தை நிர்ணயிக்கும் சோதனை அல்ல.', 'Sampled at one-minute intervals; this does not establish the actual birth time.')}
              </Text>
            </>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '800' },
  copy: { fontSize: 14, lineHeight: 23 },
  toggle: { borderTopWidth: StyleSheet.hairlineWidth, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  toggleText: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  details: { gap: 8, paddingBottom: 3 },
  caption: { fontSize: 12, lineHeight: 18 },
});
