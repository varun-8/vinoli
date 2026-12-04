import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeDayDetails, computeTamilFestivals } from '../../src/vedic/dayDetails';
import { computeTarabala } from '../../src/vedic/findings';
import { Holiday, holidaysByDate, loadIndiaHolidays } from '../../src/services/holidays';
import { Reveal } from '../../src/components/ui';
import { CalendarSwitch } from '../../src/components/calendar/CalendarSwitch';
import { CalendarHeader } from '../../src/components/calendar/CalendarHeader';
import { DayGrid } from '../../src/components/calendar/DayGrid';
import { DaySummary } from '../../src/components/calendar/DaySummary';
import { MonthAgenda } from '../../src/components/calendar/MonthAgenda';
import { ShubhaMuhurtham } from '../../src/components/calendar/ShubhaMuhurtham';
import { DaySheet } from '../../src/components/calendar/DaySheet';
import { DayData, MonthCell, VRATAM_META, VratamType, localDateStr, pad } from '../../src/components/calendar/meta';

const FESTIVAL_KEYS = ['pongal', 'diwali|deepavali', 'ganesh|vinayag', 'navratri|navaratri', 'dussehra|vijayadashami|vijaya', 'shivaratri', 'puthandu|tamil new year'];
const sameFestival = (a: string, b: string) => FESTIVAL_KEYS.some((k) => new RegExp(k, 'i').test(a) && new RegExp(k, 'i').test(b));

const GREG_MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];

/** Today's date string that rolls over at local midnight and re-checks whenever the app returns to the foreground. */
function useToday(): string {
  const [today, setToday] = useState(() => localDateStr(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => setToday(localDateStr(new Date()));
    const schedule = () => {
      if (timer) clearTimeout(timer);
      const n = new Date();
      const ms = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2).getTime() - n.getTime();
      timer = setTimeout(() => {
        sync();
        schedule();
      }, ms);
    };
    schedule();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        sync();
        schedule();
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return today;
}

export default function TamilCalendarScreen() {
  const { lang, theme, chart, location, openLocationPicker } = useVinnoli();
  const insets = useSafeAreaInsets();

  const todayStr = useToday();
  const todayYear = Number(todayStr.slice(0, 4));
  const todayMonth = Number(todayStr.slice(5, 7)) - 1;
  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  // Holiday feed: load on open, and re-check (once a day at most) whenever the app comes back to the foreground.
  useEffect(() => {
    let alive = true;
    const load = () => loadIndiaHolidays().then((h) => alive && setHolidays(h));
    load();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && load());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  // When the date rolls over while viewing today, follow it to the new day.
  const prevToday = useRef(todayStr);
  useEffect(() => {
    if (prevToday.current !== todayStr) {
      const was = prevToday.current;
      prevToday.current = todayStr;
      setSelectedDate((sel) => {
        if (sel !== was) return sel;
        setYear(Number(todayStr.slice(0, 4)));
        setMonth(Number(todayStr.slice(5, 7)) - 1);
        return todayStr;
      });
    }
  }, [todayStr]);
  const holidayMap = useMemo(() => holidaysByDate(holidays), [holidays]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (MonthCell | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
      const extras = getTamilCalendarExtras(dateStr, location.lat, location.lng, location.timezone);
      const festivals = computeTamilFestivals(dateStr, location.lat, location.lng, location.timezone, extras);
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
        festival: festivals.length > 0,
        festivalNames: festivals,
      });
    }
    return cells;
  }, [year, month, location.lat, location.lng, location.timezone, chart.moonSign.index]);

  const day: DayData = useMemo(() => {
    const panchangam = computePanchangam(selectedDate, location.lat, location.lng, location.timezone);
    const extras = getTamilCalendarExtras(selectedDate, location.lat, location.lng, location.timezone);
    const details = computeDayDetails(selectedDate, location.lat, location.lng, location.timezone, extras);
    const feed = holidayMap[selectedDate] || [];
    const computed: Holiday[] = details.festivals
      .filter((f) => !feed.some((h) => sameFestival(h.name, f.en)))
      .map((f) => ({ date: selectedDate, name: f.en, nameTa: f.ta, kind: 'observance' as const }));
    return {
      dateStr: selectedDate,
      panchangam,
      extras,
      details,
      tara: computeTarabala(chart.nakshatra.index, extras.nakshatraIdx),
      chandraAlert: extras.chandrashtamamRasiIdx === chart.moonSign.index,
      holidays: [...feed, ...computed],
      meta: extras.vratamType ? VRATAM_META[extras.vratamType as VratamType] : null,
    };
  }, [selectedDate, location.lat, location.lng, location.timezone, chart.nakshatra.index, chart.moonSign.index, holidayMap]);

  const monthTitle =
    lang === 'ta'
      ? `${GREG_MONTHS_TA[month]} ${year}`
      : new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const dated = monthCells.filter((c): c is MonthCell => c !== null);
  const firstTamilMonth = dated[0]?.tamilMonthTa || '';
  const lastTamilMonth = dated[dated.length - 1]?.tamilMonthTa || '';
  const tamilMonthSpan = firstTamilMonth === lastTamilMonth ? firstTamilMonth : `${firstTamilMonth} – ${lastTamilMonth}`;
  const tamilYearLabel = dated[0] ? (lang === 'ta' ? `${dated[0].tamilYearTa} வருடம்` : `${dated[0].tamilYearEn} year`) : '';

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`);
  };
  const goToday = () => {
    setYear(todayYear);
    setMonth(todayMonth);
    setSelectedDate(todayStr);
  };
  const viewingToday = year === todayYear && month === todayMonth && selectedDate === todayStr;

  // Swipe the month grid sideways to change month.
  const shiftRef = useRef(shiftMonth);
  shiftRef.current = shiftMonth;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -50) shiftRef.current(1);
        else if (g.dx > 50) shiftRef.current(-1);
      },
    })
  ).current;

  /** Step the selected day forward/back (used by the day sheet arrows), following month changes. */
  const shiftDay = (delta: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const n = new Date(y, m - 1, d + delta);
    setYear(n.getFullYear());
    setMonth(n.getMonth());
    setSelectedDate(localDateStr(n));
  };

  const openDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSheetOpen(true);
  };

  const bottomPad = 64 + Math.max(insets.bottom, 12) + 28;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomPad }]} showsVerticalScrollIndicator={false}>
        <Reveal>
          <CalendarSwitch current="calendar" />
        </Reveal>
        <Reveal delay={20}>
          <CalendarHeader
            tamilMonthSpan={tamilMonthSpan}
            monthTitle={monthTitle}
            tamilYearLabel={tamilYearLabel}
            watermark={dated[0]?.tamilMonthTa.slice(0, 1) ?? ''}
            locationLabel={location.label.split(',')[0]}
            viewingToday={viewingToday}
            onPrev={() => shiftMonth(-1)}
            onNext={() => shiftMonth(1)}
            onToday={goToday}
            onPickLocation={openLocationPicker}
          />
        </Reveal>

        <Reveal key={`${year}-${month}`} distance={8} duration={280}>
          <View {...swipe.panHandlers}>
          <DayGrid cells={monthCells} todayStr={todayStr} selectedDate={selectedDate} holidayMap={holidayMap} onSelect={openDay} />
          </View>
        </Reveal>

        <Reveal key={`sum-${selectedDate}`} distance={12} duration={320}>
          <DaySummary day={day} onPress={() => setSheetOpen(true)} />
        </Reveal>

        <Reveal key={`agenda-${year}-${month}-${holidays.length}`} delay={40} distance={10} duration={300}>
          <MonthAgenda cells={monthCells} holidayMap={holidayMap} onOpenDay={openDay} />
        </Reveal>

        <Reveal key={`shubha-${year}-${month}`} delay={60} distance={10} duration={320}>
          <ShubhaMuhurtham year={year} month={month} onOpenDay={openDay} />
        </Reveal>
      </ScrollView>

      <DaySheet visible={sheetOpen} onClose={() => setSheetOpen(false)} day={day} onShift={shiftDay} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingHorizontal: 14, paddingTop: 8, gap: 12 },
});
