import { pageStyles } from '../../src/components/pageStyles';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ChevronDown, ChevronRight, ListFilter, Moon, Sparkles, Sun } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { calendarAgenda, sameFestival } from '../../src/components/calendar/calendarAgenda';
import { afterSheetPaint } from '../../src/components/calendar/afterSheetPaint';
import { calendarMarriageMuhurtham } from '../../src/components/calendar/marriageMuhurtham';
import { CalIcon, VRATAM_ICON } from '../../src/components/calendar/CalIcon';
import { DayData, VRATAM_META, VratamType, pad } from '../../src/components/calendar/meta';
import { useToday } from '../../src/components/calendar/useToday';
import { FIRST_CALENDAR_YEAR, LAST_CALENDAR_YEAR, cachedCalendarMonth, calendarMonthSkeleton, scheduleCalendarMonth } from '../../src/components/calendar/monthData';
import { TAMIL_NADU_HOLIDAY_SOURCES, tamilNaduHolidays } from '../../src/components/calendar/tamilNaduHolidays';
import { CalendarFilterSheet } from '../../src/components/calendar/CalendarFilterSheet';
import { EVENT_FILTERS, FILTER_STORAGE_KEY, filterCalendarEvents, readEventFilters, type EventFilter } from '../../src/components/calendar/eventFilters';
import { useMonthMuhurtham } from '../../src/components/calendar/useMonthMuhurtham';

const MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
const SHORT_MONTHS_TA = ['ஜன.', 'பிப்.', 'மார்.', 'ஏப்.', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக.', 'செப்.', 'அக்.', 'நவ.', 'டிச.'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FIRST_DATE = FIRST_CALENDAR_YEAR + '-01-01';
const LAST_DATE = LAST_CALENDAR_YEAR + '-12-31';
const COUNT = (LAST_CALENDAR_YEAR - FIRST_CALENDAR_YEAR + 1) * 12;
const NO_FILTERS: EventFilter[] = [];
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
  const [filterOpen, setFilterOpen] = useState(false);
  const [eventFilters, setEventFilters] = useState<EventFilter[] | null>(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(FILTER_STORAGE_KEY).then(
      raw => { if (active) setEventFilters(readEventFilters(raw)); },
      () => { if (active) setEventFilters([...EVENT_FILTERS]); },
    );
    return () => { active = false; };
  }, []);
  const [expandedAgendaMonth, setExpandedAgendaMonth] = useState<string | null>(null);
  const deck = useRef<SwipeDeckHandle>(null);
  const [todayYear, todayMonth] = parts(today);
  const [year, month] = parts(selectedDate);
  const viewingToday = selectedDate === today;
  const monthIndex = (year - FIRST_CALENDAR_YEAR) * 12 + month;
  const agendaMonth = `${year}-${month}`;
  const agendaExpanded = expandedAgendaMonth === agendaMonth;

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
    { title: t('நட்சத்திரம்', 'Nakshatra'), label: t(summary.p.nakshatra.ta, summary.p.nakshatra.en), icon: Sparkles, tone: theme.gold },
    { title: t('திதி', 'Tithi'), label: t(summary.p.tithi.ta, summary.p.tithi.en), icon: Moon, tone: theme.accentBlue },
    { title: t('உதயம்', 'Sunrise'), label: summary.p.sunrise, icon: Sun, tone: theme.amber },
  ];
  const first = rawCells.find((cell) => Boolean(cell?.tamilDay));
  const last = [...rawCells].reverse().find((cell) => Boolean(cell?.tamilDay));
  const monthA = first ? t(first.tamilMonthTa, first.tamilMonthEn) : '';
  const monthB = last ? t(last.tamilMonthTa, last.tamilMonthEn) : monthA;
  const selectedCivilDate = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC',
  }).format(new Date(`${selectedDate}T00:00:00Z`));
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

  const filters = eventFilters ?? NO_FILTERS;
  const filtered = useMemo(() => filterCalendarEvents(monthCells, holidayMap, filters), [monthCells, holidayMap, filters]);
  const dates = useMemo(() => skeleton.flatMap(cell => cell ? [cell.dateStr] : []), [skeleton]);
  const showMuhurtham = filters.includes('muhurtham');
  const muhurtham = useMonthMuhurtham(dates, location.lat, location.lng, location.timezone, showMuhurtham);
  const upcoming = useMemo(() => calendarAgenda(filtered.cells, filtered.holidays, lang,
    year === todayYear && month === todayMonth ? today : null,
    (vratam) => ({ label: lang === 'ta' ? VRATAM_META[vratam].nameTa : VRATAM_META[vratam].nameEn, icon: VRATAM_ICON[vratam] }),
    muhurtham?.favourable,
  ), [filtered, year, month, today, todayYear, todayMonth, lang, muhurtham]);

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
        <Pressable disabled={!eventFilters} onPress={() => setFilterOpen(true)} accessibilityRole="button"
          accessibilityLabel={t('நாட்காட்டி வடிகட்டிகள்', 'Calendar filters')}
          style={[styles.filterBar, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <ListFilter size={18} color={theme.accentBlue} />
          <Text style={[styles.filterTitle, { color: theme.textPrimary }]}>{t('நிகழ்வு வடிகட்டிகள்', 'Event filters')}</Text>
          <Text style={[styles.small, { color: theme.accentBlue }]}>{!eventFilters ? '…' : filters.length === EVENT_FILTERS.length
            ? t('அனைத்தும்', 'All events') : t(`${filters.length} தேர்வு`, `${filters.length} selected`)}</Text>
          <ChevronRight size={16} color={theme.accentBlue} />
        </Pressable>
        <SwipeDeck deckRef={deck} index={monthIndex} count={COUNT}
          onIndexChange={(i) => gotoMonth(FIRST_CALENDAR_YEAR + Math.floor(i / 12), i % 12)}>
          <DayGrid cells={filtered.cells} todayStr={today} selectedDate={selectedDate} holidayMap={filtered.holidays} filters={filters} results={muhurtham} onSelect={openDay} />
        </SwipeDeck>
        <Pressable onPress={() => setSheetOpen(true)} accessibilityRole="button" accessibilityLabel={t('நாள் விவரங்கள்', 'Day details')}
          style={[styles.summary, {
            backgroundColor: theme.bgSurface, borderColor: theme.border,
            borderStartColor: summary.extras.chandrashtamamRasiIdx === chart.moonSign.index ? theme.rose : theme.accentBlue,
          }]}>
          <View style={styles.summaryTop}>
            <View style={styles.fill}>
              <Text style={[styles.kicker, { color: theme.accentBlue }]}>
                {viewingToday ? t('இன்றைய பஞ்சாங்கம்', 'Today’s Panchangam') : t('தேர்ந்தெடுத்த நாள்', 'Selected date')}
              </Text>
              <Text style={[styles.summaryTitle, { color: theme.textPrimary }]}>
                {selectedCivilDate}
              </Text>
              <Text style={[styles.small, { color: theme.textMuted }]}>
                {t(summary.extras.tamilMonthTa, summary.extras.tamilMonthEn)} {summary.extras.tamilDay} · {t(summary.extras.rituTa, summary.extras.rituEn)}
              </Text>
            </View>
          </View>
          <View style={styles.pills}>
            {seasonalFacts.map(({ title, label, icon: Icon, tone }, index) => (
              <View key={index} style={[styles.pill, { backgroundColor: theme.bgSubtle }]}>
                <View style={styles.pillLabel}><Icon size={14} color={tone} /><Text style={[styles.small, { color: theme.textMuted }]}>{title}</Text></View>
                <Text style={[styles.factValue, { color: theme.textPrimary }]}>{label}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.summaryFooter, { borderTopColor: theme.border }]}>
            <Text style={[styles.summaryLink, { color: theme.accentBlue }]}>{t('முழு நாள் விவரங்கள்', 'View full Panchangam')}</Text>
            <ChevronRight size={16} color={theme.accentBlue} />
          </View>
        </Pressable>

        {!ready ? <Text accessibilityRole="text" style={[styles.source, { color: theme.textMuted }]}>{t('தமிழ் தேதிகள் கணக்கிடப்படுகின்றன…', 'Calculating Tamil dates…')}</Text> : null}
        {upcoming.length ? (
          <View style={[styles.section, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            <Text accessibilityRole="header" style={[styles.sectionName, { color: theme.textPrimary }]}>{year === todayYear && month === todayMonth ? t('வரவிருக்கும் விசேஷங்கள்', 'Coming up this month') : t('மாத விசேஷங்கள்', 'This month’s observances')}</Text>
            {(agendaExpanded ? upcoming : upcoming.slice(0, 4)).map((item) => (
              <Pressable key={item.date} onPress={() => openDay(item.date)} accessibilityRole="button" accessibilityLabel={item.date + ', ' + item.titles.join(', ')} style={[styles.event, { borderTopColor: theme.border }]}>
                <View style={[styles.eventDate, { backgroundColor: item.date === today ? theme.accentBlue : theme.accentBlueSoft }]}>
                  <Text style={[styles.eventDay, { color: item.date === today ? '#FFF' : theme.accentBlue }]}>{item.day}</Text>
                </View>
                <CalIcon name={item.icon} size={17} color={item.icon === 'holiday' ? theme.accentBlue : item.icon === 'caution' ? theme.rose : item.icon === 'muhurtham' ? theme.green : theme.gold} />
                <View style={styles.fill}>{item.titles.map((title) => <Text key={title} style={[styles.eventName, { color: theme.textPrimary }]}>{title}</Text>)}</View>
                <ChevronRight size={16} color={theme.textMuted} />
              </Pressable>
            ))}
            {upcoming.length > 4 ? <Pressable
              onPress={() => setExpandedAgendaMonth(agendaExpanded ? null : agendaMonth)}
              accessibilityRole="button" accessibilityState={{ expanded: agendaExpanded }}
              style={[styles.agendaToggle, { borderTopColor: theme.border }]}
            >
              <Text style={[styles.summaryLink, { color: theme.accentBlue }]}>{agendaExpanded ? t('சுருக்கமாகக் காட்டு', 'Show fewer') : t(`மேலும் ${upcoming.length - 4} நாட்கள்`, `View ${upcoming.length - 4} more dates`)}</Text>
              {agendaExpanded ? <ChevronDown size={16} color={theme.accentBlue} style={{ transform: [{ rotate: '180deg' }] }} /> : <ChevronDown size={16} color={theme.accentBlue} />}
            </Pressable> : null}
          </View>
        ) : ready && eventFilters && (!showMuhurtham || muhurtham) ? <View style={[styles.section, { backgroundColor: theme.bgSurface, borderColor: theme.border, paddingBottom: 13 }]}>
          <Text style={[styles.sectionName, { color: theme.textPrimary }]}>{t('மாத விசேஷங்கள்', 'Month observances')}</Text>
          <Text style={[styles.source, { color: theme.textMuted }]}>{t('இந்தக் காலத்தில் தேர்வுக்குப் பொருந்தும் நிகழ்வுகள் இல்லை.', 'No events match your filters in this period.')}</Text>
        </View> : null}
        <Text style={[styles.source, { color: theme.textMuted }]}>
          {TAMIL_NADU_HOLIDAY_SOURCES[year]
            ? t('விடுமுறைகள்: தமிழ்நாடு அரசிதழ் · பஞ்சாங்கம்: தேர்ந்தெடுத்த இடம்', 'Holidays: Tamil Nadu Gazette · Panchangam: selected location')
            : t('இந்த ஆண்டுக்கு உறுதிப்படுத்திய தமிழ்நாடு விடுமுறைப் பட்டியல் இல்லை.', 'No verified Tamil Nadu holiday list is bundled for this year.')}
        </Text>
      </ScrollView>
      {filterOpen && eventFilters && <CalendarFilterSheet value={eventFilters} onClose={() => setFilterOpen(false)} onSave={async next => {
        await AsyncStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(next));
        setEventFilters(next);
        setExpandedAgendaMonth(null);
      }} />}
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
  filterBar: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 7, borderWidth: StyleSheet.hairlineWidth, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterTitle: { flex: 1, fontSize: 14, fontWeight: '800' },
  summary: { gap: 11, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, borderStartWidth: 4, padding: 14 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fill: { flex: 1, minWidth: 0, gap: 2 },
  kicker: { fontSize: 11.5, fontWeight: '800' },
  summaryTitle: { fontSize: 17, fontWeight: '800' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { flexGrow: 1, flexBasis: 86, minWidth: 0, maxWidth: '100%', gap: 5, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 12 },
  pillLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  factValue: { fontSize: 13, fontWeight: '800' },
  small: { flexShrink: 1, fontSize: 12, fontWeight: '700' },
  summaryFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 9 },
  summaryLink: { fontSize: 13, fontWeight: '800', flexShrink: 1 },
  agendaToggle: { minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionName: { fontSize: 15, fontWeight: '800', paddingBottom: 3 },
  section: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 24, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 4, gap: 5 },
  event: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 5 },
  eventDate: { minWidth: 34, minHeight: 34, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  eventDay: { fontSize: 16, fontWeight: '800' },
  eventName: { fontSize: 13, fontWeight: '700' },
  source: { fontSize: 11.5, fontWeight: '600', paddingHorizontal: 3 },
});
