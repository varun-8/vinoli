import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam } from '../../src/vedic/panchangam';
import { computeLiveTransits } from '../../src/vedic/chart';

export default function PanchangamScreen() {
  const { lang, theme, t, activeInput, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [viewMode, setViewMode] = useState<'panchangam' | 'horai' | 'transits'>('panchangam');

  const panchangam = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return computePanchangam(
      d.toISOString().slice(0, 10),
      activeInput.lat,
      activeInput.lng,
      activeInput.timezone
    );
  }, [activeInput.lat, activeInput.lng, activeInput.timezone, dayOffset]);

  const transits = useMemo(
    () => computeLiveTransits(chart.moonSign.index, chart.ascendant.index, new Date()),
    [chart.moonSign.index, chart.ascendant.index]
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: theme.textPrimary }]}>
          {t('தினசரி பஞ்சாங்கம்', 'Daily Almanac')}
        </Text>

        {/* Single Chosen Location Pill */}
        <View style={[styles.locPill, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <MapPin size={14} color={theme.accentBlue} />
          <Text style={[styles.locText, { color: theme.textPrimary }]} numberOfLines={1}>
            {activeInput.place}
          </Text>
          <Text style={[styles.locCoord, { color: theme.textMuted }]}>
            {activeInput.lat.toFixed(2)}°, {activeInput.lng.toFixed(2)}°
          </Text>
        </View>

        {/* Today / Tomorrow + View Mode */}
        <View style={styles.controlsRow}>
          <View style={[styles.segWrap, { backgroundColor: theme.bgSubtle }]}>
            <Pressable
              onPress={() => setDayOffset(0)}
              style={[styles.segBtn, dayOffset === 0 && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.segText, { color: theme.textPrimary }]}>{t('இன்று', 'Today')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setDayOffset(1)}
              style={[styles.segBtn, dayOffset === 1 && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.segText, { color: theme.textPrimary }]}>{t('நாளை', 'Tomorrow')}</Text>
            </Pressable>
          </View>

          <View style={[styles.segWrap, { backgroundColor: theme.bgSubtle }]}>
            {(
              [
                { id: 'panchangam', ta: 'பஞ்சாங்கம்', en: 'Almanac' },
                { id: 'horai', ta: 'ஹோரை', en: 'Horai' },
                { id: 'transits', ta: 'கோசாரம்', en: 'Transits' },
              ] as const
            ).map((m) => (
              <Pressable
                key={m.id}
                onPress={() => setViewMode(m.id)}
                style={[styles.segBtn, viewMode === m.id && { backgroundColor: theme.bgSurface }]}
              >
                <Text style={[styles.segText, { color: theme.textPrimary }]}>{t(m.ta, m.en)}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {viewMode === 'panchangam' && (
          <View style={styles.section}>
            <View style={styles.grid2}>
              {[
                { label: t('கிழமை', 'Vara'), val: lang === 'ta' ? panchangam.vara.ta : panchangam.vara.en },
                { label: t('திதி', 'Tithi'), val: lang === 'ta' ? panchangam.tithi.ta : panchangam.tithi.en },
                { label: t('நட்சத்திரம்', 'Nakshatra'), val: lang === 'ta' ? panchangam.nakshatra.ta : panchangam.nakshatra.en },
                { label: t('யோகம்', 'Yoga'), val: lang === 'ta' ? panchangam.yoga.ta : panchangam.yoga.en },
                { label: t('சூரிய உதயம்', 'Sunrise'), val: panchangam.sunrise },
                { label: t('அஸ்தமனம்', 'Sunset'), val: panchangam.sunset },
              ].map((item) => (
                <View key={item.label} style={[styles.box, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                  <Text style={[styles.boxLabel, { color: theme.textMuted }]}>{item.label}</Text>
                  <Text style={[styles.boxVal, { color: theme.textPrimary }]}>{item.val}</Text>
                </View>
              ))}
            </View>

            <View style={styles.grid2}>
              <View style={[styles.box, { backgroundColor: theme.roseSoft, borderColor: theme.border }]}>
                <Text style={[styles.boxLabel, { color: theme.rose }]}>{t('ராகு காலம்', 'Rahu Kalam')}</Text>
                <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                  {panchangam.rahuKalam.start} – {panchangam.rahuKalam.end}
                </Text>
              </View>
              <View style={[styles.box, { backgroundColor: theme.amberSoft, borderColor: theme.border }]}>
                <Text style={[styles.boxLabel, { color: theme.amber }]}>{t('எமகண்டம்', 'Yamagandam')}</Text>
                <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                  {panchangam.yamagandam.start} – {panchangam.yamagandam.end}
                </Text>
              </View>
              <View style={[styles.box, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                <Text style={[styles.boxLabel, { color: theme.textMuted }]}>{t('குளிகை', 'Kuligai')}</Text>
                <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                  {panchangam.kuligai.start} – {panchangam.kuligai.end}
                </Text>
              </View>
              <View style={[styles.box, { backgroundColor: theme.greenSoft, borderColor: theme.border }]}>
                <Text style={[styles.boxLabel, { color: theme.green }]}>{t('அபிஜித் முகூர்த்தம்', 'Abhijit')}</Text>
                <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                  {panchangam.abhijit.start} – {panchangam.abhijit.end}
                </Text>
              </View>
            </View>

            <Text style={[styles.subTitle, { color: theme.textPrimary }]}>
              {t('கௌரி நல்ல நேரம்', 'Gowri Nalla Neram')}
            </Text>
            <View style={styles.grid2}>
              {panchangam.gowriNallaNeram.map((slot) => (
                <View
                  key={slot.index}
                  style={[
                    styles.box,
                    {
                      backgroundColor: slot.quality === 'good' ? theme.greenSoft : theme.roseSoft,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                    {lang === 'ta' ? slot.nameTa : slot.nameEn}
                  </Text>
                  <Text style={[styles.boxLabel, { color: theme.textMuted }]}>
                    {slot.startTime} – {slot.endTime}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {viewMode === 'horai' && (
          <View style={styles.section}>
            {panchangam.horai.map((h) => (
              <View
                key={h.index}
                style={[
                  styles.rowCard,
                  {
                    backgroundColor: h.isCurrent ? theme.accentBlueSoft : theme.bgSurface,
                    borderColor: h.isCurrent ? theme.accentBlue : theme.border,
                  },
                ]}
              >
                <View>
                  <Text style={[styles.boxVal, { color: theme.textPrimary }]}>
                    {lang === 'ta' ? `${h.lordTa} ஹோரை` : `${h.lordEn} Horai`}
                  </Text>
                  <Text style={[styles.boxLabel, { color: theme.textMuted }]}>
                    {h.isDay ? t('பகல்', 'Day') : t('இரவு', 'Night')} · {h.startTime} – {h.endTime}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.badge,
                    {
                      backgroundColor: h.isCurrent
                        ? theme.accentBlue
                        : h.quality === 'good'
                          ? theme.greenSoft
                          : theme.roseSoft,
                      color: h.isCurrent ? '#FFF' : h.quality === 'good' ? theme.green : theme.rose,
                    },
                  ]}
                >
                  {h.isCurrent ? t('இப்போது', 'NOW') : h.quality === 'good' ? t('சுபம்', 'Good') : t('கவனம்', 'Avoid')}
                </Text>
              </View>
            ))}
          </View>
        )}

        {viewMode === 'transits' && (
          <View style={styles.section}>
            {transits.map((tr) => (
              <View
                key={tr.id}
                style={[styles.rowCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              >
                <View>
                  <Text style={[styles.boxVal, { color: tr.color }]}>
                    {lang === 'ta' ? tr.ta : tr.en} {tr.retrograde && tr.id !== 'Ra' && tr.id !== 'Ke' ? '℞' : ''}
                  </Text>
                  <Text style={[styles.boxLabel, { color: theme.textMuted }]}>
                    {lang === 'ta' ? tr.signTa : tr.signEn} ({tr.degFormatted}) · H{tr.houseFromMoon}{' '}
                    {t('ராசியில் இருந்து', 'from Moon')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        tr.status === 'Favourable'
                          ? theme.greenSoft
                          : tr.status === 'Challenging'
                            ? theme.roseSoft
                            : theme.bgSubtle,
                      color:
                        tr.status === 'Favourable'
                          ? theme.green
                          : tr.status === 'Challenging'
                            ? theme.rose
                            : theme.textMuted,
                    },
                  ]}
                >
                  {lang === 'ta' ? tr.statusTa : tr.status}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 12, paddingBottom: 100 },
  heading: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locText: { fontSize: 13, fontWeight: '600', flex: 1 },
  locCoord: { fontSize: 11 },
  controlsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  segWrap: { flexDirection: 'row', borderRadius: 10, padding: 2 },
  segBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  segText: { fontSize: 11, fontWeight: '600' },
  section: { gap: 10 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: { width: '48.5%', borderRadius: 14, borderWidth: 0.5, padding: 12 },
  boxLabel: { fontSize: 11, fontWeight: '600' },
  boxVal: { fontSize: 14, fontWeight: '700', marginTop: 3 },
  subTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  rowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 0.5,
    padding: 12,
  },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99 },
});
