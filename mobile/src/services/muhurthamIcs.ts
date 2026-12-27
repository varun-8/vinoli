import type { ShortlistedMuhurtham } from './muhurthamShortlist';
import { addDaysStr } from '../vedic/ephemeris';
import { MUHURTHAM_RULES } from '../vedic/muhurtham';

function escapeText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/** iCalendar lines fold at 75 octets, including the continuation space. */
function fold(line: string) {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const code = char.codePointAt(0)!;
    const length = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + length > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += length;
  }
  return result;
}

export function buildMuhurthamIcs(entries: ShortlistedMuhurtham[], lang: 'ta' | 'en', now = new Date()) {
  const ta = lang === 'ta';
  const stamp = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vinnoli//Muhurtham Shortlist//EN', 'CALSCALE:GREGORIAN'];
  for (const { id, activity, day, location } of entries) {
    const rule = MUHURTHAM_RULES[activity];
    const title = ta ? `${rule.nameTa} · முகூர்த்த நாள்` : `${rule.nameEn} · Muhurtham candidate`;
    const description = ta
      ? 'தேர்வு செய்யப்பட்ட நாள். நிகழ்ச்சிக்கான நேரத்தைத் தனியாக உறுதி செய்யவும்.'
      : 'Shortlisted date. Confirm an event time separately.';
    lines.push(
      'BEGIN:VEVENT', `UID:${encodeURIComponent(id)}@vinnoli`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day.dateStr.replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${addDaysStr(day.dateStr, 1).replace(/-/g, '')}`,
      `SUMMARY:${escapeText(title)}`, `LOCATION:${escapeText(location.label)}`,
      `DESCRIPTION:${escapeText(description)}`, 'TRANSP:TRANSPARENT', 'STATUS:TENTATIVE', 'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
