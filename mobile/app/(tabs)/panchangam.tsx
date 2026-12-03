import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Moon,
  Sparkles,
  Star,
  Sunrise,
  X,
} from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam } from '../../src/vedic/panchangam';
import { computeLiveTransits } from '../../src/vedic/chart';

export default function PanchangamScreen() {
  const { lang, theme, t, activeInput, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [viewMode, setViewMode] = useState<'panchangam' | 'horai' | 'transits'>('panchangam');
  const [gowriModalOpen, setGowriModalOpen] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fadeAnim.setValue(0.35);
    Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [viewMode, dayOffset, fadeAnim]);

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

  const goodSlots = panchangam.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: theme.textPrimary }]}>
          {t('தினசரி பஞ்சாங்கம்', 'Daily Almanac')}
        </Text>

        <View style={[styles.locPill, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <MapPin size={14} color={theme.accentBlue} />
          <Text style={[styles.locText, { color: theme.textPrimary }]} numberOfLines={1}>
            {activeInput.place}
          </Text>
          <View style={[styles.dayToggle, { backgroundColor: theme.bgSubtle }]}>
            <Pressable
              onPress={() => setDayOffset(0)}
              style={[styles.dayBtn, dayOffset === 0 && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.dayText, { color: theme.textPrimary }]}>{t('இன்று', 'Today')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setDayOffset(1)}
              style={[styles.dayBtn, dayOffset === 1 && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.dayText, { color: theme.textPrimary }]}>{t('நாளை', 'Tmrw')}</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.segWrap, { backgroundColor: theme.bgSubtle }]}>
          {(
            [
              { id: 'panchangam', ta: 'பஞ்சாங்கம்', en: 'Almanac' },
              { id: 'horai', ta: '24 ஹோரை', en: '24 Horai' },
              { id: 'transits', ta: 'கோசாரம்', en: 'Transits' },
            ] as const
          ).map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setViewMode(m.id)}
              style={[styles.segBtn, viewMode === m.id && { backgroundColor: theme.bgSurface }]}
            >
              <Text style={[styles.segText, { color: viewMode === m.id ? theme.accentBlue : theme.textMuted }]}>
                {t(m.ta, m.en)}
              </Text>
            </Pressable>
          ))}
        </View>

        <Animated.View style={{ opacity: fadeAnim, gap: 12 }}>
        {viewMode === 'panchangam' && (
          <>
            <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
              {t('பஞ்சாங்க உறுப்புகள்', 'FIVE LIMBS')}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              {[
                { icon: CalendarIconWrapper, label: t('கிழமை · பிறை', 'Vara · Paksha'), val: `${lang === 'ta' ? panchangam.vara.ta : panchangam.vara.en} · ${lang === 'ta' ? panchangam.tithi.pakshaTa : panchangam.tithi.pakshaEn}` },
                { icon: Moon, label: t('திதி', 'Thithi'), val: lang === 'ta' ? panchangam.tithi.ta : panchangam.tithi.en },
                { icon: Star, label: t('நட்சத்திரம்', 'Natchathiram'), val: lang === 'ta' ? panchangam.nakshatra.ta : panchangam.nakshatra.en },
                { icon: Sparkles, label: t('யோகம் · கரணம்', 'Yogam · Karanam'), val: `${lang === 'ta' ? panchangam.yoga.ta : panchangam.yoga.en} · ${lang === 'ta' ? panchangam.karana.ta : panchangam.karana.en}` },
                { icon: Sunrise, label: t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset'), val: `${panchangam.sunrise} / ${panchangam.sunset}` },
              ].map((row, idx, arr) => {
                const Icon = row.icon;
                return (
                  <View
                    key={row.label}
                    style={[
                      styles.iosRow,
                      { borderBottomColor: theme.border, borderBottomWidth: idx === arr.length - 1 ? 0 : 0.5 },
                    ]}
                  >
                    <View style={styles.iosRowLeft}>
                      <Icon size={15} color={theme.textMuted} />
                      <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{row.label}</Text>
                    </View>
                    <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>{row.val}</Text>
                  </View>
                );
              })}
            </View>

            <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
              {t('சுப & அசுப நேரங்கள்', 'TIMINGS & MUHURTA')}
            </Text>
            <View style={[styles.groupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <Pressable
                onPress={() => setGowriModalOpen(true)}
                style={[styles.iosRow, { borderBottomColor: theme.border, borderBottomWidth: 0.5 }]}
              >
                <View style={styles.iosRowLeft}>
                  <CheckCircle2 size={15} color={theme.green} />
                  <Text style={[styles.iosRowLabel, { color: theme.green, fontWeight: '700' }]}>
                    {t('கௌரி நல்ல நேரம்', 'Gowri Good Time')}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                    {goodSlots.map((s) => `${s.startTime}`).join(', ')}
                  </Text>
                  <ChevronRight size={14} color={theme.textMuted} />
                </View>
              </Pressable>

              <View style={[styles.iosRow, { borderBottomColor: theme.border, borderBottomWidth: 0.5 }]}>
                <View style={styles.iosRowLeft}>
                  <Clock size={15} color={theme.accentBlue} />
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>
                    {t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurta')}
                  </Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {panchangam.abhijit.start} – {panchangam.abhijit.end}
                </Text>
              </View>

              <View style={[styles.iosRow, { borderBottomColor: theme.border, borderBottomWidth: 0.5 }]}>
                <View style={styles.iosRowLeft}>
                  <AlertTriangle size={15} color={theme.rose} />
                  <Text style={[styles.iosRowLabel, { color: theme.rose, fontWeight: '700' }]}>
                    {t('ராகு காலம்', 'Rahu Kalam')}
                  </Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {panchangam.rahuKalam.start} – {panchangam.rahuKalam.end}
                </Text>
              </View>

              <View style={[styles.iosRow, { borderBottomColor: theme.border, borderBottomWidth: 0.5 }]}>
                <View style={styles.iosRowLeft}>
                  <AlertCircle size={15} color={theme.amber} />
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{t('எமகண்டம்', 'Yamagandam')}</Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {panchangam.yamagandam.start} – {panchangam.yamagandam.end}
                </Text>
              </View>

              <View style={styles.iosRow}>
                <View style={styles.iosRowLeft}>
                  <Clock size={15} color={theme.textMuted} />
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{t('குளிகை', 'Kuligai')}</Text>
                </View>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {panchangam.kuligai.start} – {panchangam.kuligai.end}
                </Text>
              </View>
            </View>
          </>
        )}

        {viewMode === 'horai' && (
          <View style={[styles.groupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            {panchangam.horai.map((h, idx) => (
              <View
                key={h.index}
                style={[
                  styles.iosRow,
                  {
                    borderBottomColor: theme.border,
                    borderBottomWidth: idx === panchangam.horai.length - 1 ? 0 : 0.5,
                    backgroundColor: h.isCurrent ? theme.accentBlueSoft : 'transparent',
                  },
                ]}
              >
                <View>
                  <Text style={[styles.iosRowVal, { color: theme.textPrimary, textAlign: 'left' }]}>
                    {lang === 'ta' ? `${h.lordTa} ஹோரை` : `${h.lordEn} Horai`}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    {h.isDay ? t('பகல்', 'Day') : t('இரவு', 'Night')} · {h.startTime} – {h.endTime}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: h.isCurrent ? theme.accentBlue : h.quality === 'good' ? theme.green : theme.textMuted,
                  }}
                >
                  {h.isCurrent ? t('இப்போது', 'NOW') : h.quality === 'good' ? t('சுபம்', 'Good') : t('கவனம்', 'Avoid')}
                </Text>
              </View>
            ))}
          </View>
        )}

        {viewMode === 'transits' && (
          <View style={[styles.groupCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            {transits.map((tr, idx) => (
              <View
                key={tr.id}
                style={[
                  styles.iosRow,
                  { borderBottomColor: theme.border, borderBottomWidth: idx === transits.length - 1 ? 0 : 0.5 },
                ]}
              >
                <View>
                  <Text style={[styles.iosRowVal, { color: theme.textPrimary, textAlign: 'left' }]}>
                    {lang === 'ta' ? tr.ta : tr.en} {tr.retrograde && tr.id !== 'Ra' && tr.id !== 'Ke' ? '℞' : ''}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    {lang === 'ta' ? tr.signTa : tr.signEn} ({tr.degFormatted}) · H{tr.houseFromMoon}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color:
                      tr.status === 'Favourable' ? theme.green : tr.status === 'Challenging' ? theme.rose : theme.textMuted,
                  }}
                >
                  {lang === 'ta' ? tr.statusTa : tr.status}
                </Text>
              </View>
            ))}
          </View>
        )}
        </Animated.View>
      </ScrollView>

      {/* Gowri 8-Slot Detail Modal */}
      <Modal visible={gowriModalOpen} transparent animationType="slide" onRequestClose={() => setGowriModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {t('கௌரி நல்ல நேரம் (8 பகுதிகள்)', 'Gowri Panchangam Slots')}
              </Text>
              <Pressable onPress={() => setGowriModalOpen(false)}>
                <X size={20} color={theme.textMuted} />
              </Pressable>
            </View>
            {panchangam.gowriNallaNeram.map((slot) => (
              <View key={slot.index} style={[styles.iosRow, { borderBottomColor: theme.border, borderBottomWidth: 0.5 }]}>
                <Text style={[styles.iosRowVal, { color: theme.textPrimary }]}>
                  {lang === 'ta' ? slot.nameTa : slot.nameEn}
                </Text>
                <Text style={{ fontSize: 12, color: slot.quality === 'good' ? theme.green : theme.rose, fontWeight: '600' }}>
                  {slot.startTime} – {slot.endTime}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function CalendarIconWrapper(props: { size?: number; color?: string }) {
  return <Compass size={props.size} color={props.color} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 12, paddingBottom: 100 },
  heading: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.5,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  locText: { fontSize: 13, fontWeight: '600', flex: 1 },
  dayToggle: { flexDirection: 'row', borderRadius: 8, padding: 2 },
  dayBtn: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  dayText: { fontSize: 11, fontWeight: '600' },
  segWrap: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segText: { fontSize: 12, fontWeight: '700' },
  sectionHeader: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 4, paddingHorizontal: 4 },
  groupCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  iosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  iosRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  iosRowLabel: { fontSize: 12, fontWeight: '500' },
  iosRowVal: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 0.5, padding: 20, gap: 6 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 17, fontWeight: '700' },
});
