import { pageStyles } from '../../src/components/pageStyles';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ArrowUpRight, ChevronRight, Moon, Sparkles, Sun } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../src/components/AppText';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeDayDetails } from '../../src/vedic/dayDetails';
import { addDaysStr } from '../../src/vedic/ephemeris';
import { Holiday, holidaysByDate } from '../../src/services/holidays';
import { CalendarSwitch } from '../../src/components/calendar/CalendarSwitch';
import { CalendarHeader } from '../../src/components/calendar/CalendarHeader';
import { SwipeDeck, SwipeDeckHandle } from '../../src/components/SwipeDeck';
import { MonthPicker } from '../../src/components/calendar/MonthPicker';
import { DayGrid } from '../../src/components/calendar/DayGrid';
import { DaySheet } from '../../src/components/calendar/DaySheet';
import { afterSheetPaint } from '../../src/components/calendar/afterSheetPaint';
import { calendarMarriageMuhurtham } from '../../src/components/calendar/marriageMuhurtham';
import { CalIcon, CalIconName, VRATAM_ICON } from '../../src/components/calendar/CalIcon';
import { DayData, VRATAM_META, VratamType, pad } from '../../src/components/calendar/meta';
import { useToday } from '../../src/components/calendar/useToday';
import { FIRST_CALENDAR_YEAR, LAST_CALENDAR_YEAR, cachedCalendarMonth, calendarMonthSkeleton, scheduleCalendarMonth } from '../../src/components/calendar/monthData';
import { TAMIL_NADU_HOLIDAY_SOURCES, tamilNaduHolidays } from '../../src/components/calendar/tamilNaduHolidays';

const FESTIVAL_KEYS = [/pongal/i, /diwali|deepavali/i, /ganesh|vinayag|vinayak/i, /navratri|navaratri/i, /dussehra|vijayadashami|vijaya/i, /shivaratri/i, /puthandu|tamil new year/i, /thai poo?sam/i, /ayutha poo?ja/i, /krishna jayanthi|krishna jayanti|janmashtami/i];
const sameFestival = (a: string, b: string) => FESTIVAL_KEYS.some((key) => key.test(a) && key.test(b));
const MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
const SHORT_MONTHS_TA = ['ஜன.', 'பிப்.', 'மார்.', 'ஏப்.', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக.', 'செப்.', 'அக்.', 'நவ.', 'டிச.'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FIRST_DATE = FIRST_CALENDAR_YEAR + '-01-01';
const LAST_DATE = LAST_CALENDAR_YEAR + '-12-31';
const COUNT = (LAST_CALENDAR_YEAR - FIRST_CALENDAR_YEAR + 1) * 12;
const validDate = (s: string) => s >= FIRST_DATE && s <= LAST_DATE;
const parts = (s: string) => [Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1] as const;

export default function TamilCalendarScreen() {
  const { lang, theme, t, chart, location, openLocationPicker } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const today = useToday(location.timezone);
  const [selectedDate, setSelectedDate] = useState(today);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const deck = useRef<SwipeDeckHandle>(null);
  const [todayYear, todayMonth] = parts(today);
  const [year, month] = parts(selectedDate);
  const viewingToday = selectedDate === today;
  const monthIndex = (year - FIRST_CALENDAR_YEAR) * 12 + month;

  const priorToday = useRef(today);
  useEffect(() => {
    const old = priorToday.current;
    priorToday.current = today;
    if (old !== today) setSelectedDate((current) => current === old ? today : current);
  }, [today]);

  const calendarLocation = useMemo(
    () => ({ lat: location.lat, lng: location.lng, timezone: location.timezone }),
    [location.lat, location.lng, location.timezone],
  );
  const skeleton = useMemo(() => calendarMonthSkeleton(year, month), [year, month]);
  const [loaded, setLoaded] = useState<{ skeleton: typeof skeleton; location: typeof calendarLocation; cells: typeof skeleton } | null>(null);
  const cacheHit = useMemo(() => cachedCalendarMonth(year, month, calendarLocation), [year, month, calendarLocation]);
  const ready = loaded?.skeleton === skeleton && loaded.location === calendarLocation ? loaded.cells : cacheHit;
  const rawCells = ready ?? skeleton;
  useEffect(() => scheduleCalendarMonth(year, month, calendarLocation, (cells) => setLoaded({ skeleton, location: calendarLocation, cells })),
    [year, month, calendarLocation, skeleton]);
  const monthCells = useMemo(() => rawCells.map((cell) => cell ? { ...cell, chandraAlert: cell.chandraRasi === chart.moonSign.index } : null),
    [rawCells, chart.moonSign.index]);
  const holidayMap = useMemo(() => holidaysByDate(tamilNaduHolidays(year)), [year]);
  const summary = useMemo(() => {
    const p = computePanchangam(selectedDate, location.lat, location.lng, location.timezone);
    const extras = getTamilCalendarExtras(selectedDate, location.lat, location.lng, location.timezone);
    return { p, extras };
  }, [selectedDate, location.lat, location.lng, location.timezone]);
  const officialHolidays = holidayMap[selectedDate];
  const loadDetails = useCallback(() => {
    const details = computeDayDetails(selectedDate, location.lat, location.lng, location.timezone, summary.extras);
    const computed: Holiday[] = details.festivals
      .filter((f) => !officialHolidays?.some((h) => sameFestival(h.name, f.en)))
      .map((f) => ({ date: selectedDate, name: f.en, nameTa: f.ta, kind: 'observance' }));
    let marriage: ReturnType<typeof calendarMarriageMuhurtham> | null = null;
    try {
      marriage = calendarMarriageMuhurtham(selectedDate, location.lat, location.lng, location.timezone);
    } catch {
      // The other local details are still usable if the marriage rules did not return a result.
    }
    return { details, computed, marriage };
  }, [selectedDate, location.lat, location.lng, location.timezone, summary.extras, officialHolidays]);
  const [loadedDetails, setLoadedDetails] = useState<{
    load: typeof loadDetails;
    result: ReturnType<typeof loadDetails> | null;
  } | null>(null);
  const [detailsAttempt, setDetailsAttempt] = useState(0);
  useEffect(() => {
    if (!sheetOpen) return;
    return afterSheetPaint(() => {
      try {
        setLoadedDetails({ load: loadDetails, result: loadDetails() });
      } catch {
        setLoadedDetails({ load: loadDetails, result: null });
      }
    });
  }, [sheetOpen, loadDetails, detailsAttempt]);
  const matchingDetails = loadedDetails?.load === loadDetails ? loadedDetails : null;
  const day: Omit<DayData, 'tara' | 'details'> = {
    dateStr: selectedDate, panchangam: summary.p, extras: summary.extras,
    chandraAlert: summary.extras.chandrashtamamRasiIdx === chart.moonSign.index,
    holidays: [...(officialHolidays ?? []), ...(matchingDetails?.result?.computed ?? [])],
    meta: summary.extras.vratamType ? VRATAM_META[summary.extras.vratamType as VratamType] : null,
  };


  const monthNames = lang === 'ta' ? MONTHS_TA : MONTHS_EN;
  const shortMonth = (m: number) => {
    const i = (m + 12) % 12;
    return lang === 'ta' ? SHORT_MONTHS_TA[i] : MONTHS_EN[i].slice(0, 3);
  };
  const seasonalFacts = [
    { label: t(summary.p.nakshatra.ta, summary.p.nakshatra.en), icon: Sparkles, tone: theme.gold },
    { label: t(summary.p.tithi.ta, summary.p.tithi.en), icon: Moon, tone: theme.accentBlue },
    { label: summary.p.sunrise, icon: Sun, tone: theme.amber },
  ];
  const first = rawCells.find((cell) => cell !== null);
  const last = rawCells[rawCells.length - 1];
  const monthA = first ? t(first.tamilMonthTa, first.tamilMonthEn) : '';
  const monthB = last ? t(last.tamilMonthTa, last.tamilMonthEn) : '';
  const gotoMonth = (y: number, m: number) => {
    const date = String(y) + '-' + pad(m + 1) + '-01';
    if (validDate(date)) setSelectedDate(date);
  };
  const openDay = useCallback((date: string) => {
    setSelectedDate(date);
    setSheetOpen(true);
  }, []);
  const shiftDay = (delta: number) => {
    setSelectedDate((current) => {
      const next = addDaysStr(current, delta);
      return validDate(next) ? next : current;
    });
  };

  const upcoming = useMemo(() => {
    const rows: { date: string; day: number; title: string; icon: CalIconName }[] = [];
    for (const cell of rawCells) {
      if (!cell || (year === todayYear && month === todayMonth && cell.dateStr < today)) continue;
      const holiday = holidayMap[cell.dateStr]?.[0];
      const festival = cell.festivalNames?.[0];
      const vratam = cell.vratamType as VratamType | undefined;
      if (holiday) rows.push({ date: cell.dateStr, day: cell.day, title: lang === 'ta' ? holiday.nameTa ?? holiday.name : holiday.name, icon: 'holiday' });
      else if (festival) rows.push({ date: cell.dateStr, day: cell.day, title: lang === 'ta' ? festival.ta : festival.en, icon: 'festival' });
      else if (vratam) rows.push({ date: cell.dateStr, day: cell.day, title: lang === 'ta' ? VRATAM_META[vratam].nameTa : VRATAM_META[vratam].nameEn, icon: VRATAM_ICON[vratam] });
      if (rows.length === 4) break;
    }
    return rows;
  }, [rawCells, holidayMap, year, month, today, todayYear, todayMonth, lang]);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: 92 + Math.max(insets.bottom, 12) }]} showsVerticalScrollIndicator={false}>
        <CalendarSwitch current="calendar" />
        <CalendarHeader
          tamilMonthSpan={monthA === monthB ? monthA : monthA + ' – ' + monthB}
          monthTitle={monthNames[month] + ' ' + year}
          tamilYearLabel={first ? t(first.tamilYearTa, first.tamilYearEn) : ''}
          locationLabel={location.label.split(',')[0]}
          viewingToday={viewingToday}
          onPrev={() => deck.current?.go(-1)} onNext={() => deck.current?.go(1)}
          previousDisabled={monthIndex === 0} nextDisabled={monthIndex === COUNT - 1}
          prevLabel={shortMonth(month - 1)} nextLabel={shortMonth(month + 1)}
          onPickMonth={() => setPickerOpen(true)}
          onToday={() => setSelectedDate(today)}
          onPickLocation={openLocationPicker}
        />
        <SwipeDeck deckRef={deck} index={monthIndex} count={COUNT}
          onIndexChange={(i) => gotoMonth(FIRST_CALENDAR_YEAR + Math.floor(i / 12), i % 12)}>
          <DayGrid cells={monthCells} todayStr={today} selectedDate={selectedDate} holidayMap={holidayMap} onSelect={openDay} />
        </SwipeDeck>
        <Pressable onPress={() => setSheetOpen(true)} accessibilityRole="button" accessibilityLabel={t('நாள் விவரங்கள்', 'Day details')}
          style={[styles.summary, {
            backgroundColor: theme.bgSurface, borderColor: theme.border,
            borderStartColor: summary.extras.chandrashtamamRasiIdx === chart.moonSign.index ? theme.rose : theme.accentBlue,
          }]}>
          <View style={styles.summaryTop}>
            <View style={styles.fill}>
              <Text style={[styles.kicker, { color: theme.accentBlue }]}>
                {viewingToday ? t('இன்றைய பஞ்சாங்கம்', 'Today at a glance') : t('நாள் சுருக்கம்', 'Day at a glance')} · {t(summary.extras.rituTa, summary.extras.rituEn)}
              </Text>
              <Text style={[styles.summaryTitle, { color: theme.textPrimary }]}>
                {t(summary.extras.tamilMonthTa, summary.extras.tamilMonthEn)} {summary.extras.tamilDay} · {t(summary.p.vara.ta, summary.p.vara.en)}
              </Text>
            </View>
            <View style={[styles.arrow, { backgroundColor: theme.accentBlueSoft }]}>
              <ArrowUpRight size={19} color={theme.accentBlue} strokeWidth={1.8} />
            </View>
          </View>
          <View style={styles.pills}>
            {seasonalFacts.map(({ label, icon: Icon, tone }, index) => (
              <View key={index} style={[styles.pill, { backgroundColor: theme.bgSubtle }]}>
                <Icon size={14} color={tone} />
                <Text style={[styles.small, { color: theme.textPrimary }]}>{label}</Text>
              </View>
            ))}
          </View>
        </Pressable>

        {!ready ? <Text accessibilityRole="text" style={[styles.source, { color: theme.textMuted }]}>{t('தமிழ் தேதிகள் கணக்கிடப்படுகின்றன…', 'Calculating Tamil dates…')}</Text> : null}
        {upcoming.length ? (
          <View style={[styles.section, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <Text accessibilityRole="header" style={[styles.sectionName, { color: theme.textPrimary }]}>{t('இந்த மாதத்தில்', 'Coming up this month')}</Text>
            {upcoming.map((item) => (
              <Pressable key={item.date} onPress={() => openDay(item.date)} accessibilityRole="button" accessibilityLabel={item.date + ', ' + item.title} style={[styles.event, { borderTopColor: theme.border }]}>
                <View style={[styles.eventDate, { backgroundColor: item.date === today ? theme.accentBlue : theme.accentBlueSoft }]}>
                  <Text style={[styles.eventDay, { color: item.date === today ? '#FFF' : theme.accentBlue }]}>{item.day}</Text>
                </View>
                <CalIcon name={item.icon} size={17} color={item.icon === 'holiday' ? theme.accentBlue : theme.gold} />
                <Text style={[styles.eventName, { color: theme.textPrimary }]}>{item.title}</Text>
                <ChevronRight size={16} color={theme.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : null}
        <Text style={[styles.source, { color: theme.textMuted }]}>
          {TAMIL_NADU_HOLIDAY_SOURCES[year]
            ? t('விடுமுறைகள்: தமிழ்நாடு அரசிதழ் · பஞ்சாங்கம்: தேர்ந்தெடுத்த இடம்', 'Holidays: Tamil Nadu Gazette · Panchangam: selected location')
            : t('இந்த ஆண்டுக்கு உறுதிப்படுத்திய தமிழ்நாடு விடுமுறைப் பட்டியல் இல்லை.', 'No verified Tamil Nadu holiday list is bundled for this year.')}
        </Text>
      </ScrollView>
      {pickerOpen ? <MonthPicker visible year={year} month={month} todayYear={todayYear} todayMonth={todayMonth} monthNames={monthNames}
        onPick={(y, m) => { gotoMonth(y, m); setPickerOpen(false); }}
        onToday={() => { setSelectedDate(today); setPickerOpen(false); }} onClose={() => setPickerOpen(false)} /> : null}
      {sheetOpen ? <DaySheet visible day={day} details={matchingDetails?.result?.details ?? null}
        detailsFailed={matchingDetails !== null && matchingDetails.result === null}
        marriage={matchingDetails?.result?.marriage ?? null} marriagePending={matchingDetails === null}
        onOpenMuhurtham={() => { setSheetOpen(false); router.push({ pathname: '/muhurtham', params: { date: selectedDate } }); }}
        onRetryDetails={() => { setLoadedDetails(null); setDetailsAttempt((attempt) => attempt + 1); }}
        onClose={() => setSheetOpen(false)} onShift={shiftDay}
        previousDisabled={selectedDate === FIRST_DATE} nextDisabled={selectedDate === LAST_DATE} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingHorizontal: 14, paddingTop: 8, gap: 12 },
  summary: { gap: 11, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, borderStartWidth: 4, padding: 14 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fill: { flex: 1, minWidth: 0, gap: 2 },
  kicker: { fontSize: 11.5, fontWeight: '800' },
  summaryTitle: { fontSize: 17, fontWeight: '800' },
  arrow: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { flexDirection: 'row', maxWidth: '100%', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12 },
  small: { flexShrink: 1, fontSize: 12, fontWeight: '700' },
  sectionName: { fontSize: 15, fontWeight: '800', paddingBottom: 3 },
  section: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 24, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 4, gap: 5 },
  event: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 5 },
  eventDate: { minWidth: 34, minHeight: 34, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  eventDay: { fontSize: 16, fontWeight: '800' },
  eventName: { flex: 1, fontSize: 13, fontWeight: '700' },
  source: { fontSize: 11.5, fontWeight: '600', paddingHorizontal: 3 },
});
