import { fetchWithTimeout } from './http';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string; // English name from the feed
  nameTa?: string;
  kind: 'public' | 'observance';
}

const FEED = 'https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics';

const TAMIL_NAMES: [RegExp, string][] = [
  [/pongal|makar sankranti/i, 'பொங்கல் / மகர சங்கராந்தி'],
  [/vishu|mesadi|tamil new year|puthandu/i, 'தமிழ்ப் புத்தாண்டு / விஷு'],
  [/diwali|deepavali/i, 'தீபாவளி'],
  [/ganesh chaturthi|vinayaka/i, 'விநாயகர் சதுர்த்தி'],
  [/navratri|navaratri/i, 'நவராத்திரி'],
  [/dussehra|vijaya ?dashami/i, 'விஜயதசமி'],
  [/maha ?shivaratri/i, 'மகா சிவராத்திரி'],
  [/onam|thiruvonam/i, 'ஓணம்'],
  [/krishna janmashtami|janmashtami/i, 'கிருஷ்ண ஜெயந்தி'],
  [/rama navami/i, 'ஸ்ரீ ராம நவமி'],
  [/holi/i, 'ஹோலி'],
  [/republic day/i, 'குடியரசு தினம்'],
  [/independence day/i, 'சுதந்திர தினம்'],
  [/gandhi jayanti/i, 'காந்தி ஜெயந்தி'],
  [/christmas/i, 'கிறிஸ்துமஸ்'],
  [/good friday/i, 'புனித வெள்ளி'],
  [/easter/i, 'ஈஸ்டர்'],
  [/eid|ramzan|ramadan/i, 'ரம்ஜான்'],
  [/bakrid|bakr-id|eid al-adha/i, 'பக்ரீத்'],
  [/muharram/i, 'முஹர்ரம்'],
  [/new year/i, 'புத்தாண்டு'],
  [/hanuman jayanti/i, 'ஹனுமான் ஜெயந்தி'],
  [/raksha bandhan/i, 'ரக்ஷா பந்தன்'],
  [/guru nanak/i, 'குருநானக் ஜெயந்தி'],
  [/buddha purnima/i, 'புத்த பூர்ணிமா'],
  [/mahavir/i, 'மகாவீர் ஜெயந்தி'],
  [/ambedkar/i, 'அம்பேத்கர் ஜெயந்தி'],
  [/labou?r day|may day/i, 'தொழிலாளர் தினம்'],
];

function unfold(text: string): string[] {
  return text.replace(/\r/g, '').replace(/\n[ \t]/g, '').split('\n');
}

export function parseIcs(text: string): Holiday[] {
  const out: Holiday[] = [];
  let cur: { date?: string; name?: string; desc?: string } | null = null;
  for (const line of unfold(text)) {
    if (line.startsWith('BEGIN:VEVENT')) cur = {};
    else if (line.startsWith('END:VEVENT')) {
      if (cur?.date && cur.name) {
        const name = cur.name.replace(/\,/g, ',').trim();
        const kind = /public holiday/i.test(cur.desc || '') ? 'public' : 'observance';
        const ta = TAMIL_NAMES.find(([re]) => re.test(name))?.[1];
        out.push({ date: cur.date, name, nameTa: ta, kind });
      }
      cur = null;
    } else if (cur) {
      if (line.startsWith('DTSTART')) {
        const m = line.match(/(\d{4})(\d{2})(\d{2})/);
        if (m) cur.date = `${m[1]}-${m[2]}-${m[3]}`;
      } else if (line.startsWith('SUMMARY')) cur.name = line.slice(line.indexOf(':') + 1);
      else if (line.startsWith('DESCRIPTION')) cur.desc = line.slice(line.indexOf(':') + 1);
    }
  }
  return out;
}

const CACHE_KEY = 'vinnoli_holidays_v1';
const TTL = 1000 * 60 * 60 * 24; // refresh at most once a day
let memo: Holiday[] | null = null;
let memoAt = 0;

/**
 * India holidays/festivals. Served from memory/cache while fresh (under a day old), otherwise re-fetched;
 * falls back to the last good copy when offline or blocked. Pass `force` to bypass the freshness check.
 */
let pending: Promise<Holiday[]> | null = null;

/** Concurrent callers (Home warm-up, Calendar) share one read/fetch. */
export function loadIndiaHolidays(force = false): Promise<Holiday[]> {
  if (memo && !force && Date.now() - memoAt < TTL) return Promise.resolve(memo);
  if (pending && !force) return pending;
  const run = loadHolidaysUncached(force).finally(() => {
    if (pending === run) pending = null;
  });
  pending = run;
  return run;
}

async function loadHolidaysUncached(force: boolean): Promise<Holiday[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as { at: number; items: Holiday[] };
      if (c.items.length) {
        if (!force && Date.now() - c.at < TTL) {
          memo = c.items;
          memoAt = c.at;
          return memo;
        }
        memo = memo ?? c.items; // stale fallback, refreshed below
      }
    }
  } catch {
    // ignore
  }
  try {
    const res = await fetchWithTimeout(FEED, {}, 12000);
    if (res.ok) {
      const items = parseIcs(await res.text());
      if (items.length) {
        memo = items;
        memoAt = Date.now();
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ at: memoAt, items })).catch(() => {});
      }
    }
  } catch {
    // offline / CORS on web: calendar still works with built-in vratams
  }
  return memo || [];
}

export function holidaysByDate(items: Holiday[]): Record<string, Holiday[]> {
  const map: Record<string, Holiday[]> = {};
  for (const h of items) (map[h.date] ||= []).push(h);
  return map;
}
