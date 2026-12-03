import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Info,
  MapPin,
  Moon,
  Navigation,
  ShieldAlert,
  Sparkles,
  SunMedium,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';

const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DetailInfo {
  title: string;
  value: string;
  explain: string;
}

export default function TamilCalendarScreen() {
  const { lang, theme, t, activeInput } = useVinnoli();
  const insets = useSafeAreaInsets();

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [detail, setDetail] = useState<DetailInfo | null>(null);

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({
      day: number;
      dateStr: string;
      tamilDay: number;
      tamilMonthTa: string;
      vratamType?: string;
      vratamTa?: string;
    } | null)[] = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const extras = getTamilCalendarExtras(dateStr, activeInput.lat, activeInput.lng, activeInput.timezone);
      cells.push({
        day: d,
        dateStr,
        tamilDay: extras.tamilDay,
        tamilMonthTa: extras.tamilMonthTa,
        vratamType: extras.vratamType,
        vratamTa: extras.vratamTa,
      });
    }
    return cells;
  }, [year, month, activeInput.lat, activeInput.lng, activeInput.timezone]);

  const selectedPanchangam = useMemo(
    () => computePanchangam(selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone),
    [selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const selectedExtras = useMemo(
    () => getTamilCalendarExtras(selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone),
    [selectedDate, activeInput.lat, activeInput.lng, activeInput.timezone]
  );

  const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstTamilMonth = monthCells.find((c) => c !== null)?.tamilMonthTa || '';
  const lastTamilMonth = [...monthCells].reverse().find((c) => c !== null)?.tamilMonthTa || '';
  const tamilMonthSpan = firstTamilMonth === lastTamilMonth ? firstTamilMonth : `${firstTamilMonth} – ${lastTamilMonth}`;

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
  };

  const goodSlots = selectedPanchangam.gowriNallaNeram.filter((s) => s.quality === 'good').slice(0, 2);

  // Expressive icon-badged rows with Tamil-first formatting
  const rows = [
    {
      icon: Moon,
      iconColor: theme.accentBlue,
      label: t('திதி · பிறை', 'Thithi · Paksha'),
      val: `${selectedPanchangam.tithi.ta} (${selectedPanchangam.tithi.pakshaTa})`,
      explain: t(
        'சூரியனுக்கும் சந்திரனுக்கும் இடையிலான கோண தூரம் திதி எனப்படும். சுப காரியங்களுக்கு வளர்பிறை திதிகள் சிறப்பானவை.',
        'Lunar day computed from Sun-Moon separation. Waxing (Shukla) tithis are favored for new initiatives.'
      ),
    },
    {
      icon: Sparkles,
      iconColor: theme.indigo,
      label: t('நட்சத்திரம்', 'Natchathiram'),
      val: `${selectedPanchangam.nakshatra.ta} (${selectedPanchangam.nakshatra.en})`,
      explain: t(
        'இன்றைய சந்திரன் சஞ்சரிக்கும் நட்சத்திரம். உங்கள் ஜென்ம நட்சத்திரத்துடன் தாரா பலம் ஒப்பிட்டு சுப காரியங்களைத் திட்டமிடலாம்.',
        'The lunar mansion occupied by the Moon today. Compare against your Janma Nakshatra for daily Tarabala.'
      ),
    },
    {
      icon: SunMedium,
      iconColor: theme.amber,
      label: t('யோகம்', 'Yogam'),
      val: selectedPanchangam.yoga.ta,
      explain: t(
        'சூரியன் மற்றும் சந்திரனின் கூட்டு இயக்கத்தால் உருவாகும் நித்ய யோகம்.',
        'Nitya Yoga derived from combined Sun and Moon longitudes.'
      ),
    },
    {
      icon: Compass,
      iconColor: theme.textMuted,
      label: t('கரணம்', 'Karanam'),
      val: selectedPanchangam.karana.ta,
      explain: t(
        'திதியின் பாதிப் பகுதி கரணம் எனப்படும்; அன்றாட செயல்களின் வேகத்தைக் குறிக்கும்.',
        'Half of a Thithi; governs practical momentum for daily tasks.'
      ),
    },
    {
      icon: ShieldAlert,
      iconColor: theme.amber,
      label: t('சந்திராஷ்டமம்', 'Chandrashtamam'),
      val: `${selectedExtras.chandrashtamamTa} ராசி`,
      explain: t(
        `இன்று ${selectedExtras.chandrashtamamTa} ராசிக்காரர்களுக்கு சந்திரன் 8-ம் வீட்டில் சஞ்சரிக்கிறார். முக்கிய முடிவுகள் மற்றும் புதிய ஒப்பந்தங்களைத் தவிர்க்கவும்.`,
        `Moon transits 8th house from ${selectedExtras.chandrashtamamTa}. Avoid major launches and stay calm.`
      ),
    },
    {
      icon: Navigation,
      iconColor: theme.textMuted,
      label: t('சூலம் · பரிகாரம்', 'Soolam · Pariharam'),
      val: `${selectedExtras.soolamTa} · ${selectedExtras.pariharamTa}`,
      explain: t(
        `${selectedExtras.soolamTa} திசை நோக்கிப் பயணம் செய்யும் முன் ${selectedExtras.pariharamTa} உட்கொண்டு புறப்படுவது மரபு.`,
        `Directional caution toward ${selectedExtras.soolamTa}; mitigated by ${selectedExtras.pariharamTa}.`
      ),
    },
    {
      icon: Sunrise,
      iconColor: theme.amber,
      label: t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset'),
      val: `${selectedPanchangam.sunrise} / ${selectedPanchangam.sunset}`,
      explain: t(
        'உங்கள் ஊரின் துல்லிய சூரிய உதயம் மற்றும் அஸ்தமன நேரங்கள்.',
        'Exact local Sunrise and Sunset used to compute daily Muhurtas.'
      ),
    },
    {
      icon: CheckCircle2,
      iconColor: theme.green,
      label: t('நல்ல நேரம் (கௌரி)', 'Good Time (Gowri)'),
      val: goodSlots.map((s) => `${s.startTime}–${s.endTime}`).join(', '),
      explain: t(
        'கௌரி பஞ்சாங்கத்தின் அடிப்படையில் சுப காரியங்கள் தொடங்க உகந்த நேரம்.',
        'Auspicious daytime Gowri Panchangam windows for starting important tasks.'
      ),
    },
    {
      icon: Ban,
      iconColor: theme.rose,
      label: t('ராகு காலம்', 'Rahu Kalam'),
      val: `${selectedPanchangam.rahuKalam.start} – ${selectedPanchangam.rahuKalam.end}`,
      explain: t(
        'புதிய சுப காரியங்களைத் தொடங்கத் தவிர்க்க வேண்டிய நேரம்.',
        'Daily inauspicious window traditionally avoided for new ventures.'
      ),
    },
    {
      icon: AlertCircle,
      iconColor: theme.amber,
      label: t('எமகண்டம் · குளிகை', 'Yamagandam · Kuligai'),
      val: `${selectedPanchangam.yamagandam.start} · ${selectedPanchangam.kuligai.start}`,
      explain: t(
        'எமகண்டம் தவிர்க்கப்படும்; குளிகை காலத்தில் செய்யும் செயல்கள் தொடர்ந்து வளரும்.',
        'Yamagandam is avoided for new starts; actions in Kuligai grow steadily.'
      ),
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.largeTitle, { color: theme.textPrimary }]}>
          {t('தமிழ் மாத நாட்காட்டி', 'Tamil Calendar')}
        </Text>

        {/* Chosen Location Pill */}
        <View style={[styles.locPill, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <MapPin size={14} color={theme.accentBlue} />
          <Text style={[styles.locText, { color: theme.textPrimary }]} numberOfLines={1}>
            {activeInput.place}
          </Text>
        </View>

        {/* Month Switcher */}
        <View style={[styles.monthHeader, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.navBtn}>
            <ChevronLeft size={20} color={theme.accentBlue} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={[styles.monthTitle, { color: theme.textPrimary }]}>{monthTitle}</Text>
            <Text style={[styles.tamilSpan, { color: theme.accentBlue }]}>{tamilMonthSpan}</Text>
          </View>
          <Pressable onPress={() => shiftMonth(1)} style={styles.navBtn}>
            <ChevronRight size={20} color={theme.accentBlue} />
          </Pressable>
        </View>

        {/* Modern Apple-Style Monthly Calendar Grid */}
        <View style={[styles.gridCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={styles.weekRow}>
            {(lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN).map((wd, i) => (
              <Text key={wd} style={[styles.weekLabel, { color: i === 0 ? theme.rose : theme.textMuted }]}>
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.daysWrap}>
            {monthCells.map((cell, idx) => {
              if (!cell) return <View key={`empty-${idx}`} style={styles.dayCell} />;
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayStr;
              const hasVratam = Boolean(cell.vratamType);

              return (
                <Pressable
                  key={cell.dateStr}
                  onPress={() => setSelectedDate(cell.dateStr)}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: isSelected ? theme.accentBlue : isToday ? theme.bgSubtle : 'transparent',
                      borderColor: isSelected
                        ? theme.accentBlue
                        : isToday
                          ? theme.accentBlue
                          : 'transparent',
                      borderWidth: isSelected || isToday ? 1 : 0,
                    },
                  ]}
                >
                  <Text style={[styles.gregDay, { color: isSelected ? '#FFF' : theme.textPrimary }]}>
                    {cell.day}
                  </Text>
                  <Text style={[styles.tamDay, { color: isSelected ? '#DCEAFE' : theme.textMuted }]}>
                    {cell.tamilDay}
                  </Text>
                  {hasVratam ? (
                    <View
                      style={[
                        styles.vratamDot,
                        { backgroundColor: isSelected ? '#FFF' : theme.accentBlue },
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Selected Day Tamil Hero Summary Card */}
        <View style={[styles.dayHeroCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <View style={styles.dayHeroTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dayHeroEyebrow, { color: theme.accentBlue }]}>
                {selectedExtras.tamilMonthTa} {selectedExtras.tamilDay} · {selectedPanchangam.vara.ta}
              </Text>
              <Text style={[styles.dayHeroTitle, { color: theme.textPrimary }]}>
                {selectedPanchangam.tithi.ta} · {selectedPanchangam.nakshatra.ta}
              </Text>
            </View>
            {selectedExtras.vratamTa ? (
              <View style={[styles.vratamBadge, { backgroundColor: theme.accentBlueSoft }]}>
                <Text style={[styles.vratamBadgeText, { color: theme.accentBlue }]}>
                  {selectedExtras.vratamTa}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.sunMiniRow}>
            <View style={styles.sunMiniItem}>
              <Sunrise size={13} color={theme.amber} />
              <Text style={[styles.sunMiniText, { color: theme.textMuted }]}>{selectedPanchangam.sunrise}</Text>
            </View>
            <View style={styles.sunMiniItem}>
              <Sunset size={13} color={theme.indigo} />
              <Text style={[styles.sunMiniText, { color: theme.textMuted }]}>{selectedPanchangam.sunset}</Text>
            </View>
            <View style={styles.sunMiniItem}>
              <Clock size={13} color={theme.green} />
              <Text style={[styles.sunMiniText, { color: theme.green }]}>
                {goodSlots[0] ? `${goodSlots[0].startTime}` : '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Detailed Tamil Almanac Rows with Rounded Icon Badges */}
        <View style={[styles.sheetCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          {rows.map((row, idx) => {
            const Icon = row.icon;
            const isLast = idx === rows.length - 1;
            return (
              <Pressable
                key={row.label}
                onPress={() => setDetail({ title: row.label, value: row.val, explain: row.explain })}
                style={({ pressed }) => [
                  styles.iosRow,
                  {
                    borderBottomWidth: isLast ? 0 : 0.5,
                    borderBottomColor: theme.border,
                    backgroundColor: pressed ? theme.bgSubtle : 'transparent',
                  },
                ]}
              >
                <View style={styles.iosRowLeft}>
                  <View style={[styles.rowIconBadge, { backgroundColor: theme.bgSubtle }]}>
                    <Icon size={15} color={row.iconColor} strokeWidth={2.1} />
                  </View>
                  <Text style={[styles.iosRowLabel, { color: theme.textMuted }]}>{row.label}</Text>
                </View>
                <View style={styles.iosRowRight}>
                  <Text style={[styles.iosRowVal, { color: theme.textPrimary }]} numberOfLines={1}>
                    {row.val}
                  </Text>
                  <Info size={13} color={theme.textMuted} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Tap-to-View Detail Modal */}
      <Modal visible={Boolean(detail)} transparent animationType="fade" onRequestClose={() => setDetail(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setDetail(null)}>
          <View style={[styles.modalCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>{detail?.title}</Text>
              <Pressable onPress={() => setDetail(null)}>
                <X size={18} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.modalVal, { color: theme.accentBlue }]}>{detail?.value}</Text>
            <Text style={[styles.modalExplain, { color: theme.textMuted }]}>{detail?.explain}</Text>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 12, paddingBottom: 100 },
  largeTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 0.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  locText: { fontSize: 13, fontWeight: '600', flex: 1 },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 0.5,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  navBtn: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  tamilSpan: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  gridCard: { borderRadius: 20, borderWidth: 0.5, padding: 10 },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '700' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%',
    aspectRatio: 0.92,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  gregDay: { fontSize: 14, fontWeight: '700' },
  tamDay: { fontSize: 9, fontWeight: '600' },
  vratamDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  dayHeroCard: { borderRadius: 18, borderWidth: 0.5, padding: 14, gap: 10 },
  dayHeroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  dayHeroEyebrow: { fontSize: 12, fontWeight: '700' },
  dayHeroTitle: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  vratamBadge: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  vratamBadgeText: { fontSize: 11, fontWeight: '700' },
  sunMiniRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  sunMiniItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sunMiniText: { fontSize: 11, fontWeight: '600' },
  sheetCard: { borderRadius: 18, borderWidth: 0.5, overflow: 'hidden' },
  iosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  iosRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rowIconBadge: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  iosRowLabel: { fontSize: 12, fontWeight: '600' },
  iosRowRight: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '52%' },
  iosRowVal: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 0.5, padding: 18, gap: 10 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '700' },
  modalVal: { fontSize: 15, fontWeight: '700' },
  modalExplain: { fontSize: 13, lineHeight: 19 },
});
