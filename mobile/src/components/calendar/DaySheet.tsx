import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock,
  Compass,
  Moon,
  Sparkles,
  SunMedium,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { DayData, VRATAM_EMOJI, VratamType } from './meta';
import { SHUBHA_ACTIVITIES, useRatingMeta } from './ShubhaMuhurtham';
import { findMuhurthamDays, MUHURTHAM_RULES } from '../../vedic/muhurtham';

function SheetCard({ emoji, title, children }: { emoji: string; title: string; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.sCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.sCardHead}>
        <View style={[styles.emojiBubble, { backgroundColor: theme.bgSubtle }]}>
          <Text style={styles.emojiHead}>{emoji}</Text>
        </View>
        <Text style={[styles.sCardTitle, { color: theme.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  const { theme } = useVinnoli();
  return (
    <View style={{ gap: 2 }}>
      <Text style={[styles.kvLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.kvValue, { color: theme.textPrimary }]}>{value}</Text>
    </View>
  );
}

function TimeRow({ dot, icon, label, time }: { dot?: string; icon?: React.ReactNode; label: string; time: string }) {
  const { theme } = useVinnoli();
  return (
    <View style={styles.timeRow}>
      <View style={styles.timeLeft}>
        {dot ? <View style={[styles.timeDot, { backgroundColor: dot }]} /> : icon}
        <Text style={[styles.timeLabel, { color: theme.textMuted }]} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <Text style={[styles.timeVal, { color: theme.textPrimary }]}>{time}</Text>
    </View>
  );
}

const rng = (s: { startTime: string; endTime: string }) => `${s.startTime}–${s.endTime}`;

/** Full-height bottom sheet with every detail for one date. Closes by X, backdrop tap or swipe down. */
export function DaySheet({ visible, onClose, day }: { visible: boolean; onClose: () => void; day: DayData }) {
  const { lang, theme, t } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { panchangam: p, extras, tara, chandraAlert, holidays, meta, dateStr, details: dt } = day;

  const { location, chart } = useVinnoli();
  const ratingMeta = useRatingMeta();
  const shubha = useMemo(
    () =>
      visible
        ? SHUBHA_ACTIVITIES.map(({ id, icon }) => ({
            id,
            icon,
            res: findMuhurthamDays(id, dateStr, 1, location.lat, location.lng, location.timezone, chart.moonSign.index, chart.nakshatra.index)[0],
          }))
        : [],
    [visible, dateStr, location.lat, location.lng, location.timezone, chart.moonSign.index, chart.nakshatra.index]
  );

  const sheetY = useRef(new Animated.Value(900)).current;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (visible) {
      sheetY.setValue(900);
      Animated.spring(sheetY, { toValue: 0, friction: 10, tension: 70, useNativeDriver: true }).start();
    }
  }, [visible, sheetY]);

  const close = () => {
    Animated.timing(sheetY, { toValue: 900, duration: 220, useNativeDriver: true }).start(() => closeRef.current());
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) sheetY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          Animated.timing(sheetY, { toValue: 900, duration: 200, useNativeDriver: true }).start(() => closeRef.current());
        } else {
          Animated.spring(sheetY, { toValue: 0, friction: 9, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const dayNum = Number(dateStr.slice(8));
  const monShort = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' });
  const yearName = lang === 'ta' ? extras.tamilYearTa : extras.tamilYearEn;
  const holidayName = (h: { name: string; nameTa?: string }) => (lang === 'ta' && h.nameTa ? h.nameTa : h.name);
  const gowriDayGood = p.gowriNallaNeram.filter((s) => s.quality === 'good');
  const gowriNightGood = p.gowriNight.filter((s) => s.quality === 'good');
  const endLine = (e: { until: string; nextTa: string; nextEn: string }) =>
    `${t('வரை', 'Until')} ${e.until.toUpperCase()} → ${lang === 'ta' ? e.nextTa : e.nextEn}`;
  const tithiLine = `${p.tithi.ta} (${p.tithi.pakshaTa})`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t('மூடு', 'Close')} />
        <Animated.View style={[styles.sheet, { backgroundColor: theme.bgCanvas, transform: [{ translateY: sheetY }] }]}>
          <View {...pan.panHandlers}>
            <View style={styles.grabArea}>
              <View style={[styles.grabber, { backgroundColor: theme.border }]} />
            </View>
            <View style={[styles.sheetHead, { borderBottomColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetDate, { color: theme.textPrimary }]}>
                  {dayNum} {monShort}
                </Text>
                <Text style={[styles.sheetSub, { color: theme.textMuted }]}>
                  {extras.tamilMonthTa} {extras.tamilDay} · {yearName}
                </Text>
              </View>
              <Pressable onPress={close} hitSlop={14} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
                <X size={26} color={theme.textMuted} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
            showsVerticalScrollIndicator={false}
          >
            {shubha.length ? (
              <SheetCard emoji="🌸" title={t('சுப முகூர்த்தம்', 'Shubha Muhurtham')}>
                <View style={{ gap: 12 }}>
                  {shubha.map(({ id, icon: Icon, res }) => {
                    const rm = ratingMeta(res.rating);
                    const note = lang === 'ta' ? (res.rating === 'avoid' || res.rating === 'fair' ? res.cautionTa[0] : res.goodTa[0]) : res.rating === 'avoid' || res.rating === 'fair' ? res.cautionEn[0] : res.goodEn[0];
                    return (
                      <View key={id} style={styles.shubhaRow}>
                        <View style={[styles.shubhaIcon, { backgroundColor: rm.soft }]}>
                          <Icon size={17} color={rm.color} strokeWidth={2.3} />
                        </View>
                        <View style={{ flex: 1, gap: 1 }}>
                          <Text style={[styles.kvValue, { color: theme.textPrimary }]}>{lang === 'ta' ? MUHURTHAM_RULES[id].nameTa : MUHURTHAM_RULES[id].nameEn}</Text>
                          {note ? <Text style={[styles.sText, { color: theme.textMuted }]} numberOfLines={2}>{note}</Text> : null}
                        </View>
                        <View style={[styles.pill, { backgroundColor: rm.soft }]}>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: rm.color }}>{lang === 'ta' ? rm.ta : rm.en}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </SheetCard>
            ) : null}

            <SheetCard emoji="🪷" title={t('தமிழ் நாள்காட்டி', 'Tamil calendar')}>
              <View style={{ gap: 14 }}>
                <KV label={t('தமிழ் தேதி', 'Tamil date')} value={`${extras.tamilMonthTa} ${extras.tamilDay} · ${p.vara.ta}`} />
                <KV label={t('வருடம் (60 ஆண்டு சுழற்சி)', 'Samvatsara (60-year cycle)')} value={yearName} />
                <KV label={t('ருது · அயனம்', 'Ritu · Ayana')} value={`${extras.rituTa} · ${extras.ayanaTa}`} />
                <KV label={t('சந்திரன் இருக்கும் ராசி', 'Moon is in')} value={lang === 'ta' ? dt.moonRasi.ta : dt.moonRasi.en} />
                <KV
                  label={t('சூரியன் இருக்கும் நட்சத்திரம்', 'Sun is in nakshatra')}
                  value={`${lang === 'ta' ? dt.sunNakshatra.ta : dt.sunNakshatra.en} · ${t('பாதம்', 'pada')} ${dt.sunNakshatra.pada}`}
                />
                <KV
                  label={t('ஆண்டுக் கணக்கு', 'Eras')}
                  value={t(
                    `திருவள்ளுவர் ஆண்டு ${dt.eras.valluvar} · சகாப்தம் ${dt.eras.shaka} · கலி ${dt.eras.kali}`,
                    `Thiruvalluvar ${dt.eras.valluvar} · Shaka ${dt.eras.shaka} · Kali ${dt.eras.kali}`
                  )}
                />
                {dt.amritaSiddha || dt.agniNakshatram ? (
                  <View style={styles.pillRow}>
                    {dt.amritaSiddha ? (
                      <View style={[styles.pill, { backgroundColor: theme.greenSoft }]}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.green }}>✨ {t('அமிர்த சித்த யோகம்', 'Amrita Siddha Yogam')}</Text>
                      </View>
                    ) : null}
                    {dt.agniNakshatram ? (
                      <View style={[styles.pill, { backgroundColor: theme.roseSoft }]}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.rose }}>🔥 {t('அக்னி நட்சத்திரம் (கத்தரி வெயில்)', 'Agni Nakshatram (Kathiri Veyil)')}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </SheetCard>

            <SheetCard emoji="📜" title={t('பஞ்சாங்கம்', 'Panchangam')}>
              <View style={{ gap: 14 }}>
                <KV label={t('வாரம்', 'Vaaram')} value={p.vara.ta} />
                <KV label={t('திதி', 'Tithi')} value={`${tithiLine}\n${endLine(dt.tithiEnd)}`} />
                <KV label={t('நட்சத்திரம்', 'Nakshatra')} value={`${p.nakshatra.ta} (${p.nakshatra.en})\n${endLine(dt.nakshatraEnd)}`} />
                <KV label={t('யோகம்', 'Yogam')} value={`${p.yoga.ta}\n${endLine(dt.yogaEnd)}`} />
                <KV label={t('கரணம்', 'Karanam')} value={`${p.karana.ta}\n${endLine(dt.karanaEnd)}`} />
              </View>
            </SheetCard>

            <SheetCard emoji="🌗" title={t('சூரியன் & சந்திரன்', 'Sun & Moon')}>
              <View style={{ gap: 14 }}>
                <TimeRow icon={<Sunrise size={16} color={theme.amber} />} label={t('சூரிய உதயம்', 'Sunrise')} time={p.sunrise.toUpperCase()} />
                <TimeRow icon={<Sunset size={16} color={theme.rose} />} label={t('சூரிய அஸ்தமனம்', 'Sunset')} time={dt.sunset.toUpperCase()} />
                <TimeRow icon={<Clock size={16} color={theme.textMuted} />} label={t('பகல் நேரம்', 'Day length')} time={dt.dayLength} />
                <TimeRow icon={<Moon size={16} color={theme.indigo} />} label={t('சந்திர உதயம்', 'Moonrise')} time={dt.moonrise?.toUpperCase() ?? '—'} />
                <TimeRow icon={<Moon size={16} color={theme.textMuted} />} label={t('சந்திர அஸ்தமனம்', 'Moonset')} time={dt.moonset?.toUpperCase() ?? '—'} />
              </View>
            </SheetCard>

            <SheetCard emoji="⚠️" title={t('அசுப நேரங்கள்', 'Inauspicious times')}>
              <View style={{ gap: 14 }}>
                <TimeRow dot={theme.rose} label={t('ராகு காலம்', 'Rahu Kalam')} time={rng({ startTime: p.rahuKalam.start, endTime: p.rahuKalam.end })} />
                <TimeRow dot={theme.amber} label={t('எமகண்டம்', 'Yamagandam')} time={rng({ startTime: p.yamagandam.start, endTime: p.yamagandam.end })} />
                <TimeRow dot={theme.indigo} label={t('குளிகை காலம்', 'Kuligai')} time={rng({ startTime: p.kuligai.start, endTime: p.kuligai.end })} />
              </View>
            </SheetCard>

            <SheetCard emoji="✨" title={t('சுப நேரங்கள்', 'Auspicious times')}>
              <View style={{ gap: 14 }}>
                <TimeRow
                  icon={<Sparkles size={16} color={theme.green} />}
                  label={t('பிரம்ம முகூர்த்தம்', 'Brahma Muhurtham')}
                  time={rng({ startTime: dt.brahma.start, endTime: dt.brahma.end })}
                />
                <TimeRow
                  icon={<Sparkles size={16} color={theme.gold} />}
                  label={t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurtham')}
                  time={rng({ startTime: p.abhijit.start, endTime: p.abhijit.end })}
                />
                {gowriDayGood.map((s) => (
                  <TimeRow key={`d-${s.index}`} icon={<SunMedium size={16} color={theme.amber} />} label={`${t('கௌரி', 'Gowri')} · ${s.nameTa}`} time={rng(s)} />
                ))}
                {gowriNightGood.map((s) => (
                  <TimeRow key={`n-${s.index}`} icon={<Moon size={16} color={theme.indigo} />} label={`${t('கௌரி இரவு', 'Gowri night')} · ${s.nameTa}`} time={rng(s)} />
                ))}
              </View>
            </SheetCard>

            <View style={[styles.sCard, styles.inlineCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              <View style={[styles.compass, { backgroundColor: theme.accentBlueSoft }]}>
                <Compass size={18} color={theme.accentBlue} />
              </View>
              <Text style={[styles.kvValue, { color: theme.textPrimary, flex: 1 }]}>
                {t('சூலம்', 'Soolam')}: <Text style={{ fontWeight: '500' }}>{extras.soolamTa}</Text>
                {'  ·  '}
                {t('பரிகாரம்', 'Pariharam')}: <Text style={{ fontWeight: '500' }}>{extras.pariharamTa}</Text>
              </Text>
            </View>

            <SheetCard emoji="🚫" title={t('சந்திராஷ்டமம்', 'Chandrashtamam')}>
              <View style={{ gap: 8 }}>
                <Text style={[styles.sText, { color: theme.textMuted }]}>
                  {t('ராசி', 'Rasi')}: {extras.chandrashtamamTa}
                </Text>
                <Text style={[styles.sText, { color: theme.textMuted }]}>
                  {t(
                    `${extras.chandrashtamamTa} ராசிக்காரர்களுக்கு இன்று சந்திரன் 8-ம் இடத்தில் — முக்கிய முடிவுகளைத் தவிர்க்கவும்.`,
                    `Moon is in the 8th from ${extras.chandrashtamamTa} today — avoid major decisions.`
                  )}
                </Text>
              </View>
            </SheetCard>

            <SheetCard emoji="⭐" title={t('உங்கள் தாரா பலம்', 'Your Tarabala')}>
              <View style={{ gap: 8 }}>
                <View style={styles.pillRow}>
                  <View style={[styles.pill, { backgroundColor: tara.auspicious ? theme.greenSoft : tara.natureEn === 'Avoid' ? theme.roseSoft : theme.amberSoft }]}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: tara.auspicious ? theme.green : tara.natureEn === 'Avoid' ? theme.rose : theme.amber }}>
                      {lang === 'ta' ? tara.nameTa.split(' ')[0] : tara.nameEn.split(' ')[0]}
                    </Text>
                  </View>
                  {chandraAlert ? (
                    <View style={[styles.pill, { backgroundColor: theme.roseSoft }]}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: theme.rose }}>{t('சந்திராஷ்டமம்', 'Chandrashtamam')}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.sText, { color: theme.textMuted }]}>
                  {chandraAlert
                    ? t('இன்று உங்கள் ராசிக்கு சந்திராஷ்டமம் — முக்கிய முடிவுகளைத் தவிர்க்கவும்.', 'Chandrashtamam for your rasi — avoid major decisions.')
                    : lang === 'ta'
                      ? tara.descriptionTa
                      : tara.descriptionEn}
                </Text>
              </View>
            </SheetCard>

            {meta || holidays.length > 0 || extras.tamilDay === 1 ? (
              <SheetCard emoji="🪔" title={t('நிகழ்வுகள் & விழாக்கள்', 'Events & festivals')}>
                <View style={{ gap: 10 }}>
                  {meta ? (
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.kvValue, { color: meta.fixedColor }]}>
                        {VRATAM_EMOJI[extras.vratamType as VratamType]} {t(meta.nameTa, meta.nameEn)} · {t(meta.deityTa, meta.deityEn)}
                      </Text>
                      <Text style={[styles.sText, { color: theme.textMuted }]}>{t(meta.procTa, meta.procEn)}</Text>
                    </View>
                  ) : null}
                  {holidays.map((h) => (
                    <Text key={h.name} style={[styles.kvValue, { color: theme.textPrimary }]}>
                      🪔 {holidayName(h)}
                      <Text style={{ color: theme.textMuted, fontWeight: '500' }}>
                        {'  '}({h.kind === 'public' ? t('அரசு விடுமுறை', 'Public holiday') : t('அனுசரிப்பு', 'Observance')})
                      </Text>
                    </Text>
                  ))}
                  {extras.tamilDay === 1 ? (
                    <Text style={[styles.kvValue, { color: theme.textPrimary }]}>
                      ☀️ {t('தமிழ் மாதப் பிறப்பு', 'Tamil month begins')} · {extras.tamilMonthTa}
                    </Text>
                  ) : null}
                </View>
              </SheetCard>
            ) : null}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shubhaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shubhaIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { height: '92%', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  grabArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  grabber: { width: 44, height: 5, borderRadius: 3 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetDate: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  sheetSub: { fontSize: 14, fontWeight: '500', marginTop: 2 },
  sheetClose: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  sCard: { borderRadius: 24, padding: 18, gap: 16, borderWidth: StyleSheet.hairlineWidth },
  inlineCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  compass: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sCardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emojiBubble: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  emojiHead: { fontSize: 18 },
  sCardTitle: { fontSize: 18, fontWeight: '800' },
  kvLabel: { fontSize: 13, fontWeight: '700' },
  kvValue: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
  sText: { fontSize: 13.5, lineHeight: 21 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  timeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  timeDot: { width: 14, height: 14, borderRadius: 7 },
  timeLabel: { fontSize: 15, fontWeight: '500', flex: 1 },
  timeVal: { fontSize: 15, fontWeight: '800' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
});
