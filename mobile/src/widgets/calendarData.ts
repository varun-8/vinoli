import { addDaysStr, localDateOf, localDateTimeToUtc } from '../vedic/ephemeris';
import { computePanchangam, getTamilCalendarExtras } from '../vedic/panchangam';
import { findMuhurthamDays } from '../vedic/muhurtham';

export type CalendarWidgetMode = 'date' | 'panchangam' | 'muhurtham';

export type CalendarWidgetData = {
  heading: string;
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
  mode: CalendarWidgetMode = 'panchangam',
): { date: Date; props: CalendarWidgetData }[] {
  const { lat, lng, timezone, label } = location;
  const today = localDateOf(now, timezone);
  const city = label.split(',')[0].trim();
  const lookahead = 45;
  const candidates = mode === 'muhurtham'
    ? findMuhurthamDays('marriage', today, days + lookahead - 1, lat, lng, timezone)
      .filter(day => day.rating === 'excellent' || day.rating === 'good')
    : [];
  const entries = Array.from({ length: days }, (_, offset) => {
    const date = addDaysStr(today, offset);
    const timestamp = offset === 0 ? now : localDateTimeToUtc(date, '00:00', timezone);
    if (mode === 'muhurtham') {
      const until = addDaysStr(date, lookahead);
      const next = candidates.find(day => day.dateStr >= date && day.dateStr < until);
      const tamil = next && getTamilCalendarExtras(next.dateStr, lat, lng, timezone);
      return { date: timestamp, props: {
        heading: 'திருமண முகூர்த்தம்',
        date: next?.dateStr ?? '',
        tamilDate: tamil ? `${tamil.tamilMonthTa} ${tamil.tamilDay}` : 'நாள் கிடைக்கவில்லை',
        panchangam: next ? `பொதுவாகச் சாதகமான நாள் · ${next.weekdayTa}` : 'அடுத்த 45 நாட்களுக்குள்',
        rahu: '', city,
      } };
    }
    const tamil = getTamilCalendarExtras(date, lat, lng, timezone);
    const day = mode === 'panchangam' ? computePanchangam(date, lat, lng, timezone) : null;
    return {
      date: timestamp,
      props: {
        heading: day ? 'இன்றைய பஞ்சாங்கம்' : 'தமிழ் நாட்காட்டி',
        date, tamilDate: `${tamil.tamilMonthTa} ${tamil.tamilDay}`,
        panchangam: day ? `${day.tithi.ta} · ${day.nakshatra.ta}` : tamil.tamilYearTa,
        rahu: day ? `ராகு ${day.rahuKalam.start}–${day.rahuKalam.end}` : '',
        city,
      },
    };
  });
  if (days > 1) entries.push({
    date: localDateTimeToUtc(addDaysStr(today, days), '00:00', timezone),
    props: { heading: 'விண்ணொளி', date: '', tamilDate: 'செயலியைத் திறக்கவும்', panchangam: '', rahu: '', city: '' },
  });
  return entries;
}
