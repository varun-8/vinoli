import { nakshatraAtLongitude } from './zodiacSegments';
import {
  GRAHAS,
  KARANA_NAMES,
  NAKSHATRAS,
  PlanetId,
  TITHI_NAMES,
  VARA_NAMES,
  YOGA_NAMES,
} from './constants';
import {
  addDaysStr,
  diffDays,
  getMoonrise,
  getSiderealPlanetPosition,
  getSunriseSunset,
  getTropicalPlanetLongitude,
  localDateOf,
  normalizeDeg,
} from './ephemeris';

export interface HoraiSlot {
  index: number;
  isDay: boolean;
  lord: PlanetId;
  lordEn: string;
  lordTa: string;
  startTime: string;
  endTime: string;
  quality: 'good' | 'neutral' | 'avoid';
  isCurrent: boolean;
}

export interface GowriSlot {
  index: number;
  nameEn: string;
  nameTa: string;
  startTime: string;
  endTime: string;
  quality: 'good' | 'avoid';
}

export interface PanchangamResult {
  dateStr: string;
  timezone: string;
  sunrise: string;
  sunset: string;
  vara: { en: string; ta: string; lord: PlanetId };
  tithi: { index: number; en: string; ta: string; pakshaEn: string; pakshaTa: string };
  nakshatra: { index: number; en: string; ta: string; lord: PlanetId };
  yoga: { index: number; en: string; ta: string };
  karana: { index: number; en: string; ta: string };
  rahuKalam: { start: string; end: string };
  yamagandam: { start: string; end: string };
  kuligai: { start: string; end: string };
  abhijit: { start: string; end: string };
  gowriNallaNeram: GowriSlot[];
  gowriNight: GowriSlot[];
  horai: HoraiSlot[];
}

function fmtTime(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

function getLocalWeekday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
}

// Chaldean planetary order for Horai: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon
const CHALDEAN_ORDER: PlanetId[] = ['Sa', 'Ju', 'Ma', 'Su', 'Ve', 'Me', 'Mo'];

// Standard Rahu Kalam, Yamagandam, Kuligai 1/8th daytime slot indices (0..7) by weekday (0=Sun..6=Sat)
const RAHU_SLOT = [7, 1, 6, 4, 5, 3, 2];
const YAMA_SLOT = [4, 3, 2, 1, 0, 6, 5];
const KULIGAI_SLOT = [6, 5, 4, 3, 2, 1, 0];

type GowriCode = 'U' | 'A' | 'V' | 'R' | 'L' | 'D' | 'S' | 'O';
const GOWRI_INFO: Record<GowriCode, { en: string; ta: string; quality: 'good' | 'avoid' }> = {
  U: { en: 'Uthi', ta: 'உத்தி', quality: 'good' },
  A: { en: 'Amirdha', ta: 'அமிர்தம்', quality: 'good' },
  V: { en: 'Visham', ta: 'விஷம்', quality: 'avoid' },
  R: { en: 'Rogam', ta: 'ரோகம்', quality: 'avoid' },
  L: { en: 'Laabam', ta: 'லாபம்', quality: 'good' },
  D: { en: 'Dhanam', ta: 'தனம்', quality: 'good' },
  S: { en: 'Sugam', ta: 'சுகம்', quality: 'good' },
  O: { en: 'Soram', ta: 'சோரம்', quality: 'avoid' },
};

// Traditional Gowri Panchangam sequences per weekday (0 = Sunday), 8 equal slots each.
const GOWRI_DAY: GowriCode[][] = [
  ['U', 'A', 'R', 'L', 'D', 'S', 'O', 'V'], // Sun
  ['A', 'V', 'R', 'L', 'D', 'S', 'O', 'U'], // Mon
  ['R', 'L', 'D', 'S', 'O', 'U', 'V', 'A'], // Tue
  ['L', 'D', 'S', 'O', 'V', 'U', 'A', 'R'], // Wed
  ['D', 'S', 'O', 'U', 'A', 'V', 'R', 'L'], // Thu
  ['S', 'O', 'U', 'V', 'A', 'R', 'L', 'D'], // Fri
  ['O', 'U', 'V', 'A', 'R', 'L', 'D', 'S'], // Sat
];
const GOWRI_NIGHT: GowriCode[][] = [
  ['D', 'S', 'O', 'V', 'U', 'A', 'R', 'L'], // Sun
  ['S', 'O', 'U', 'A', 'V', 'R', 'L', 'D'], // Mon
  ['O', 'U', 'V', 'A', 'R', 'L', 'D', 'S'], // Tue
  ['U', 'A', 'R', 'L', 'D', 'S', 'O', 'V'], // Wed
  ['A', 'V', 'R', 'L', 'D', 'S', 'O', 'U'], // Thu
  ['R', 'L', 'D', 'S', 'O', 'U', 'V', 'A'], // Fri
  ['L', 'D', 'S', 'O', 'U', 'V', 'A', 'R'], // Sat
];


/** Short-lived result cache: the same day/chart is asked for many times while screens open; flags like "current" stay fresh within the TTL. */
const panCache = new Map<string, {at: number; v: unknown}>();
function panMemo<T>(key: string, make: () => T): T {
  const now = Date.now();
  const hit = panCache.get(key);
  if (hit && now - hit.at < 60000) return hit.v as T;
  const v = make();
  if (panCache.size > 160) panCache.delete(panCache.keys().next().value as string);
  panCache.set(key, { at: now, v });
  return v;
}

export function computePanchangam(dateStr: string, lat: number, lng: number, timezone: string): PanchangamResult {
  return panMemo(`${dateStr}|${lat.toFixed(4)}|${lng.toFixed(4)}|${timezone}`, () => computePanchangamRaw(dateStr, lat, lng, timezone));
}

function computePanchangamRaw(dateStr: string, lat: number, lng: number, timezone: string): PanchangamResult {
  const { sunrise, sunset } = getSunriseSunset(dateStr, lat, lng, timezone);
  const now = new Date();
  const weekday = getLocalWeekday(dateStr);
  const vara = VARA_NAMES[weekday];

  // Compute Sun & Moon sidereal longitudes at sunrise
  const sunLon = getSiderealPlanetPosition('Su', sunrise, 'lahiri').longitude;
  const moonLon = getSiderealPlanetPosition('Mo', sunrise, 'lahiri').longitude;

  // Tithi (12° per tithi, 0..29)
  const diff = normalizeDeg(moonLon - sunLon);
  const tithiRaw = Math.floor(diff / 12); // 0..29
  const isShukla = tithiRaw < 15;
  const tithiIdx = tithiRaw === 14 ? 14 : tithiRaw === 29 ? 15 : tithiRaw % 15;
  const tithiInfo = TITHI_NAMES[tithiIdx];

  // Nakshatra (13°20' = 360/27)
  const nakIdx = nakshatraAtLongitude(moonLon).index;
  const nakInfo = NAKSHATRAS[nakIdx];

  // Yoga (Sun + Moon) / (360/27)
  const yogaIdx = Math.floor(normalizeDeg(sunLon + moonLon) / (360 / 27)) % 27;
  const yogaInfo = YOGA_NAMES[yogaIdx];

  // Karana (6° per karana)
  const karanaRaw = Math.floor(diff / 6);
  const karanaIdx = karanaRaw === 0 ? 10 : karanaRaw >= 57 ? (karanaRaw - 57 + 7) % 11 : (karanaRaw - 1) % 7;
  const karanaInfo = KARANA_NAMES[karanaIdx];

  // Daytime 8 equal segments
  const dayMs = sunset.getTime() - sunrise.getTime();
  const slot8Ms = dayMs / 8;

  const slotRange = (slotIdx: number) => ({
    start: fmtTime(new Date(sunrise.getTime() + slotIdx * slot8Ms), timezone),
    end: fmtTime(new Date(sunrise.getTime() + (slotIdx + 1) * slot8Ms), timezone),
  });

  const rahuKalam = slotRange(RAHU_SLOT[weekday]);
  const yamagandam = slotRange(YAMA_SLOT[weekday]);
  const kuligai = slotRange(KULIGAI_SLOT[weekday]);

  // Abhijit Muhurta (center 1/15th of daytime ~ 48 mins around solar noon)
  const midDay = sunrise.getTime() + dayMs / 2;
  const abhijitHalf = dayMs / 30;
  const abhijit = {
    start: fmtTime(new Date(midDay - abhijitHalf), timezone),
    end: fmtTime(new Date(midDay + abhijitHalf), timezone),
  };

  // Next-day sunrise (real, not +24h) for exact night length
  const nextDayStr = addDaysStr(dateStr, 1);
  const nextRise = getSunriseSunset(nextDayStr, lat, lng, timezone).sunrise;
  const nightLenMs = nextRise.getTime() - sunset.getTime();

  // Gowri Nalla Neram — day and night, 8 equal slots each, weekday-specific tables
  const buildGowri = (codes: GowriCode[], startMs: number, lenMs: number): GowriSlot[] =>
    codes.map((code, i) => {
      const g = GOWRI_INFO[code];
      return {
        index: i + 1,
        nameEn: g.en,
        nameTa: g.ta,
        startTime: fmtTime(new Date(startMs + (i * lenMs) / 8), timezone),
        endTime: fmtTime(new Date(startMs + ((i + 1) * lenMs) / 8), timezone),
        quality: g.quality,
      };
    });
  const gowriNallaNeram = buildGowri(GOWRI_DAY[weekday], sunrise.getTime(), dayMs);
  const gowriNight = buildGowri(GOWRI_NIGHT[weekday], sunset.getTime(), nightLenMs);

  // 24 Unequal Planetary Horai (12 day + 12 night)
  const nightMs = Math.max(8 * 3600 * 1000, nightLenMs);
  const dayHourMs = dayMs / 12;
  const nightHourMs = nightMs / 12;

  const startChaldeanIdx = CHALDEAN_ORDER.indexOf(vara.lord);
  const horai: HoraiSlot[] = [];

  for (let h = 0; h < 24; h++) {
    const isDay = h < 12;
    const startMs = isDay
      ? sunrise.getTime() + h * dayHourMs
      : sunset.getTime() + (h - 12) * nightHourMs;
    const endMs = isDay
      ? sunrise.getTime() + (h + 1) * dayHourMs
      : sunset.getTime() + (h - 11) * nightHourMs;
    const lord = CHALDEAN_ORDER[(startChaldeanIdx + h) % 7];
    const quality: HoraiSlot['quality'] =
      lord === 'Ju' || lord === 'Ve' || lord === 'Me' || lord === 'Mo'
        ? 'good'
        : lord === 'Sa' || lord === 'Ma'
          ? 'avoid'
          : 'neutral';

    horai.push({
      index: h + 1,
      isDay,
      lord,
      lordEn: GRAHAS[lord].en,
      lordTa: GRAHAS[lord].ta,
      startTime: fmtTime(new Date(startMs), timezone),
      endTime: fmtTime(new Date(endMs), timezone),
      quality,
      isCurrent: now.getTime() >= startMs && now.getTime() < endMs,
    });
  }

  return {
    dateStr,
    timezone,
    sunrise: fmtTime(sunrise, timezone),
    sunset: fmtTime(sunset, timezone),
    vara,
    tithi: {
      index: tithiIdx,
      en: tithiInfo.en,
      ta: tithiInfo.ta,
      pakshaEn: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
      pakshaTa: isShukla ? 'வளர்பிறை' : 'தேய்பிறை',
    },
    nakshatra: {
      index: nakIdx,
      en: nakInfo.en,
      ta: nakInfo.ta,
      lord: nakInfo.lord,
    },
    yoga: {
      index: yogaIdx,
      en: yogaInfo.en,
      ta: yogaInfo.ta,
    },
    karana: {
      index: karanaIdx,
      en: karanaInfo.en,
      ta: karanaInfo.ta,
    },
    rahuKalam,
    yamagandam,
    kuligai,
    abhijit,
    gowriNallaNeram,
    gowriNight,
    horai,
  };
}

const TAMIL_MONTHS = [
  { en: 'Chithirai', ta: 'சித்திரை' },
  { en: 'Vaikasi', ta: 'வைகாசி' },
  { en: 'Aani', ta: 'ஆனி' },
  { en: 'Aadi', ta: 'ஆடி' },
  { en: 'Aavani', ta: 'ஆவணி' },
  { en: 'Purattasi', ta: 'புரட்டாசி' },
  { en: 'Aippasi', ta: 'ஐப்பசி' },
  { en: 'Karthigai', ta: 'கார்த்திகை' },
  { en: 'Margazhi', ta: 'மார்கழி' },
  { en: 'Thai', ta: 'தை' },
  { en: 'Maasi', ta: 'மாசி' },
  { en: 'Panguni', ta: 'பங்குனி' },
];

const SOOLAM_BY_WEEKDAY = [
  { dirTa: 'மேற்கு', dirEn: 'West', remTa: 'வெல்லம்', remEn: 'Jaggery' },       // Sun
  { dirTa: 'கிழக்கு', dirEn: 'East', remTa: 'தயிர்', remEn: 'Curd' },          // Mon
  { dirTa: 'வடக்கு', dirEn: 'North', remTa: 'பால்', remEn: 'Milk' },          // Tue
  { dirTa: 'வடக்கு', dirEn: 'North', remTa: 'பால்', remEn: 'Milk' },          // Wed
  { dirTa: 'தெற்கு', dirEn: 'South', remTa: 'தைலம்', remEn: 'Sesame Oil' },  // Thu
  { dirTa: 'மேற்கு', dirEn: 'West', remTa: 'வெல்லம்', remEn: 'Jaggery' },      // Fri
  { dirTa: 'கிழக்கு', dirEn: 'East', remTa: 'நல்லெண்ணெய்', remEn: 'Oil' },   // Sat
];

const RASI_TA_SHORT = [
  'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி',
  'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
];

// 60-year Samvatsara cycle (Prabhava = 1, began 1987–88 CE)
const TAMIL_YEARS: { ta: string; en: string }[] = [
  ['பிரபவ', 'Prabhava'], ['விபவ', 'Vibhava'], ['சுக்ல', 'Sukla'], ['பிரமோதூத', 'Pramodoota'],
  ['பிரஜோத்பத்தி', 'Prajotpatti'], ['ஆங்கீரச', 'Angirasa'], ['ஸ்ரீமுக', 'Srimukha'], ['பவ', 'Bhava'],
  ['யுவ', 'Yuva'], ['தாது', 'Dhatri'], ['ஈஸ்வர', 'Isvara'], ['வெகுதான்ய', 'Bahudhanya'],
  ['பிரமாதி', 'Pramathi'], ['விக்கிரம', 'Vikrama'], ['விஷு', 'Vrisha'], ['சித்திரபானு', 'Chitrabhanu'],
  ['சுபானு', 'Subhanu'], ['தாரண', 'Tarana'], ['பார்த்திப', 'Parthiva'], ['விய', 'Vyaya'],
  ['சர்வஜித்', 'Sarvajit'], ['சர்வதாரி', 'Sarvadhari'], ['விரோதி', 'Virodhi'], ['விகிர்தி', 'Vikriti'],
  ['கர', 'Khara'], ['நந்தன', 'Nandana'], ['விஜய', 'Vijaya'], ['ஜய', 'Jaya'],
  ['மன்மத', 'Manmatha'], ['துன்முகி', 'Durmukhi'], ['ஹேவிளம்பி', 'Hevilambi'], ['விளம்பி', 'Vilambi'],
  ['விகாரி', 'Vikari'], ['சார்வரி', 'Sarvari'], ['பிலவ', 'Plava'], ['சுபகிருது', 'Subhakrit'],
  ['சோபகிருது', 'Sobhakrit'], ['குரோதி', 'Krodhi'], ['விசுவாவசு', 'Visvavasu'], ['பராபவ', 'Parabhava'],
  ['பிலவங்க', 'Plavanga'], ['கீலக', 'Kilaka'], ['சௌமிய', 'Saumya'], ['சாதாரண', 'Sadharana'],
  ['விரோதிகிருது', 'Virodhikrit'], ['பரிதாபி', 'Paridhavi'], ['பிரமாதீச', 'Pramadicha'], ['ஆனந்த', 'Ananda'],
  ['ராட்சச', 'Rakshasa'], ['நள', 'Nala'], ['பிங்கள', 'Pingala'], ['காளயுக்தி', 'Kalayukti'],
  ['சித்தார்த்தி', 'Siddharthi'], ['ரௌத்திரி', 'Raudri'], ['துன்மதி', 'Durmati'], ['துந்துபி', 'Dundubhi'],
  ['ருத்ரோத்காரி', 'Rudhirodgari'], ['ரக்தாட்சி', 'Raktakshi'], ['குரோதன', 'Krodhana'], ['அட்சய', 'Akshaya'],
].map(([ta, en]) => ({ ta, en }));

// Six Tamil seasons (Ritu), two months each from Chithirai
const TAMIL_RITUS = [
  { ta: 'இளவேனில்', en: 'Ilavenil (Spring)' },
  { ta: 'முதுவேனில்', en: 'Mudhuvenil (Summer)' },
  { ta: 'கார்', en: 'Kaar (Monsoon)' },
  { ta: 'கூதிர்', en: 'Koothir (Autumn)' },
  { ta: 'முன்பனி', en: 'Munpani (Early winter)' },
  { ta: 'பின்பனி', en: 'Pinpani (Late winter)' },
];

/** Tamil year (Samvatsara) for a Tamil month index (0 = Chithirai) and Gregorian date. */
export function getTamilYear(monthIdx: number, dateStr: string): { ta: string; en: string; number: number } {
  const [y, m] = dateStr.split('-').map(Number);
  // The Tamil year turns over at Chithirai 1 (mid-April). Thai–Panguni (and early-Jan Margazhi) belong to the previous year.
  const startYear = monthIdx >= 9 || (monthIdx === 8 && m === 1) ? y - 1 : y;
  const n = (((startYear - 1987) % 60) + 60) % 60;
  return { ...TAMIL_YEARS[n], number: n + 1 };
}

export interface TamilDayExtras {
  tamilYearTa: string;
  tamilYearEn: string;
  tamilMonthIdx: number;
  rituTa: string;
  rituEn: string;
  ayanaTa: string;
  ayanaEn: string;
  chandrashtamamRasiIdx: number;
  nakshatraIdx: number;
  tamilMonthTa: string;
  tamilMonthEn: string;
  tamilDay: number;
  chandrashtamamTa: string;
  soolamTa: string;
  pariharamTa: string;
  vratamTa?: string;
  vratamType?: 'purnima' | 'amavasya' | 'ekadashi' | 'pradosham' | 'shashthi' | 'chaturthi';
}

/** Raw tithi index 0..29 from the Moon–Sun elongation at an instant. */
function tithiRawAt(date: Date): number {
  const sun = getTropicalPlanetLongitude('Su', date);
  const moon = getTropicalPlanetLongitude('Mo', date);
  return Math.floor(normalizeDeg(moon - sun) / 12);
}

/**
 * Instant the Sun entered the sidereal sign containing it at `ref` (Sankranti), solved by Newton iteration.
 */
function findSankranti(ref: Date): Date {
  const first = getSiderealPlanetPosition('Su', ref, 'lahiri');
  const target = Math.floor(first.longitude / 30) * 30;
  let t = ref.getTime();
  for (let i = 0; i < 4; i++) {
    const pos = getSiderealPlanetPosition('Su', new Date(t), 'lahiri');
    let delta = pos.longitude - target;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const speed = pos.speed > 0.5 ? pos.speed : 0.9856;
    t -= (delta / speed) * 86400000;
  }
  return new Date(t);
}

const extrasCache = new Map<string, TamilDayExtras>();

export function getTamilCalendarExtras(
  dateStr: string,
  lat: number,
  lng: number,
  timezone: string
): TamilDayExtras {
  const cacheKey = `${dateStr}|${lat.toFixed(3)}|${lng.toFixed(3)}|${timezone}`;
  const cached = extrasCache.get(cacheKey);
  if (cached) return cached;

  const { sunrise, sunset } = getSunriseSunset(dateStr, lat, lng, timezone);
  const midday = new Date((sunrise.getTime() + sunset.getTime()) / 2);

  // --- Tamil solar month & date (Drik rule) ---
  // A Tamil month begins on the civil day in which the Sun's Sankranti occurs before sunset.
  // So the month of a day is the Sun's sign at that day's sunset, and the date counts civil days
  // since the day Sankranti was recognised.
  const sunAtSunset = getSiderealPlanetPosition('Su', sunset, 'lahiri').longitude;
  const sunSignIdx = Math.floor(sunAtSunset / 30) % 12;
  const tm = TAMIL_MONTHS[sunSignIdx];

  const sankranti = findSankranti(sunset);
  const sankrantiDay = localDateOf(sankranti, timezone);
  const sankrantiDaySunset = getSunriseSunset(sankrantiDay, lat, lng, timezone).sunset;
  const monthStartDay = sankranti.getTime() <= sankrantiDaySunset.getTime() ? sankrantiDay : addDaysStr(sankrantiDay, 1);
  const tamilDay = Math.max(1, diffDays(monthStartDay, dateStr) + 1);

  // --- Chandrashtamam (Moon in 8th from rasi) at sunrise ---
  const moonLonRise = getSiderealPlanetPosition('Mo', sunrise, 'lahiri').longitude;
  const moonSignIdx = Math.floor(moonLonRise / 30) % 12;
  const chandraRasiIdx = (moonSignIdx + 5) % 12;

  const weekday = getLocalWeekday(dateStr);
  const soolam = SOOLAM_BY_WEEKDAY[weekday];

  // --- Vratam days, each judged at its own traditional time ---
  const tithiSunrise = tithiRawAt(sunrise);
  const tithiMidday = tithiRawAt(midday);
  const tithiPradosha = tithiRawAt(new Date(sunset.getTime() + 45 * 60000)); // middle of pradosha kala
  const moonrise = getMoonrise(dateStr, lat, lng, timezone);
  const tithiMoonrise = tithiRawAt(moonrise ?? new Date(sunset.getTime() + 2 * 3600000));

  let vratamTa: string | undefined;
  let vratamType: TamilDayExtras['vratamType'];
  if (tithiMidday === 14) { vratamTa = 'பௌர்ணமி'; vratamType = 'purnima'; }
  else if (tithiMidday === 29) { vratamTa = 'அமாவாசை'; vratamType = 'amavasya'; }
  else if (tithiSunrise === 10 || tithiSunrise === 25) { vratamTa = 'ஏகாதசி'; vratamType = 'ekadashi'; }
  else if (tithiPradosha === 12 || tithiPradosha === 27) { vratamTa = 'பிரதோஷம்'; vratamType = 'pradosham'; }
  else if (tithiMoonrise === 18) { vratamTa = 'சங்கடஹர சதுர்த்தி'; vratamType = 'chaturthi'; }
  else if (tithiMidday === 5) { vratamTa = 'சஷ்டி'; vratamType = 'shashthi'; }

  const yr = getTamilYear(sunSignIdx, dateStr);
  // Uttarayanam: Thai–Aani, Dakshinayanam: Aadi–Margazhi
  const uttara = sunSignIdx >= 9 || sunSignIdx <= 2;

  const result: TamilDayExtras = {
    tamilYearTa: yr.ta,
    tamilYearEn: yr.en,
    tamilMonthIdx: sunSignIdx,
    rituTa: TAMIL_RITUS[Math.floor(sunSignIdx / 2)].ta,
    rituEn: TAMIL_RITUS[Math.floor(sunSignIdx / 2)].en,
    ayanaTa: uttara ? 'உத்தராயணம்' : 'தட்சிணாயனம்',
    ayanaEn: uttara ? 'Uttarayanam' : 'Dakshinayanam',
    chandrashtamamRasiIdx: chandraRasiIdx,
    nakshatraIdx: nakshatraAtLongitude(moonLonRise).index,
    tamilMonthTa: tm.ta,
    tamilMonthEn: tm.en,
    tamilDay,
    chandrashtamamTa: RASI_TA_SHORT[chandraRasiIdx],
    soolamTa: soolam.dirTa,
    pariharamTa: soolam.remTa,
    vratamTa,
    vratamType,
  };
  extrasCache.set(cacheKey, result);
  return result;
}
