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
  getSiderealPlanetPosition,
  getSunriseSunset,
  localDateTimeToUtc,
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

const GOWRI_DAY_CYCLE: { en: string; ta: string; quality: 'good' | 'avoid' }[][] = [
  // Sun
  [
    { en: 'Udhayam', ta: 'உதயம்', quality: 'good' },
    { en: 'Amirtham', ta: 'அமிர்தம்', quality: 'good' },
    { en: 'Rogam', ta: 'ரோகம்', quality: 'avoid' },
    { en: 'Laabam', ta: 'லாபம்', quality: 'good' },
    { en: 'Dhanam', ta: 'தனம்', quality: 'good' },
    { en: 'Sugam', ta: 'சுகம்', quality: 'good' },
    { en: 'Kantagam', ta: 'கண்டகம்', quality: 'avoid' },
    { en: 'Soram', ta: 'சோரம்', quality: 'avoid' },
  ],
];

export function computePanchangam(
  dateStr: string,
  lat: number,
  lng: number,
  timezone: string
): PanchangamResult {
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
  const nakIdx = Math.floor(moonLon / (360 / 27)) % 27;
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

  // Gowri Nalla Neram (8 daytime segments shifted by weekday)
  const baseGowri = GOWRI_DAY_CYCLE[0];
  const gowriNallaNeram: GowriSlot[] = Array.from({ length: 8 }, (_, i) => {
    const g = baseGowri[(i + weekday) % 8];
    const r = slotRange(i);
    return {
      index: i + 1,
      nameEn: g.en,
      nameTa: g.ta,
      startTime: r.start,
      endTime: r.end,
      quality: g.quality,
    };
  });

  // 24 Unequal Planetary Horai (12 day + 12 night)
  const nextMidnight = new Date(localDateTimeToUtc(dateStr, '00:00', timezone).getTime() + 24 * 3600 * 1000);
  const nextRise = new Date(sunrise.getTime() + 24 * 3600 * 1000);
  const nightMs = Math.max(8 * 3600 * 1000, nextRise.getTime() - sunset.getTime());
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

  void nextMidnight;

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
  { en: 'Aippasi', ta: 'அப்பசி' },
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

export interface TamilDayExtras {
  tamilMonthTa: string;
  tamilMonthEn: string;
  tamilDay: number;
  chandrashtamamTa: string;
  soolamTa: string;
  pariharamTa: string;
  vratamTa?: string;
  vratamType?: 'purnima' | 'amavasya' | 'ekadashi' | 'pradosham' | 'shashthi' | 'chaturthi';
}

export function getTamilCalendarExtras(
  dateStr: string,
  lat: number,
  lng: number,
  timezone: string
): TamilDayExtras {
  const { sunrise } = getSunriseSunset(dateStr, lat, lng, timezone);
  const sunLon = getSiderealPlanetPosition('Su', sunrise, 'lahiri').longitude;
  const moonLon = getSiderealPlanetPosition('Mo', sunrise, 'lahiri').longitude;

  // Tamil solar month is determined by Sun's sidereal sign (0=Aries=Chithirai .. 11=Pisces=Panguni)
  const sunSignIdx = Math.floor(sunLon / 30) % 12;
  const tamilDay = Math.floor(sunLon % 30) + 1;
  const tm = TAMIL_MONTHS[sunSignIdx];

  // Moon sign & Chandrashtamam (8th Rasi from Moon? Actually Chandrashtamam is the Rasi for which today's Moon is in the 8th house: (moonSign + 5) % 12)
  const moonSignIdx = Math.floor(moonLon / 30) % 12;
  const chandraRasiIdx = (moonSignIdx + 5) % 12;

  const weekday = getLocalWeekday(dateStr);
  const soolam = SOOLAM_BY_WEEKDAY[weekday];

  // Tithi raw 0..29 for special Vratam days
  const diff = normalizeDeg(moonLon - sunLon);
  const tithiRaw = Math.floor(diff / 12); // 0..29
  let vratamTa: string | undefined;
  let vratamType: TamilDayExtras['vratamType'];
  if (tithiRaw === 14) { vratamTa = 'பௌர்ணமி'; vratamType = 'purnima'; }
  else if (tithiRaw === 29) { vratamTa = 'அமாவாசை'; vratamType = 'amavasya'; }
  else if (tithiRaw === 10 || tithiRaw === 25) { vratamTa = 'ஏகாதசி'; vratamType = 'ekadashi'; }
  else if (tithiRaw === 12 || tithiRaw === 27) { vratamTa = 'பிரதோஷம்'; vratamType = 'pradosham'; }
  else if (tithiRaw === 5) { vratamTa = 'சஷ்டி'; vratamType = 'shashthi'; }
  else if (tithiRaw === 18) { vratamTa = 'சங்கடஹர சதுர்த்தி'; vratamType = 'chaturthi'; }

  return {
    tamilMonthTa: tm.ta,
    tamilMonthEn: tm.en,
    tamilDay,
    chandrashtamamTa: RASI_TA_SHORT[chandraRasiIdx],
    soolamTa: soolam.dirTa,
    pariharamTa: soolam.remTa,
    vratamTa,
    vratamType,
  };
}
