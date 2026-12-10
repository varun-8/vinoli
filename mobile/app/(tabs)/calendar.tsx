import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { ArrowRight, Moon, Sparkles, Sun } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVinnoli } from '../../src/context/AppContext';
import { computePanchangam, getTamilCalendarExtras } from '../../src/vedic/panchangam';
import { computeDayDetails, computeTamilFestivals } from '../../src/vedic/dayDetails';
import { computeTarabala } from '../../src/vedic/findings';
import { Holiday, holidaysByDate, loadIndiaHolidays } from '../../src/services/holidays';
import { Card, Reveal } from '../../src/components/ui';
import { CalendarHeader } from '../../src/components/calendar/CalendarHeader';
import { SwipeDeck, SwipeDeckHandle } from '../../src/components/SwipeDeck';
import { MonthPicker } from '../../src/components/calendar/MonthPicker';
import { DayGrid } from '../../src/components/calendar/DayGrid';
import { DaySheet } from '../../src/components/calendar/DaySheet';
import { DayData, MonthCell, VRATAM_EMOJI, VRATAM_META, VratamType, localDateStr, pad } from '../../src/components/calendar/meta';
import { useToday } from '../../src/components/calendar/useToday';

const FESTIVAL_KEYS = ['pongal', 'diwali|deepavali', 'ganesh|vinayag', 'navratri|navaratri', 'dussehra|vijayadashami|vijaya', 'shivaratri', 'puthandu|tamil new year'];
const sameFestival = (a: string, b: string) => FESTIVAL_KEYS.some((k) => new RegExp(k, 'i').test(a) && new RegExp(k, 'i').test(b));

const GREG_MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];

export default function TamilCalendarScreen() {
  const { lang, theme, t, chart, location, openLocationPicker } = useVinnoli();
  const insets = useSafeAreaInsets();

  const todayStr = useToday();
  const todayYear = Number(todayStr.slice(0, 4));
  const todayMonth = Number(todayStr.slice(5, 7)) - 1;
  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const deck = useRef<SwipeDeckHandle>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  // Holiday feed: load on open, and re-check (once a day at most) whenever the app comes back to the foreground.
  useEffect(() => {
    let alive = true;
    const load = () => loadIndiaHolidays().then((h) => alive && setHolidays(h)).catch(() => {});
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

  const MONTH_BASE = 1900;
  const monthIndex = (year - MONTH_BASE) * 12 + month;
  const gotoMonth = (y: number, m: number) => {
    setYear(y);
    setMonth(m);
    setSelectedDate(`${y}-${pad(m + 1)}-01`);
  };
  const goToday = () => {
    setYear(todayYear);
    setMonth(todayMonth);
    setSelectedDate(todayStr);
  };
  const viewingToday = year === todayYear && month === todayMonth && selectedDate === todayStr;
  const monthNames =
    lang === 'ta' ? GREG_MONTHS_TA : Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));
  const shortName = (m: number) => {
    const n = monthNames[((m % 12) + 12) % 12];
    return lang === 'ta' ? n.slice(0, 4) : n.slice(0, 3);
  };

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

  /** Festival and vratam days of the shown month (from today on, when it is the current month). */
  const highlights = useMemo(() => {
    const rows: { dateStr: string; day: number; emoji: string; name: string }[] = [];
    for (const c of dated) {
      if (c.dateStr < todayStr) continue;
      const fest = c.festivalNames?.[0];
      if (fest) rows.push({ dateStr: c.dateStr, day: c.day, emoji: '🎉', name: lang === 'ta' ? fest.ta : fest.en });
      else if (c.vratamType) {
        const m = VRATAM_META[c.vratamType as VratamType];
        rows.push({ dateStr: c.dateStr, day: c.day, emoji: VRATAM_EMOJI[c.vratamType as VratamType] ?? '🪔', name: lang === 'ta' ? m.nameTa : m.nameEn });
      }
    }
    return rows.slice(0, 8);
  }, [dated, todayStr, lang]);

  const bottomPad = 64 + Math.max(insets.bottom, 12) + 28;

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomPad }]} showsVerticalScrollIndicator={false}>
        <Reveal delay={20}>
          <CalendarHeader
            tamilMonthSpan={tamilMonthSpan}
            monthTitle={monthTitle}
            tamilYearLabel={tamilYearLabel}
            watermark={dated[0]?.tamilMonthTa.slice(0, 1) ?? ''}
            locationLabel={location.label.split(',')[0]}
            viewingToday={viewingToday}
            onPrev={() => deck.current?.go(-1)}
            onNext={() => deck.current?.go(1)}
            onPickMonth={() => setPickerOpen(true)}
            prevLabel={shortName(month - 1)}
            nextLabel={shortName(month + 1)}
            onToday={goToday}
            onPickLocation={openLocationPicker}
          />
        </Reveal>

        <SwipeDeck
          deckRef={deck}
          index={monthIndex}
          count={(2100 - MONTH_BASE) * 12}
          onIndexChange={(i) => gotoMonth(MONTH_BASE + Math.floor(i / 12), i % 12)}
        >
          <DayGrid cells={monthCells} todayStr={todayStr} selectedDate={selectedDate} holidayMap={holidayMap} onSelect={openDay} />
        </SwipeDeck>

        <Reveal delay={40} distance={10}>
          <Pressable onPress={() => setSheetOpen(true)} accessibilityRole="button">
            <Card style={[styles.summaryCard, { borderLeftWidth: 4, borderLeftColor: day.chandraAlert ? theme.rose : theme.accentBlue }]}>
              <View style={styles.summaryTop}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.summaryOver, { color: theme.accentBlue }]}>
                    {selectedDate === todayStr ? t('இன்றைய சுருக்கம்', 'TODAY AT A GLANCE') : selectedDate} · {lang === 'ta' ? day.extras.rituTa : day.extras.rituEn}
                  </Text>
                  <Text style={[styles.summaryTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {lang === 'ta' ? day.extras.tamilMonthTa : day.extras.tamilMonthEn} {day.extras.tamilDay} · {lang === 'ta' ? day.panchangam.vara.ta : day.panchangam.vara.en}
                  </Text>
                </View>
                <View style={[styles.summaryBtn, { backgroundColor: theme.accentBlueSoft }]}>
                  <Text style={{ color: theme.accentBlue, fontSize: 11.5, fontWeight: '800' }}>{t('முழு விபரம்', 'Details')}</Text>
                  <ArrowRight size={13} color={theme.accentBlue} />
                </View>
              </View>
              <View style={styles.summaryPills}>
                <View style={[styles.summaryPill, { backgroundColor: theme.bgSubtle }]}>
                  <Sparkles size={12} color={theme.gold} />
                  <Text style={[styles.summaryPillTxt, { color: theme.textPrimary }]} numberOfLines={1}>
                    {lang === 'ta' ? day.panchangam.nakshatra.ta : day.panchangam.nakshatra.en}
                  </Text>
                </View>
                <View style={[styles.summaryPill, { backgroundColor: theme.bgSubtle }]}>
                  <Moon size={12} color={theme.accentBlue} />
                  <Text style={[styles.summaryPillTxt, { color: theme.textPrimary }]} numberOfLines={1}>
                    {lang === 'ta' ? day.panchangam.tithi.ta : day.panchangam.tithi.en}
                  </Text>
                </View>
                <View style={[styles.summaryPill, { backgroundColor: theme.bgSubtle }]}>
                  <Sun size={12} color={theme.amber} />
                  <Text style={[styles.summaryPillTxt, { color: theme.textPrimary }]} numberOfLines={1}>
                    {day.panchangam.sunrise}
                  </Text>
                </View>
              </View>
            </Card>
          </Pressable>
        </Reveal>

        {highlights.length > 0 ? (
          <Reveal delay={80} distance={10}>
            <Card style={styles.hiCard}>
              <Text style={[styles.hiCap, { color: theme.textMuted }]}>{t('இந்த மாதத்தில்', 'COMING UP THIS MONTH')}</Text>
              {highlights.map((h) => (
                <Pressable key={h.dateStr} onPress={() => openDay(h.dateStr)} accessibilityRole="button" style={styles.hiRow}>
                  <View style={[styles.hiDay, { backgroundColor: h.dateStr === todayStr ? theme.accentBlue : theme.bgSubtle }]}>
                    <Text style={[styles.hiDayTxt, { color: h.dateStr === todayStr ? '#FFF' : theme.textPrimary }]}>{h.day}</Text>
                  </View>
                  <Text style={[styles.hiName, { color: theme.textPrimary }]} numberOfLines={2}>
                    {h.emoji} {h.name}
                  </Text>
                </Pressable>
              ))}
            </Card>
          </Reveal>
        ) : null}
      </ScrollView>

      <MonthPicker
        visible={pickerOpen}
        year={year}
        month={month}
        todayYear={todayYear}
        todayMonth={todayMonth}
        monthNames={monthNames}
        onPick={(y, m) => {
          gotoMonth(y, m);
          setPickerOpen(false);
        }}
        onToday={() => {
          goToday();
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
      <DaySheet visible={sheetOpen} onClose={() => setSheetOpen(false)} day={day} onShift={shiftDay} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingHorizontal: 14, paddingTop: 8, gap: 12 },
  summaryCard: { padding: 14, gap: 10 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryOver: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  summaryTitle: { fontSize: 16, fontWeight: '800' },
  summaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 12, minHeight: 36 },
  summaryPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  summaryPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  hiCard: { padding: 14, gap: 4 },
  hiCap: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9, marginBottom: 4 },
  hiRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  hiDay: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  hiDayTxt: { fontSize: 14, fontWeight: '800' },
  hiName: { flex: 1, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  summaryPillTxt: { fontSize: 11.5, fontWeight: '700' },
});
