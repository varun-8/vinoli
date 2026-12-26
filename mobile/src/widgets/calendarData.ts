import { addDaysStr, localDateOf, localDateTimeToUtc } from '../vedic/ephemeris';
import { computePanchangam, getTamilCalendarExtras } from '../vedic/panchangam';

export type CalendarWidgetData = {
  date: string;
  tamilDate: string;
  panchangam: string;
  rahu: string;
  city: string;
};

export function calendarWidgetTimeline(
  now: Date,
  location: { lat: number; lng: number; timezone: string; label: string },
  days: number,
) {
  const { lat, lng, timezone, label } = location;
  const today = localDateOf(now, timezone);
  const entries = Array.from({ length: days }, (_, offset) => {
    const date = addDaysStr(today, offset);
    const tamil = getTamilCalendarExtras(date, lat, lng, timezone);
    const day = computePanchangam(date, lat, lng, timezone);
    return {
      date: offset === 0 ? now : localDateTimeToUtc(date, '00:00', timezone),
      props: {
        date, tamilDate: `${tamil.tamilMonthTa} ${tamil.tamilDay}`,
        panchangam: `${day.tithi.ta} · ${day.nakshatra.ta}`,
        rahu: `ராகு ${day.rahuKalam.start}–${day.rahuKalam.end}`,
        city: label.split(',')[0].trim(),
      },
    };
  });
  if (days > 1) entries.push({
    date: localDateTimeToUtc(addDaysStr(today, days), '00:00', timezone),
    props: { date: '', tamilDate: 'விண்ணொளியைத் திறக்கவும்', panchangam: '', rahu: '', city: '' },
  });
  return entries;
}
