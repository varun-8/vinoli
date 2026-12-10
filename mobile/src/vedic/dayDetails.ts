import * as Astronomy from 'astronomy-engine';
import { KARANA_NAMES, NAKSHATRAS, RASIS, TITHI_NAMES, YOGA_NAMES } from './constants';
import {
  getMoonrise,
  getSiderealPlanetPosition,
  getSunriseSunset,
  getTropicalPlanetLongitude,
  localDateOf,
  localDateTimeToUtc,
  normalizeDeg,
} from './ephemeris';

const NAK = 360 / 27;

export interface ElementEnd {
  /** Local clock time the current element ends, e.g. "02:32 PM" (adds "(+1)" when on the next day). */
  until: string;
  nextEn: string;
  nextTa: string;
}

export interface DayDetails {
  moonrise: string | null;
  moonset: string | null;
  sunset: string;
  dayLength: string;
  brahma: { start: string; end: string };
  tithiEnd: ElementEnd;
  nakshatraEnd: ElementEnd;
  yogaEnd: ElementEnd;
  karanaEnd: ElementEnd;
  festivals: { ta: string; en: string }[];
  /** Sidereal sign the Moon occupies at sunrise (Chandra rasi of the day). */
  moonRasi: { ta: string; en: string };
  /** Nakshatra (and pada 1–4) the Sun is travelling through at sunrise. */
  sunNakshatra: { ta: string; en: string; pada: number };
  /** True during Agni Nakshatram (Kathiri Veyil): Sun from Bharani pada 3 to Rohini pada 1. */
  agniNakshatram: boolean;
  /** Amrita Siddha Yogam: a favourable weekday + nakshatra pairing at sunrise. */
  amritaSiddha: boolean;
  /** Year counts used in Tamil almanacs. */
  eras: { shaka: number; kali: number; valluvar: number };
}

/** Weekday (0 = Sunday) → nakshatra index forming Amrita Siddha Yogam. */
const AMRITA_SIDDHA_NAK = [12, 4, 0, 16, 7, 26, 3];

function fmt(date: Date, tz: string, refDate: string): string {
  let s: string;
  try {
    s = new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
  } catch {
    s = date.toISOString().slice(11, 16);
  }
  return localDateOf(date, tz) > refDate ? `${s} (+1)` : s;
}

const tithiRaw = (d: Date) => Math.floor(normalizeDeg(getTropicalPlanetLongitude('Mo', d) - getTropicalPlanetLongitude('Su', d)) / 12);
const nakIndex = (d: Date) => Math.floor(getSiderealPlanetPosition('Mo', d, 'lahiri').longitude / NAK) % 27;
const yogaIndex = (d: Date) =>
  Math.floor(
    normalizeDeg(getSiderealPlanetPosition('Su', d, 'lahiri').longitude + getSiderealPlanetPosition('Mo', d, 'lahiri').longitude) / NAK
  ) % 27;
const karanaRaw = (d: Date) => Math.floor(normalizeDeg(getTropicalPlanetLongitude('Mo', d) - getTropicalPlanetLongitude('Su', d)) / 6);

/** First instant after `from` at which `fn` changes value (coarse scan + bisection). */
function nextChange(from: Date, fn: (d: Date) => number, stepMin: number, maxHours = 40): Date {
  const v0 = fn(from);
  let lo = from.getTime();
  const step = stepMin * 60000;
  let hi = lo;
  for (let t = lo + step; t <= lo + maxHours * 3600000; t += step) {
    if (fn(new Date(t)) !== v0) {
      hi = t;
      break;
    }
    lo = t;
  }
  if (hi === from.getTime()) return new Date(lo);
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (fn(new Date(mid)) === v0) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

const tithiName = (raw: number) => {
  const i = raw === 14 ? 14 : raw === 29 ? 15 : raw % 15;
  return TITHI_NAMES[i];
};
const karanaName = (raw: number) => {
  const i = raw === 0 ? 10 : raw >= 57 ? (raw - 57 + 7) % 11 : (raw - 1) % 7;
  return KARANA_NAMES[i];
};

function getMoonset(dateStr: string, lat: number, lng: number, tz: string): Date | null {
  const start = localDateTimeToUtc(dateStr, '00:00', tz);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Moon, new Astronomy.Observer(lat, lng, 0), -1, start, 1);
  return set ? set.date : null;
}

export interface FestivalCtx {
  tamilMonthIdx: number;
  tamilDay: number;
}

/**
 * Tamil festivals that follow from the Tamil solar month + tithi/nakshatra rules.
 * Nationally-observed holidays are covered by the online holiday feed; this fills in the Tamil-specific ones.
 */
export function computeTamilFestivals(
  dateStr: string,
  lat: number,
  lng: number,
  tz: string,
  ctx: FestivalCtx
): { ta: string; en: string }[] {
  const out: { ta: string; en: string }[] = [];
  const m = ctx.tamilMonthIdx; // 0 Chithirai … 11 Panguni
  const d = ctx.tamilDay;
  const add = (ta: string, en: string) => out.push({ ta, en });

  if (m === 0 && d === 1) add('தமிழ்ப் புத்தாண்டு (சித்திரை 1)', 'Tamil New Year (Puthandu)');
  if (m === 9 && d === 1) add('தைப் பொங்கல்', 'Thai Pongal');
  if (m === 9 && d === 2) add('மாட்டுப் பொங்கல்', 'Mattu Pongal');
  if (m === 9 && d === 3) add('காணும் பொங்கல்', 'Kaanum Pongal');
  if (m === 3 && d === 1) add('ஆடிப் பிறப்பு', 'Aadi Pirappu');
  if (m === 3 && d === 18) add('ஆடிப் பெருக்கு', 'Aadi Perukku');
  if (m === 8 && d === 1) add('மார்கழி மாதப் பிறப்பு', 'Margazhi month begins');

  const { sunrise, sunset } = getSunriseSunset(dateStr, lat, lng, tz);
  const midday = new Date((sunrise.getTime() + sunset.getTime()) / 2);
  const tMid = tithiRaw(midday);
  const tRise = tithiRaw(sunrise);
  const nRise = nakIndex(sunrise);
  const nDusk = nakIndex(new Date(sunset.getTime() + 30 * 60000));
  const tLate = tithiRaw(new Date(sunset.getTime() + 5 * 3600000));

  if (m === 9 && nRise === 7 && (tMid === 13 || tMid === 14 || tMid === 12)) add('தைப்பூசம்', 'Thai Poosam');
  if (m === 11 && nRise === 11 && (tMid === 13 || tMid === 14 || tMid === 12)) add('பங்குனி உத்திரம்', 'Panguni Uthiram');
  if (m === 1 && nRise === 15 && (tMid === 13 || tMid === 14 || tMid === 12)) add('வைகாசி விசாகம்', 'Vaikasi Visakam');
  if (m === 7 && nDusk === 2 && (tMid === 13 || tMid === 14 || tMid === 12)) add('திருக்கார்த்திகை தீபம்', 'Karthigai Deepam');
  if (m === 3 && nRise === 2) add('ஆடிக் கிருத்திகை', 'Aadi Krithigai');
  if (m === 8 && nRise === 5) add('திருவாதிரை', 'Thiruvathirai (Arudra)');
  if (m === 4 && tMid === 3) add('விநாயகர் சதுர்த்தி', 'Vinayagar Chathurthi');
  if (m === 6 && tMid === 5) add('கந்த சஷ்டி (சூரசம்ஹாரம்)', 'Kanda Sashti – Soorasamharam');
  if (m === 10 && tLate === 28) add('மகா சிவராத்திரி', 'Maha Shivaratri');
  if (m === 6 && tRise === 28) add('தீபாவளி (நரக சதுர்த்தசி)', 'Deepavali (Naraka Chaturdashi)');
  if (m === 5 && tRise === 0) add('நவராத்திரி ஆரம்பம்', 'Navaratri begins');
  if (m === 5 && tMid === 8) add('ஆயுத பூஜை / சரஸ்வதி பூஜை', 'Ayudha / Saraswati Pooja');
  if (m === 5 && tMid === 9) add('விஜயதசமி', 'Vijayadashami');
  return out;
}


/** Short-lived result cache: the same day/chart is asked for many times while screens open; flags like "current" stay fresh within the TTL. */
const ddCache = new Map<string, {at: number; v: unknown}>();
function ddMemo<T>(key: string, make: () => T): T {
  const now = Date.now();
  const hit = ddCache.get(key);
  if (hit && now - hit.at < 60000) return hit.v as T;
  const v = make();
  if (ddCache.size > 160) ddCache.delete(ddCache.keys().next().value as string);
  ddCache.set(key, { at: now, v });
  return v;
}

export function computeDayDetails(dateStr: string, lat: number, lng: number, tz: string, ctx: FestivalCtx): DayDetails {
  return ddMemo(`${dateStr}|${lat.toFixed(4)}|${lng.toFixed(4)}|${tz}`, () => computeDayDetailsRaw(dateStr, lat, lng, tz, ctx));
}

function computeDayDetailsRaw(dateStr: string, lat: number, lng: number, tz: string, ctx: FestivalCtx): DayDetails {
  const { sunrise, sunset } = getSunriseSunset(dateStr, lat, lng, tz);
  const f = (d: Date) => fmt(d, tz, dateStr);

  const mr = getMoonrise(dateStr, lat, lng, tz);
  const ms = getMoonset(dateStr, lat, lng, tz);

  const dayMin = Math.round((sunset.getTime() - sunrise.getTime()) / 60000);
  const brahmaStart = new Date(sunrise.getTime() - 96 * 60000);
  const brahmaEnd = new Date(sunrise.getTime() - 48 * 60000);

  const tEnd = nextChange(sunrise, tithiRaw, 30);
  const nEnd = nextChange(sunrise, nakIndex, 30);
  const yEnd = nextChange(sunrise, yogaIndex, 30);
  const kEnd = nextChange(sunrise, karanaRaw, 20);

  const tNext = tithiName((tithiRaw(sunrise) + 1) % 30);
  const nNext = NAKSHATRAS[(nakIndex(sunrise) + 1) % 27];
  const yNext = YOGA_NAMES[(yogaIndex(sunrise) + 1) % 27];
  const kNext = karanaName((karanaRaw(sunrise) + 1) % 60);

  const moonLon = getSiderealPlanetPosition('Mo', sunrise, 'lahiri').longitude;
  const sunLon = getSiderealPlanetPosition('Su', sunrise, 'lahiri').longitude;
  const moonRasi = RASIS[Math.floor(moonLon / 30) % 12];
  const sunNakIdx = Math.floor(sunLon / NAK) % 27;
  const sunPada = Math.floor((sunLon % NAK) / (NAK / 4)) + 1;
  const [yy, mm] = dateStr.split('-').map(Number);
  // The Tamil year turns over at Chithirai 1; Thai–Panguni (and early-January Margazhi) belong to the previous one.
  const tamilStartYear = ctx.tamilMonthIdx >= 9 || (ctx.tamilMonthIdx === 8 && mm === 1) ? yy - 1 : yy;
  const weekday = new Date(Date.UTC(yy, mm - 1, Number(dateStr.slice(8)))).getUTCDay();

  return {
    moonRasi: { ta: moonRasi.ta, en: moonRasi.en },
    sunNakshatra: { ta: NAKSHATRAS[sunNakIdx].ta, en: NAKSHATRAS[sunNakIdx].en, pada: sunPada },
    agniNakshatram: sunLon >= 20 && sunLon < 43.3333,
    amritaSiddha: nakIndex(sunrise) === AMRITA_SIDDHA_NAK[weekday],
    eras: { shaka: tamilStartYear - 78, kali: tamilStartYear + 3101, valluvar: yy + 31 },
    moonrise: mr ? f(mr) : null,
    moonset: ms ? f(ms) : null,
    sunset: f(sunset),
    dayLength: `${Math.floor(dayMin / 60)}h ${dayMin % 60}m`,
    brahma: { start: f(brahmaStart), end: f(brahmaEnd) },
    tithiEnd: { until: f(tEnd), nextEn: tNext.en, nextTa: tNext.ta },
    nakshatraEnd: { until: f(nEnd), nextEn: nNext.en, nextTa: nNext.ta },
    yogaEnd: { until: f(yEnd), nextEn: yNext.en, nextTa: yNext.ta },
    karanaEnd: { until: f(kEnd), nextEn: kNext.en, nextTa: kNext.ta },
    festivals: computeTamilFestivals(dateStr, lat, lng, tz, ctx),
  };
}
