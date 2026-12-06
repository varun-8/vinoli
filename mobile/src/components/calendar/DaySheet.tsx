import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, PanResponder, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Moon,
  Share2,
  Sparkles,
  SunMedium,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { Reveal } from '../ui';
import { SkyCardBackground, skyColors } from '../jathagam/SkyCardBackground';
import { DayData, VratamType } from './meta';
import { CalIcon, CalIconName, ICON, VRATAM_ICON } from './CalIcon';
import { SHUBHA_ACTIVITIES, useRatingMeta } from './ShubhaMuhurtham';
import { findMuhurthamDays, MUHURTHAM_RULES } from '../../vedic/muhurtham';
import { dayShareText } from '../../vedic/shareToday';

function SheetCard({ icon, tone, title, children }: { icon: CalIconName; tone?: string; title: string; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.sCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.sCardHead}>
        <View style={[styles.emojiBubble, { backgroundColor: (tone ?? theme.accentBlue) + '1F' }]}>
          <CalIcon name={icon} size={19} color={tone ?? theme.accentBlue} />
        </View>
        <Text style={[styles.sCardTitle, { color: theme.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

/** Reveals its children one after another (fade + slide up) every time it mounts. */
function Staggered({ children }: { children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  return (
    <View style={{ gap: 12 }}>
      {items.map((c, i) => (
        <Reveal key={i} delay={Math.min(i, 8) * 55} distance={16} duration={340}>
          {c}
        </Reveal>
      ))}
    </View>
  );
}

/** Compact labelled tile used in 2-up grids. */
function Tile({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon?: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.tile, { backgroundColor: theme.bgSubtle }]}>
      <View style={styles.tileHead}>
        {icon}
        <Text style={[styles.tileLabel, { color: theme.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[styles.tileValue, { color: theme.textPrimary }]} numberOfLines={2}>
        {value}
      </Text>
      {sub ? (
        <Text style={[styles.tileSub, { color: theme.textMuted }]} numberOfLines={2}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

/** Rows separated by hairlines instead of loose gaps. */
function Rows({ children }: { children: React.ReactNode }) {
  const { theme } = useVinnoli();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View>
      {items.map((c, i) => (
        <View key={i} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border } : undefined}>
          {c}
        </View>
      ))}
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
export function DaySheet({ visible, onClose, day, onShift }: { visible: boolean; onClose: () => void; day: DayData; onShift?: (delta: number) => void }) {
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
      Animated.spring(sheetY, { toValue: 0, friction: 11, tension: 60, useNativeDriver: true }).start();
    }
  }, [visible, sheetY]);

  const close = () => {
    Animated.timing(sheetY, { toValue: 900, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => closeRef.current());
  };
  const backdropOpacity = sheetY.interpolate({ inputRange: [0, 900], outputRange: [1, 0], extrapolate: 'clamp' });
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
  const monShort = new Date(dateStr + 'T00:00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { month: 'short' });
  const yearName = lang === 'ta' ? extras.tamilYearTa : extras.tamilYearEn;
  const holidayName = (h: { name: string; nameTa?: string }) => (lang === 'ta' && h.nameTa ? h.nameTa : h.name);
  const gowriDayGood = p.gowriNallaNeram.filter((s) => s.quality === 'good');
  const gowriNightGood = p.gowriNight.filter((s) => s.quality === 'good');
  const endLine = (e: { until: string; nextTa: string; nextEn: string }) =>
    `${t('வரை', 'Until')} ${e.until.toUpperCase()} → ${lang === 'ta' ? e.nextTa : e.nextEn}`;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)', opacity: backdropOpacity }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t('மூடு', 'Close')} />
        <Animated.View style={[styles.sheet, { backgroundColor: theme.bgCanvas, transform: [{ translateY: sheetY }] }]}>
          <View {...pan.panHandlers}>
            <View style={styles.grabArea}>
              <View style={[styles.grabber, { backgroundColor: theme.border }]} />
            </View>
            <LinearGradient colors={skyColors(p.vara.lord)} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.sheetHead}>
              <SkyCardBackground planet={p.vara.lord} />
              <View style={styles.headTop}>
                <Pressable onPress={() => onShift?.(-1)} hitSlop={10} style={styles.headBtn} accessibilityRole="button" accessibilityLabel={t('முந்தைய நாள்', 'Previous day')}>
                  <ChevronLeft size={20} color="#FFF" />
                </Pressable>
                <Pressable onPress={() => onShift?.(1)} hitSlop={10} style={styles.headBtn} accessibilityRole="button" accessibilityLabel={t('அடுத்த நாள்', 'Next day')}>
                  <ChevronRight size={20} color="#FFF" />
                </Pressable>
                <View style={{ flex: 1 }} />
                <Pressable
                  onPress={() =>
                    Share.share({
                      message: dayShareText(p, extras, {
                        lang,
                        place: location.label,
                        special: meta ? (lang === 'ta' ? meta.nameTa : meta.nameEn) : holidays[0] ? (lang === 'ta' ? holidays[0].nameTa ?? holidays[0].name : holidays[0].name) : undefined,
                      }),
                    }).catch(() => {})
                  }
                  hitSlop={10}
                  style={styles.headBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('இந்த நாளைப் பகிர்', 'Share this day')}
                >
                  <Share2 size={18} color="#FFF" />
                </Pressable>
                <Pressable onPress={close} hitSlop={14} style={styles.headBtn} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
                  <X size={20} color="#FFF" />
                </Pressable>
              </View>
              <Reveal key={dateStr} distance={8} duration={260}>
                <View style={styles.headMain}>
                  <Text style={styles.sheetDate}>{dayNum}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetMon}>
                      {monShort} · {lang === 'ta' ? p.vara.ta : p.vara.en}
                    </Text>
                    <Text style={styles.sheetSub} numberOfLines={1}>
                      {lang === 'ta' ? extras.tamilMonthTa : extras.tamilMonthEn} {extras.tamilDay} · {yearName}
                    </Text>
                  </View>
                </View>
                {meta || holidays.length || extras.tamilDay === 1 ? (
                  <View style={styles.headChips}>
                    {meta ? (
                      <View style={styles.headChip}>
                        <CalIcon name={VRATAM_ICON[extras.vratamType as VratamType]} size={14} color="#FFF" />
                        <Text style={styles.headChipTxt}>{t(meta.nameTa, meta.nameEn)}</Text>
                      </View>
                    ) : null}
                    {holidays.map((h) => (
                      <View key={h.name} style={styles.headChip}>
                        <CalIcon name={ICON.festival} size={14} color="#FFF" />
                        <Text style={styles.headChipTxt} numberOfLines={1}>
                          {holidayName(h)}
                        </Text>
                      </View>
                    ))}
                    {extras.tamilDay === 1 ? (
                      <View style={styles.headChip}>
                        <CalIcon name={ICON.monthStart} size={14} color="#FFF" />
                        <Text style={styles.headChipTxt}>{t('மாதப் பிறப்பு', 'Month begins')}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </Reveal>
            </LinearGradient>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
            showsVerticalScrollIndicator={false}
          >
            <Staggered key={dateStr}>
            {shubha.length ? (
              <SheetCard icon={ICON.muhurtham} tone={theme.gold} title={t('சுப முகூர்த்தம்', 'Shubha Muhurtham')}>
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

            <SheetCard icon={ICON.tamil} tone={theme.gold} title={t('தமிழ் நாள்காட்டி', 'Tamil calendar')}>
              <View style={{ gap: 10 }}>
                <View style={styles.grid2}>
                  <Tile label={t('தமிழ் தேதி', 'Tamil date')} value={`${lang === 'ta' ? extras.tamilMonthTa : extras.tamilMonthEn} ${extras.tamilDay}`} sub={lang === 'ta' ? p.vara.ta : p.vara.en} />
                  <Tile label={t('வருடம்', 'Samvatsara')} value={yearName} sub={t('60 ஆண்டு சுழற்சி', '60-year cycle')} />
                  <Tile label={t('ருது', 'Ritu')} value={lang === 'ta' ? extras.rituTa : extras.rituEn} sub={lang === 'ta' ? extras.ayanaTa : extras.ayanaEn} />
                  <Tile label={t('சந்திரன் ராசி', 'Moon in')} value={lang === 'ta' ? dt.moonRasi.ta : dt.moonRasi.en} />
                </View>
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

            <SheetCard icon={ICON.panchangam} tone={theme.accentBlue} title={t('பஞ்சாங்கம்', 'Panchangam')}>
              <View style={styles.grid2}>
                <Tile label={t('திதி', 'Tithi')} value={lang === 'ta' ? p.tithi.ta : p.tithi.en} sub={`${lang === 'ta' ? p.tithi.pakshaTa : p.tithi.pakshaEn} · ${endLine(dt.tithiEnd)}`} />
                <Tile label={t('நட்சத்திரம்', 'Nakshatra')} value={lang === 'ta' ? p.nakshatra.ta : p.nakshatra.en} sub={endLine(dt.nakshatraEnd)} />
                <Tile label={t('யோகம்', 'Yogam')} value={lang === 'ta' ? p.yoga.ta : p.yoga.en} sub={endLine(dt.yogaEnd)} />
                <Tile label={t('கரணம்', 'Karanam')} value={lang === 'ta' ? p.karana.ta : p.karana.en} sub={endLine(dt.karanaEnd)} />
              </View>
            </SheetCard>

            <SheetCard icon={ICON.sunMoon} tone={theme.amber} title={t('சூரியன் & சந்திரன்', 'Sun & Moon')}>
              <View style={{ gap: 10 }}>
                <View style={styles.grid2}>
                  <Tile icon={<Sunrise size={14} color={theme.amber} />} label={t('சூரிய உதயம்', 'Sunrise')} value={p.sunrise.toUpperCase()} />
                  <Tile icon={<Sunset size={14} color={theme.rose} />} label={t('சூரிய அஸ்தமனம்', 'Sunset')} value={dt.sunset.toUpperCase()} />
                  <Tile icon={<Moon size={14} color={theme.indigo} />} label={t('சந்திர உதயம்', 'Moonrise')} value={dt.moonrise?.toUpperCase() ?? '—'} />
                  <Tile icon={<Moon size={14} color={theme.textMuted} />} label={t('சந்திர அஸ்தமனம்', 'Moonset')} value={dt.moonset?.toUpperCase() ?? '—'} />
                </View>
                <Text style={[styles.sText, { color: theme.textMuted }]}>
                  {t('பகல் நேரம்', 'Day length')}: <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{dt.dayLength}</Text>
                </Text>
              </View>
            </SheetCard>

            <SheetCard icon={ICON.avoid} tone={theme.rose} title={t('அசுப நேரங்கள்', 'Inauspicious times')}>
              <Rows>
                <TimeRow dot={theme.rose} label={t('ராகு காலம்', 'Rahu Kalam')} time={rng({ startTime: p.rahuKalam.start, endTime: p.rahuKalam.end })} />
                <TimeRow dot={theme.amber} label={t('எமகண்டம்', 'Yamagandam')} time={rng({ startTime: p.yamagandam.start, endTime: p.yamagandam.end })} />
                <TimeRow dot={theme.indigo} label={t('குளிகை காலம்', 'Kuligai')} time={rng({ startTime: p.kuligai.start, endTime: p.kuligai.end })} />
              </Rows>
            </SheetCard>

            <SheetCard icon={ICON.good} tone={theme.green} title={t('சுப நேரங்கள்', 'Auspicious times')}>
              <Rows>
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
              </Rows>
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

            <SheetCard icon={ICON.chandrashtamam} tone={theme.rose} title={t('சந்திராஷ்டமம்', 'Chandrashtamam')}>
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

            <SheetCard icon={ICON.tara} tone={theme.indigo} title={t('உங்கள் தாரா பலம்', 'Your Tarabala')}>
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
              <SheetCard icon={ICON.events} tone={theme.amber} title={t('நிகழ்வுகள் & விழாக்கள்', 'Events & festivals')}>
                <View style={{ gap: 10 }}>
                  {meta ? (
                    <View style={{ gap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <CalIcon name={VRATAM_ICON[extras.vratamType as VratamType]} size={20} color={meta.fixedColor} />
                        <Text style={[styles.kvValue, { color: meta.fixedColor, flexShrink: 1 }]}>
                          {t(meta.nameTa, meta.nameEn)} · {t(meta.deityTa, meta.deityEn)}
                        </Text>
                      </View>
                      <Text style={[styles.sText, { color: theme.textMuted }]}>{t(meta.procTa, meta.procEn)}</Text>
                    </View>
                  ) : null}
                  {holidays.map((h) => (
                    <View key={h.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <CalIcon name={ICON.festival} size={18} color={theme.amber} />
                      <Text style={[styles.kvValue, { color: theme.textPrimary, flexShrink: 1 }]}>
                        {holidayName(h)}
                        <Text style={{ color: theme.textMuted, fontWeight: '500' }}>
                          {'  '}({h.kind === 'public' ? t('அரசு விடுமுறை', 'Public holiday') : t('அனுசரிப்பு', 'Observance')})
                        </Text>
                      </Text>
                    </View>
                  ))}
                  {extras.tamilDay === 1 ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <CalIcon name={ICON.monthStart} size={18} color={theme.gold} />
                      <Text style={[styles.kvValue, { color: theme.textPrimary, flexShrink: 1 }]}>
                        {t('தமிழ் மாதப் பிறப்பு', 'Tamil month begins')} · {extras.tamilMonthTa}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </SheetCard>
            ) : null}
            </Staggered>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shubhaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shubhaIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: '92%', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  grabArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  grabber: { width: 44, height: 5, borderRadius: 3 },
  sheetHead: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 18, gap: 8, overflow: 'hidden' },
  headTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headMain: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sheetDate: { color: '#FFF', fontSize: 56, fontWeight: '800', letterSpacing: -1.5, lineHeight: 62 },
  sheetMon: { color: '#FFF', fontSize: 19, fontWeight: '800' },
  sheetSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '600', marginTop: 2 },
  headChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  headChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  headChipTxt: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  sCard: { borderRadius: 22, padding: 14, gap: 12, borderWidth: StyleSheet.hairlineWidth },
  inlineCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  compass: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sCardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emojiBubble: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  sCardTitle: { fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  kvLabel: { fontSize: 13, fontWeight: '700' },
  kvValue: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  sText: { fontSize: 13, lineHeight: 19 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 10 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.6%', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, gap: 3 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tileLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  tileValue: { fontSize: 15, fontWeight: '800', lineHeight: 20 },
  tileSub: { fontSize: 11, lineHeight: 15, fontWeight: '500' },
  timeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  timeDot: { width: 14, height: 14, borderRadius: 7 },
  timeLabel: { fontSize: 14, fontWeight: '500', flex: 1 },
  timeVal: { fontSize: 14, fontWeight: '800' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
});
