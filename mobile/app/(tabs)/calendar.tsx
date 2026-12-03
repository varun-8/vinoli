import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertCircle,
  Ban,
  Flame,
  Flower2,
  Leaf,
  MoonStar,
  Sword,
  Star,
  ChevronDown,
  CalendarCheck,
  CalendarDays,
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
import { computeTarabala } from '../../src/vedic/findings';
import { Holiday, holidaysByDate, loadIndiaHolidays } from '../../src/services/holidays';
import { Card, PressScale, Reveal, ScreenTitle, SectionLabel } from '../../src/components/ui';

type VratamType = 'purnima' | 'amavasya' | 'ekadashi' | 'pradosham' | 'shashthi' | 'chaturthi';

interface VratamMeta {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  color: (th: { amber: string; indigo: string; green: string; rose: string; accentBlue: string }) => string;
  fixedColor: string;
  nameTa: string;
  nameEn: string;
  deityTa: string;
  deityEn: string;
  procTa: string;
  procEn: string;
}

// Tamil observances: icon + traditional procedure for each vratam type
const VRATAM_META: Record<VratamType, VratamMeta> = {
  purnima: {
    icon: Moon, color: (th) => th.amber, fixedColor: '#E8A317',
    nameTa: 'பௌர்ணமி', nameEn: 'Pournami',
    deityTa: 'அம்மன் · சத்யநாராயண பூஜை', deityEn: 'Amman · Sathyanarayana Pooja',
    procTa: 'கிரிவலம், அம்மன் வழிபாடு, சத்யநாராயண பூஜை மற்றும் தானம் செய்ய உகந்த நாள்.',
    procEn: 'Auspicious for Girivalam, Amman worship, Sathyanarayana Pooja and charity.',
  },
  amavasya: {
    icon: MoonStar, color: (th) => th.indigo, fixedColor: '#5856D6',
    nameTa: 'அமாவாசை', nameEn: 'Amavasai',
    deityTa: 'முன்னோர் வழிபாடு', deityEn: 'Ancestor rites',
    procTa: 'முன்னோர்களுக்குத் தர்ப்பணம், எள்ளும் நீரும் இறைத்தல், அன்னதானம். சுப காரியங்கள் தவிர்க்கவும்.',
    procEn: 'Tharpanam with sesame & water for ancestors, food charity. Avoid new auspicious starts.',
  },
  ekadashi: {
    icon: Leaf, color: (th) => th.green, fixedColor: '#2FA84F',
    nameTa: 'ஏகாதசி', nameEn: 'Ekadasi',
    deityTa: 'பெருமாள் · துளசி', deityEn: 'Perumal · Tulasi',
    procTa: 'உபவாசம் இருந்து பெருமாளை வழிபடவும்; அரிசி உணவு தவிர்த்து மறுநாள் துவாதசி அதிகாலை பாரணை.',
    procEn: 'Fast and worship Perumal; avoid rice and break the fast early next morning (Dwadasi parana).',
  },
  pradosham: {
    icon: Flame, color: (th) => th.accentBlue, fixedColor: '#7C5CE6',
    nameTa: 'பிரதோஷம்', nameEn: 'Pradosham',
    deityTa: 'சிவன் · நந்தி', deityEn: 'Shiva · Nandi',
    procTa: 'மாலை சுமார் 4:30–6:00 மணிக்கு சிவன் கோவிலில் நந்தி அபிஷேகம், தீபாராதனை தரிசனம்.',
    procEn: 'Visit a Shiva temple around 4:30–6:00 pm for Nandi abhishekam and deeparadhana.',
  },
  shashthi: {
    icon: Sword, color: (th) => th.rose, fixedColor: '#E0405A',
    nameTa: 'சஷ்டி', nameEn: 'Sashti',
    deityTa: 'முருகன் · வேல்', deityEn: 'Murugan · Vel',
    procTa: 'முருகப்பெருமானுக்கு விரதம்; கந்த சஷ்டி கவசம் பாராயணம், முருகன் கோவில் தரிசனம்.',
    procEn: 'Fast for Lord Murugan; recite Kanda Sashti Kavasam and visit a Murugan temple.',
  },
  chaturthi: {
    icon: Flower2, color: (th) => th.amber, fixedColor: '#F07A1A',
    nameTa: 'சங்கடஹர சதுர்த்தி', nameEn: 'Sankatahara Chaturthi',
    deityTa: 'விநாயகர்', deityEn: 'Lord Ganesha',
    procTa: 'விநாயகருக்கு அருகம்புல் அர்ச்சனை; சந்திர உதயம் பார்த்த பின் விரதம் முடிக்கவும்.',
    procEn: 'Offer arugampul to Ganesha; break the fast after sighting the moon.',
  },
};

const pad = (n: number) => String(n).padStart(2, '0');
const localDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const GREG_MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
const VRATAM_EMOJI: Record<VratamType, string> = {
  purnima: '🌕',
  amavasya: '🌑',
  ekadashi: '🪷',
  pradosham: '🔱',
  shashthi: '🦚',
  chaturthi: '🐘',
};
const WEEKDAYS_EN_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DetailInfo {
  title: string;
  value: string;
  explain: string;
}

export default function TamilCalendarScreen() {
  const { lang, theme, t, activeInput, dark, chart, location, openLocationPicker } = useVinnoli();
  const insets = useSafeAreaInsets();

  const now = new Date();
  const todayStr = localDateStr(now);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({
      day: number;
      dateStr: string;
      tamilDay: number;
      tamilMonthTa: string;
      tamilYearTa: string;
      tamilYearEn: string;
      chandraAlert: boolean;
      vratamType?: string;
      vratamTa?: string;
    } | null)[] = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
      const extras = getTamilCalendarExtras(dateStr, location.lat, location.lng, location.timezone);
      cells.push({
        day: d,
        dateStr,
        tamilDay: extras.tamilDay,
        tamilMonthTa: extras.tamilMonthTa,
        tamilYearTa: extras.tamilYearTa,
        tamilYearEn: extras.tamilYearEn,
        chandraAlert: extras.chandrashtamamRasiIdx === chart.moonSign.index,
        vratamType: extras.vratamType,
        vratamTa: extras.vratamTa,
      });
    }
    return cells;
  }, [year, month, location.lat, location.lng, location.timezone, chart.moonSign.index]);

  const selectedPanchangam = useMemo(
    () => computePanchangam(selectedDate, location.lat, location.lng, location.timezone),
    [selectedDate, location.lat, location.lng, location.timezone]
  );

  const selectedExtras = useMemo(
    () => getTamilCalendarExtras(selectedDate, location.lat, location.lng, location.timezone),
    [selectedDate, location.lat, location.lng, location.timezone]
  );

  const monthTitleEn = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const monthTitle =
    lang === 'ta'
      ? `${GREG_MONTHS_TA[month]} ${year}`
      : new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const monthVratams = monthCells.filter(
    (c): c is NonNullable<typeof c> => c !== null && Boolean(c.vratamType)
  );
  const presentTypes = Array.from(new Set(monthVratams.map((c) => c.vratamType as VratamType)));

  const firstTamilMonth = monthCells.find((c) => c !== null)?.tamilMonthTa || '';
  const lastTamilMonth = [...monthCells].reverse().find((c) => c !== null)?.tamilMonthTa || '';
  const tamilMonthSpan = firstTamilMonth === lastTamilMonth ? firstTamilMonth : `${firstTamilMonth} – ${lastTamilMonth}`;
  const firstCell = monthCells.find((c) => c !== null);
  const tamilYearLabel = firstCell
    ? lang === 'ta'
      ? `${firstCell.tamilYearTa} வருடம்`
      : `${firstCell.tamilYearEn} year`
    : '';

  // Personal overlay for the active chart: Tarabala for the selected day
  const selectedTara = computeTarabala(chart.nakshatra.index, selectedExtras.nakshatraIdx);
  const selectedChandraAlert = selectedExtras.chandrashtamamRasiIdx === chart.moonSign.index;

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`);
  };

  const goToday = () => {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
    setSelectedDate(todayStr);
  };
  const viewingToday = year === now.getFullYear() && month === now.getMonth() && selectedDate === todayStr;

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

  const selectedMeta = selectedExtras.vratamType ? VRATAM_META[selectedExtras.vratamType as VratamType] : null;

  const weekdays = lang === 'ta' ? WEEKDAYS_EN_FULL : WEEKDAYS_EN_FULL;

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    loadIndiaHolidays().then((h) => alive && setHolidays(h));
    return () => {
      alive = false;
    };
  }, []);
  const holidayMap = useMemo(() => holidaysByDate(holidays), [holidays]);
  const selectedHolidays = holidayMap[selectedDate] || [];
  const holidayName = (h: Holiday) => (lang === 'ta' && h.nameTa ? h.nameTa : h.name);

  const bottomPad = 64 + Math.max(insets.bottom, 12) + 28;
  const selDay = Number(selectedDate.slice(8));
  const selMonthLong = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' });
  const selMonthShort = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' });
  const selYearTa = lang === 'ta' ? selectedExtras.tamilYearTa : selectedExtras.tamilYearEn;
  const rng = (s: { startTime: string; endTime: string }) => `${s.startTime}–${s.endTime}`;
  const gowriDayGood = selectedPanchangam.gowriNallaNeram.filter((s) => s.quality === 'good');
  const gowriNightGood = selectedPanchangam.gowriNight.filter((s) => s.quality === 'good');

  const openDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSheetOpen(true);
  };

  // Slide-up sheet animation + swipe down to close
  const sheetY = useRef(new Animated.Value(900)).current;
  useEffect(() => {
    if (sheetOpen) {
      sheetY.setValue(900);
      Animated.spring(sheetY, { toValue: 0, friction: 10, tension: 70, useNativeDriver: true }).start();
    }
  }, [sheetOpen, sheetY]);
  const closeSheet = () => {
    Animated.timing(sheetY, { toValue: 900, duration: 220, useNativeDriver: true }).start(() => setSheetOpen(false));
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) sheetY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          Animated.timing(sheetY, { toValue: 900, duration: 200, useNativeDriver: true }).start(() => setSheetOpen(false));
        } else {
          Animated.spring(sheetY, { toValue: 0, friction: 9, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const SheetCard = ({
    icon: HeadIcon,
    iconColor,
    title,
    children,
  }: {
    icon: React.ComponentType<{ size?: number; color?: string }>;
    iconColor: string;
    title: string;
    children: React.ReactNode;
  }) => (
    <View style={[styles.sCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.sCardHead}>
        <HeadIcon size={20} color={iconColor} />
        <Text style={[styles.sCardTitle, { color: theme.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );

  const KV = ({ label, value }: { label: string; value: string }) => (
    <View style={{ gap: 2 }}>
      <Text style={[styles.kvLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.kvValue, { color: theme.textPrimary }]}>{value}</Text>
    </View>
  );

  const TimeRow = ({ dot, icon, label, time }: { dot?: string; icon?: React.ReactNode; label: string; time: string }) => (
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

  const tithiLine = `${selectedPanchangam.tithi.ta} (${selectedPanchangam.tithi.pakshaTa})`;
  const summaryRows: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value: string }[] = [
    { icon: Moon, label: t('திதி', 'Tithi'), value: tithiLine },
    { icon: Star, label: t('நட்சத்திரம்', 'Nakshatra'), value: selectedPanchangam.nakshatra.ta },
    { icon: Sparkles, label: t('யோகம்', 'Yogam'), value: selectedPanchangam.yoga.ta },
    { icon: Compass, label: t('கரணம்', 'Karanam'), value: selectedPanchangam.karana.ta },
    { icon: Sunrise, label: t('சூரியோதயம்', 'Sunrise'), value: selectedPanchangam.sunrise.toUpperCase() },
  ];
  const noteText = [
    selectedMeta ? t(selectedMeta.nameTa, selectedMeta.nameEn) : '',
    ...selectedHolidays.map(holidayName),
    selectedExtras.tamilDay === 1 ? t('மாதப் பிறப்பு', 'Tamil month begins') : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <Reveal delay={20}>
          <LinearGradient
            colors={theme.gradientHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headCard}
          >
            <Text pointerEvents="none" style={styles.headWatermark}>
              {monthCells.find((c) => c)?.tamilMonthTa.slice(0, 1) ?? ''}
            </Text>
            <View style={styles.headTop}>
              <Pressable onPress={openLocationPicker} style={styles.headLoc} hitSlop={6}>
                <MapPin size={12} color="#FFF" />
                <Text style={styles.headLocText} numberOfLines={1}>
                  {location.label.split(',')[0]}
                </Text>
                <ChevronDown size={12} color="#FFF" />
              </Pressable>
              <Pressable
                onPress={goToday}
                disabled={viewingToday}
                style={[styles.headToday, { opacity: viewingToday ? 0.55 : 1 }]}
              >
                <CalendarCheck size={13} color="#FFF" />
                <Text style={styles.headTodayText}>{t('இன்று', 'Today')}</Text>
              </Pressable>
            </View>

            <View style={styles.headMain}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={14} style={styles.headNav}>
                <ChevronLeft size={20} color="#FFF" />
              </Pressable>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={styles.headTamil} numberOfLines={1} adjustsFontSizeToFit>
                  {tamilMonthSpan.replace(' – ', ' · ')}
                </Text>
                <Text style={styles.headMonth}>{monthTitleEn}</Text>
                <Text style={styles.headYear}>{tamilYearLabel}</Text>
              </View>
              <Pressable onPress={() => shiftMonth(1)} hitSlop={14} style={styles.headNav}>
                <ChevronRight size={20} color="#FFF" />
              </Pressable>
            </View>
          </LinearGradient>
        </Reveal>

        {/* Weekday labels */}
        <View style={styles.weekRow}>
          {weekdays.map((wd, i) => (
            <Text key={wd} style={[styles.weekLabel, { color: i === 0 ? theme.rose : theme.textMuted }]}>
              {wd}
            </Text>
          ))}
        </View>

        {/* Tile grid */}
        <Reveal key={`${year}-${month}`} distance={8} duration={280}>
          <View style={styles.daysWrap}>
            {monthCells.map((cell, idx) => {
              if (!cell) return <View key={`empty-${idx}`} style={styles.dayCell} />;
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              const isSunday = idx % 7 === 0;
              const hol = holidayMap[cell.dateStr];
              const isPublic = hol?.some((h) => h.kind === 'public');
              const emoji = cell.vratamType
                ? VRATAM_EMOJI[cell.vratamType as VratamType]
                : cell.tamilDay === 1
                  ? '☀️'
                  : hol
                    ? '🪔'
                    : '';
              const numColor = isToday ? theme.accentBlue : isSunday || isPublic ? theme.rose : theme.textPrimary;
              return (
                <Pressable key={cell.dateStr} onPress={() => openDay(cell.dateStr)} style={styles.dayCell}>
                  <View
                    style={[
                      styles.tile,
                      { backgroundColor: theme.bgSurface },
                      isSelected && !isToday && { borderColor: theme.textMuted, borderWidth: 1 },
                      isToday && { borderColor: theme.accentBlue, borderWidth: 2 },
                    ]}
                  >
                    {emoji ? (
                      <>
                        <Text style={[styles.tileTopNum, { color: numColor }]}>{cell.day}</Text>
                        <Text style={styles.tileEmoji}>{emoji}</Text>
                        <Text style={[styles.tileTamil, { color: theme.textMuted }]}>{cell.tamilDay}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={[styles.tileBigNum, { color: numColor }]}>{cell.day}</Text>
                        <Text style={[styles.tileTamilCenter, { color: theme.textMuted }]}>{cell.tamilDay}</Text>
                      </>
                    )}
                    {cell.chandraAlert ? <View style={[styles.alertDot, { backgroundColor: theme.rose }]} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Reveal>

        {/* Selected day summary */}
        <Reveal key={`sum-${selectedDate}`} distance={12} duration={320}>
          <Pressable onPress={() => setSheetOpen(true)}>
            <LinearGradient
              colors={theme.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summary}
            >
              <View style={styles.sumTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sumEyebrow}>
                    {t('தமிழ் தேதி', 'Tamil date')}: {selectedExtras.tamilDay} · {selectedExtras.tamilMonthTa}
                  </Text>
                  <Text style={styles.sumYear}>{selYearTa}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.sumDay}>{selDay}</Text>
                  <Text style={styles.sumMonth}>{selMonthLong}</Text>
                </View>
              </View>

              <View style={{ gap: 9 }}>
                {summaryRows.map((r) => (
                  <View key={r.label} style={styles.sumRow}>
                    <r.icon size={16} color="rgba(255,255,255,0.85)" />
                    <Text style={styles.sumLabel}>{r.label}:</Text>
                    <Text style={styles.sumValue} numberOfLines={1}>
                      {r.value}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.sumDivider} />

              <View style={styles.sumRow}>
                <Clock size={16} color="rgba(255,255,255,0.85)" />
                <Text style={styles.sumLabel}>{t('நல்லது', 'Good')}:</Text>
                <Text style={[styles.sumValue, { flex: 1 }]} numberOfLines={2}>
                  {gowriDayGood.slice(0, 2).map(rng).join('  |  ') || '—'}
                </Text>
              </View>

              <View style={styles.chipRow}>
                <View style={styles.sumChip}>
                  <Text style={styles.sumChipText}>{t('ராகு', 'Rahu')} {selectedPanchangam.rahuKalam.start}–{selectedPanchangam.rahuKalam.end}</Text>
                </View>
                <View style={styles.sumChip}>
                  <Text style={styles.sumChipText}>{t('எமம்', 'Yama')} {selectedPanchangam.yamagandam.start}–{selectedPanchangam.yamagandam.end}</Text>
                </View>
                <View style={styles.sumChip}>
                  <Text style={styles.sumChipText}>{t('குளிகை', 'Kuligai')} {selectedPanchangam.kuligai.start}–{selectedPanchangam.kuligai.end}</Text>
                </View>
              </View>

              <View style={styles.sumRow}>
                <Navigation size={15} color="rgba(255,255,255,0.85)" />
                <Text style={styles.sumLabel}>{t('சூலம்', 'Soolam')}:</Text>
                <Text style={styles.sumValue}>{selectedExtras.soolamTa}</Text>
                <Ban size={15} color="rgba(255,255,255,0.85)" style={{ marginLeft: 8 }} />
                <Text style={styles.sumLabel}>{t('சந்திராஷ்டமம்', 'Chandrashtamam')}:</Text>
                <Text style={[styles.sumValue, { flex: 1 }]} numberOfLines={1}>{selectedExtras.chandrashtamamTa}</Text>
              </View>

              {noteText ? (
                <View style={styles.sumNote}>
                  <Text style={styles.sumNoteEmoji}>{selectedMeta ? VRATAM_EMOJI[selectedExtras.vratamType as VratamType] : selectedHolidays.length ? '🪔' : '☀️'}</Text>
                  <Text style={styles.sumNoteText}>{noteText}</Text>
                </View>
              ) : null}
            </LinearGradient>
          </Pressable>
        </Reveal>
      </ScrollView>

      {/* Day details sheet */}
      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={closeSheet} statusBarTranslucent>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet} />
          <Animated.View
            style={[styles.sheet, { backgroundColor: theme.bgCanvas, transform: [{ translateY: sheetY }] }]}
          >
            <View {...pan.panHandlers}>
              <View style={styles.grabArea}>
                <View style={[styles.grabber, { backgroundColor: theme.border }]} />
              </View>
              <View style={[styles.sheetHead, { borderBottomColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sheetDate, { color: theme.textPrimary }]}>
                    {selDay} {selMonthShort}
                  </Text>
                  <Text style={[styles.sheetSub, { color: theme.textMuted }]}>
                    {selectedExtras.tamilMonthTa} {selectedExtras.tamilDay} · {selYearTa}
                  </Text>
                </View>
                <Pressable onPress={closeSheet} hitSlop={14} style={styles.sheetClose}>
                  <X size={26} color={theme.textMuted} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
              showsVerticalScrollIndicator={false}
            >
              <SheetCard icon={Sparkles} iconColor={theme.accentBlue} title={t('பஞ்சாங்கம்', 'Panchangam')}>
                <View style={{ gap: 14 }}>
                  <KV label={t('வாரம்', 'Vaaram')} value={selectedPanchangam.vara.ta} />
                  <KV label={t('திதி', 'Tithi')} value={tithiLine} />
                  <KV label={t('நட்சத்திரம்', 'Nakshatra')} value={`${selectedPanchangam.nakshatra.ta} (${selectedPanchangam.nakshatra.en})`} />
                  <KV label={t('யோகம்', 'Yogam')} value={selectedPanchangam.yoga.ta} />
                  <KV label={t('கரணம்', 'Karanam')} value={selectedPanchangam.karana.ta} />
                  <KV label={t('ருது · அயனம்', 'Ritu · Ayana')} value={`${selectedExtras.rituTa} · ${selectedExtras.ayanaTa}`} />
                  <KV label={t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset')} value={`${selectedPanchangam.sunrise} / ${selectedPanchangam.sunset}`} />
                </View>
              </SheetCard>

              <SheetCard icon={AlertCircle} iconColor={theme.amber} title={t('அசுப நேரங்கள்', 'Inauspicious times')}>
                <View style={{ gap: 14 }}>
                  <TimeRow dot="#D64545" label={t('ராகு காலம்', 'Rahu Kalam')} time={rng({ startTime: selectedPanchangam.rahuKalam.start, endTime: selectedPanchangam.rahuKalam.end })} />
                  <TimeRow dot="#D9921A" label={t('எமகண்டம்', 'Yamagandam')} time={rng({ startTime: selectedPanchangam.yamagandam.start, endTime: selectedPanchangam.yamagandam.end })} />
                  <TimeRow dot="#8E4DC4" label={t('குளிகை காலம்', 'Kuligai')} time={rng({ startTime: selectedPanchangam.kuligai.start, endTime: selectedPanchangam.kuligai.end })} />
                </View>
              </SheetCard>

              <SheetCard icon={CheckCircle2} iconColor={theme.green} title={t('சுப நேரங்கள்', 'Auspicious times')}>
                <View style={{ gap: 14 }}>
                  <TimeRow
                    icon={<Sparkles size={16} color={theme.gold} />}
                    label={t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurtham')}
                    time={rng({ startTime: selectedPanchangam.abhijit.start, endTime: selectedPanchangam.abhijit.end })}
                  />
                  {gowriDayGood.map((s) => (
                    <TimeRow
                      key={`d-${s.index}`}
                      icon={<SunMedium size={16} color={theme.amber} />}
                      label={`${t('கௌரி', 'Gowri')} · ${s.nameTa}`}
                      time={rng(s)}
                    />
                  ))}
                  {gowriNightGood.map((s) => (
                    <TimeRow
                      key={`n-${s.index}`}
                      icon={<Moon size={16} color={theme.indigo} />}
                      label={`${t('கௌரி இரவு', 'Gowri night')} · ${s.nameTa}`}
                      time={rng(s)}
                    />
                  ))}
                </View>
              </SheetCard>

              <View style={[styles.sCard, styles.inlineCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                <View style={[styles.compass, { backgroundColor: theme.accentBlueSoft }]}>
                  <Compass size={18} color={theme.accentBlue} />
                </View>
                <Text style={[styles.kvValue, { color: theme.textPrimary }]}>
                  {t('சூலம்', 'Soolam')}: <Text style={{ fontWeight: '500' }}>{selectedExtras.soolamTa}</Text>
                  {'  ·  '}
                  {t('பரிகாரம்', 'Pariharam')}: <Text style={{ fontWeight: '500' }}>{selectedExtras.pariharamTa}</Text>
                </Text>
              </View>

              <SheetCard icon={Ban} iconColor={theme.rose} title={t('சந்திராஷ்டமம்', 'Chandrashtamam')}>
                <View style={{ gap: 8 }}>
                  <Text style={[styles.kvValue, { color: theme.textPrimary }]}>{selectedPanchangam.nakshatra.ta}</Text>
                  <Text style={[styles.sText, { color: theme.textMuted }]}>
                    {t('ராசி', 'Rasi')}: {selectedExtras.chandrashtamamTa}
                  </Text>
                  <Text style={[styles.sText, { color: theme.textMuted }]}>
                    {t(
                      `${selectedExtras.chandrashtamamTa} ராசிக்காரர்களுக்கு இன்று சந்திரன் 8-ம் இடத்தில் — முக்கிய முடிவுகளைத் தவிர்க்கவும்.`,
                      `Moon is in the 8th from ${selectedExtras.chandrashtamamTa} today — avoid major decisions.`
                    )}
                  </Text>
                </View>
              </SheetCard>

              <SheetCard icon={Star} iconColor={theme.gold} title={t('உங்கள் தாரா பலம்', 'Your Tarabala')}>
                <View style={{ gap: 8 }}>
                  <View style={styles.personalRow}>
                    <View
                      style={[
                        styles.personalPill,
                        { backgroundColor: selectedTara.auspicious ? theme.greenSoft : selectedTara.natureEn === 'Avoid' ? theme.roseSoft : theme.amberSoft },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: selectedTara.auspicious ? theme.green : selectedTara.natureEn === 'Avoid' ? theme.rose : theme.amber,
                        }}
                      >
                        {lang === 'ta' ? selectedTara.nameTa.split(' ')[0] : selectedTara.nameEn.split(' ')[0]}
                      </Text>
                    </View>
                    {selectedChandraAlert ? (
                      <View style={[styles.personalPill, { backgroundColor: theme.roseSoft }]}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.rose }}>
                          {t('சந்திராஷ்டமம்', 'Chandrashtamam')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.sText, { color: theme.textMuted }]}>
                    {selectedChandraAlert
                      ? t('இன்று உங்கள் ராசிக்கு சந்திராஷ்டமம் — முக்கிய முடிவுகளைத் தவிர்க்கவும்.', 'Chandrashtamam for your rasi — avoid major decisions.')
                      : lang === 'ta'
                        ? selectedTara.descriptionTa
                        : selectedTara.descriptionEn}
                  </Text>
                </View>
              </SheetCard>

              {selectedMeta || selectedHolidays.length > 0 || selectedExtras.tamilDay === 1 ? (
                <SheetCard icon={CalendarDays} iconColor={theme.rose} title={t('நிகழ்வுகள் & விழாக்கள்', 'Events & festivals')}>
                  <View style={{ gap: 10 }}>
                    {selectedMeta ? (
                      <View style={{ gap: 4 }}>
                        <Text style={[styles.kvValue, { color: selectedMeta.fixedColor }]}>
                          {VRATAM_EMOJI[selectedExtras.vratamType as VratamType]} {t(selectedMeta.nameTa, selectedMeta.nameEn)} · {t(selectedMeta.deityTa, selectedMeta.deityEn)}
                        </Text>
                        <Text style={[styles.sText, { color: theme.textMuted }]}>{t(selectedMeta.procTa, selectedMeta.procEn)}</Text>
                      </View>
                    ) : null}
                    {selectedHolidays.map((h) => (
                      <Text key={h.name} style={[styles.kvValue, { color: theme.textPrimary }]}>
                        🪔 {holidayName(h)}
                        <Text style={{ color: theme.textMuted, fontWeight: '500' }}>
                          {'  '}({h.kind === 'public' ? t('அரசு விடுமுறை', 'Public holiday') : t('அனுசரிப்பு', 'Observance')})
                        </Text>
                      </Text>
                    ))}
                    {selectedExtras.tamilDay === 1 ? (
                      <Text style={[styles.kvValue, { color: theme.textPrimary }]}>
                        ☀️ {t('தமிழ் மாதப் பிறப்பு', 'Tamil month begins')} · {selectedExtras.tamilMonthTa}
                      </Text>
                    ) : null}
                  </View>
                </SheetCard>
              ) : null}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingHorizontal: 14, paddingTop: 8, gap: 12 },
  headCard: { borderRadius: 26, padding: 14, gap: 12, overflow: 'hidden' },
  headWatermark: { position: 'absolute', right: -6, bottom: -34, fontSize: 130, fontWeight: '800', color: 'rgba(255,255,255,0.08)' },
  headTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headLoc: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6, maxWidth: '62%' },
  headLocText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  headToday: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  headTodayText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  headMain: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headNav: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headTamil: { color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  headMonth: { color: 'rgba(255,255,255,0.92)', fontSize: 15, fontWeight: '700', marginTop: 3 },
  headYear: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  weekRow: { flexDirection: 'row', marginTop: 4 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  daysWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 62, padding: 2 },
  tile: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileBigNum: { fontSize: 18, fontWeight: '700' },
  tileTamilCenter: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  tileTopNum: { position: 'absolute', top: 3, right: 6, fontSize: 11, fontWeight: '600' },
  tileEmoji: { fontSize: 24, lineHeight: 30 },
  tileTamil: { position: 'absolute', bottom: 3, left: 6, fontSize: 10, fontWeight: '500' },
  alertDot: { position: 'absolute', top: 5, left: 6, width: 5, height: 5, borderRadius: 3 },
  summary: { borderRadius: 26, padding: 18, gap: 14 },
  sumTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sumEyebrow: { color: 'rgba(255,255,255,0.88)', fontSize: 14, fontWeight: '600' },
  sumYear: { color: '#FFF', fontSize: 24, fontWeight: '800', marginTop: 2 },
  sumDay: { color: '#FFF', fontSize: 40, fontWeight: '800', lineHeight: 44 },
  sumMonth: { color: 'rgba(255,255,255,0.88)', fontSize: 15, fontWeight: '500' },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sumLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '500' },
  sumValue: { color: '#FFF', fontSize: 14, fontWeight: '800', flexShrink: 1 },
  sumDivider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.35)' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sumChip: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  sumChipText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  sumNote: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, padding: 12 },
  sumNoteEmoji: { fontSize: 20 },
  sumNoteText: { color: '#FFF', fontSize: 13.5, fontWeight: '600', flex: 1, lineHeight: 19 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { height: '92%', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  grabArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  grabber: { width: 44, height: 5, borderRadius: 3 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetDate: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  sheetSub: { fontSize: 14, fontWeight: '500', marginTop: 2 },
  sheetClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sCard: { borderRadius: 24, padding: 18, gap: 16, borderWidth: StyleSheet.hairlineWidth },
  inlineCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  compass: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sCardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sCardTitle: { fontSize: 18, fontWeight: '800' },
  kvLabel: { fontSize: 13, fontWeight: '700' },
  kvValue: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
  sText: { fontSize: 13.5, lineHeight: 21 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  timeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  timeDot: { width: 14, height: 14, borderRadius: 7 },
  timeLabel: { fontSize: 15, fontWeight: '500', flex: 1 },
  timeVal: { fontSize: 15, fontWeight: '800' },
  personalRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  personalPill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
});
