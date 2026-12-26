import { SearchMoonPhase } from 'astronomy-engine';
import { nakshatraAtLongitude } from './zodiacSegments';
import { KARANA_NAMES, NAKSHATRAS, TITHI_NAMES, VARA_NAMES, YOGA_NAMES } from './constants';
import {
  addDaysStr,
  getAyanamsa,
  getJulianDay,
  getSiderealPlanetPosition,
  getSunriseSunset,
  getTropicalPlanetLongitude,
  normalizeDeg,
} from './ephemeris';
import { computeTarabala } from './findings';

export type MuhurthamActivity = 'marriage' | 'griha' | 'business' | 'travel';

interface ActivityRule {
  nameTa: string;
  nameEn: string;
  goodNakshatras: number[];
  goodWeekdays: number[]; // 0 = Sunday
  badWeekdays: number[];
  goodTithis: number[]; // 0..14 within paksha
  avoidMonths: number[]; // Tamil month index (0 = Chithirai)
}

export const MUHURTHAM_RULES: Record<MuhurthamActivity, ActivityRule> = {
  marriage: {
    nameTa: 'திருமணம்',
    nameEn: 'Marriage',
    // Rohini, Mrigashira, Magha, Uttara Phalguni, Hasta, Swati, Anuradha, Moola, Uttara Ashadha, Uttara Bhadrapada, Revati
    goodNakshatras: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26],
    goodWeekdays: [1, 3, 4, 5],
    badWeekdays: [2, 6],
    goodTithis: [1, 2, 4, 6, 9, 10, 11, 12],
    avoidMonths: [3, 5, 8], // Aadi, Purattasi, Margazhi
  },
  griha: {
    nameTa: 'கிரகப்பிரவேசம்',
    nameEn: 'House-warming',
    goodNakshatras: [3, 4, 6, 7, 11, 12, 13, 16, 20, 22, 23, 25, 26],
    goodWeekdays: [1, 3, 4, 5],
    badWeekdays: [2, 6],
    goodTithis: [1, 2, 4, 6, 9, 10, 12],
    avoidMonths: [3, 8], // Aadi, Margazhi
  },
  business: {
    nameTa: 'புதிய முயற்சி / வணிகம்',
    nameEn: 'New venture',
    goodNakshatras: [0, 3, 4, 6, 7, 12, 13, 14, 22, 26],
    goodWeekdays: [1, 3, 4, 5],
    badWeekdays: [2, 6],
    goodTithis: [1, 2, 4, 6, 9, 10, 11, 12],
    avoidMonths: [3],
  },
  travel: {
    nameTa: 'பயணம்',
    nameEn: 'Travel',
    goodNakshatras: [0, 4, 6, 7, 12, 16, 21, 22, 26],
    goodWeekdays: [1, 3, 4, 5],
    badWeekdays: [2],
    goodTithis: [1, 2, 4, 6, 9, 10, 11, 12],
    avoidMonths: [],
  },
};

// Rikta tithis (Chaturthi, Navami, Chaturdashi), Ashtami, Amavasya
const RIKTA = [3, 8, 13];
// Inauspicious nitya yogas: Vishkumbha, Atiganda, Shoola, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti
const BAD_YOGAS = [0, 5, 8, 9, 12, 14, 16, 18, 26];

export type MuhurthamRating = 'excellent' | 'good' | 'fair' | 'avoid';

export interface MuhurthamDay {
  dateStr: string;
  weekdayTa: string;
  weekdayEn: string;
  weekday: number;
  tithiTa: string;
  tithiEn: string;
  pakshaTa: string;
  pakshaEn: string;
  nakshatraTa: string;
  nakshatraEn: string;
  yogaTa: string;
  yogaEn: string;
  tamilMonthIdx: number;
  score: number;
  rating: MuhurthamRating;
  excluded?: 'adhika-masa';
  goodTa: string[];
  goodEn: string[];
  cautionTa: string[];
  cautionEn: string[];
}

const lunarMonths: { start: number; end: number; adhika: boolean }[] = [];

/** An amanta lunar month is intercalary when the Sun changes no sidereal signs between its new moons. */
function lunarMonthAt(instant: Date) {
  const ms = instant.getTime();
  const cached = lunarMonths.find(month => month.start <= ms && ms < month.end);
  if (cached) return cached;
  const start = SearchMoonPhase(0, instant, -32)?.date;
  const end = SearchMoonPhase(0, instant, 32)?.date;
  if (!start || !end) throw new Error('Could not determine the lunar month');
  const solarSign = (date: Date) => Math.floor(getSiderealPlanetPosition('Su', date, 'lahiri').longitude / 30);
  const month = { start: start.getTime(), end: end.getTime(), adhika: solarSign(start) === solarSign(end) };
  lunarMonths.push(month);
  if (lunarMonths.length > 24) lunarMonths.shift();
  return month;
}

function overlapsAdhikaMonth(sunrise: Date, nextSunrise: () => Date) {
  const month = lunarMonthAt(sunrise);
  if (month.adhika) return true;
  // A day that crosses into Adhika Masa needs a separate time-window check.
  if (month.end - sunrise.getTime() > 48 * 3600_000) return false;
  const lastInstant = nextSunrise().getTime() - 1;
  return month.end <= lastInstant && lunarMonthAt(new Date(lastInstant)).adhika;
}

export function findMuhurthamDays(
  activity: MuhurthamActivity,
  startDate: string,
  days: number,
  lat: number,
  lng: number,
  timezone: string,
  natalMoonSign: number | null = null,
  natalNakshatra: number | null = null
): MuhurthamDay[] {
  const rule = MUHURTHAM_RULES[activity];
  const out: MuhurthamDay[] = [];

  for (let i = 0; i < days; i++) {
    const dateStr = addDaysStr(startDate, i);
    const { sunrise, sunset } = getSunriseSunset(dateStr, lat, lng, timezone);
    const ayan = getAyanamsa(getJulianDay(sunrise), 'lahiri');
    const sunTrop = getTropicalPlanetLongitude('Su', sunrise);
    const moonTrop = getTropicalPlanetLongitude('Mo', sunrise);
    const sunLon = normalizeDeg(sunTrop - ayan);
    const moonLon = normalizeDeg(moonTrop - ayan);

    const [y, m, d] = dateStr.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const diff = normalizeDeg(moonTrop - sunTrop);
    const tithiRaw = Math.floor(diff / 12);
    const tithiIdx = tithiRaw === 14 ? 14 : tithiRaw === 29 ? 15 : tithiRaw % 15;
    const tithiInPaksha = tithiRaw % 15; // 0..14
    const nak = nakshatraAtLongitude(moonLon).index;
    const yoga = Math.floor(normalizeDeg(sunLon + moonLon) / (360 / 27)) % 27;
    const karanaRaw = Math.floor(diff / 6);
    const isVishti = karanaRaw >= 1 && karanaRaw <= 56 && (karanaRaw - 1) % 7 === 6;
    const monthIdx = Math.floor(getSiderealPlanetPosition('Su', sunset, 'lahiri').longitude / 30);
    const excluded = activity === 'marriage' && overlapsAdhikaMonth(sunrise,
      () => getSunriseSunset(addDaysStr(dateStr, 1), lat, lng, timezone).sunrise) ? 'adhika-masa' : undefined;
    const moonSign = Math.floor(moonLon / 30) % 12;

    let score = 36;
    const goodTa: string[] = [];
    const goodEn: string[] = [];
    const cautionTa: string[] = [];
    const cautionEn: string[] = [];
    const good = (ta: string, en: string) => { goodTa.push(ta); goodEn.push(en); };
    const bad = (ta: string, en: string) => { cautionTa.push(ta); cautionEn.push(en); };

    // Nakshatra
    if (rule.goodNakshatras.includes(nak)) {
      score += 25;
      good(`${NAKSHATRAS[nak].ta} நட்சத்திரம் சுபம்`, `${NAKSHATRAS[nak].en} is a favourable star`);
    } else {
      score -= 5;
    }

    // Weekday
    if (rule.goodWeekdays.includes(weekday)) {
      score += 10;
      good(`${VARA_NAMES[weekday].ta} கிழமை சுபம்`, `${VARA_NAMES[weekday].en} is favourable`);
    } else if (rule.badWeekdays.includes(weekday)) {
      score -= 10;
      bad(`${VARA_NAMES[weekday].ta} கிழமை தவிர்க்கப்படும்`, `${VARA_NAMES[weekday].en} is traditionally avoided`);
    }

    // Tithi
    if (tithiIdx === 15) {
      score -= 25;
      bad('அமாவாசை', 'Amavasya');
    } else if (RIKTA.includes(tithiInPaksha)) {
      score -= 15;
      bad(`${TITHI_NAMES[tithiIdx].ta} (ரிக்த திதி)`, `${TITHI_NAMES[tithiIdx].en} (Rikta tithi)`);
    } else if (tithiInPaksha === 7) {
      score -= 8;
      bad('அஷ்டமி தவிர்க்கவும்', 'Ashtami is best avoided');
    } else if (rule.goodTithis.includes(tithiInPaksha)) {
      score += 10;
      good(`${TITHI_NAMES[tithiIdx].ta} திதி சுபம்`, `${TITHI_NAMES[tithiIdx].en} tithi is favourable`);
    }

    // Yoga / Karana
    if (BAD_YOGAS.includes(yoga)) {
      score -= 15;
      bad(`${YOGA_NAMES[yoga].ta} யோகம் அசுபம்`, `${YOGA_NAMES[yoga].en} yoga is inauspicious`);
    }
    if (isVishti) {
      score -= 20;
      bad(`${KARANA_NAMES[6].ta} (பத்திரை) கரணம்`, 'Vishti (Bhadra) karana');
    }

    // Tamil month
    if (rule.avoidMonths.includes(monthIdx)) {
      score -= 20;
      bad('இந்த தமிழ் மாதம் பொதுவாக தவிர்க்கப்படும்', 'This Tamil month is traditionally avoided');
    }

    // Personal: Chandrashtamam (Moon in 8th from natal Moon sign) & Tarabala
    if (natalMoonSign !== null && natalNakshatra !== null) {
      const moonHouse = ((moonSign - natalMoonSign + 12) % 12) + 1;
      if (moonHouse === 8) {
        score -= 25;
        bad('உங்களுக்கு சந்திராஷ்டமம்', 'Chandrashtamam for you');
      } else if ([3, 6, 7, 10, 11].includes(moonHouse)) {
        score += 6;
        good('உங்களுக்கு சந்திர பலம்', 'Good Chandra Bala for you');
      }
      const tara = computeTarabala(natalNakshatra, nak);
      if (tara.taraNumber === 3 || tara.taraNumber === 5 || tara.taraNumber === 7) {
        score -= 15;
        bad(`உங்களுக்கு ${tara.nameTa.split(' ')[0]} தாரை`, `${tara.nameEn.split(' ')[0]} Tara for you`);
      } else if (tara.auspicious) {
        score += 8;
        good(`உங்களுக்கு ${tara.nameTa.split(' ')[0]} தாரை (தாரா பலம்)`, `${tara.nameEn.split(' ')[0]} Tara — good Tarabala`);
      }
    }

    if (excluded) {
      bad('அதிக மாதம். இந்தத் திருமண விதிப்படி இந்த நாள் விலக்கப்படுகிறது.', 'Adhika Masa overlaps this day. It is excluded under this wedding rule.');
    }
    score = excluded ? 0 : Math.max(0, Math.min(100, score));
    const rating: MuhurthamRating = score >= 82 ? 'excellent' : score >= 64 ? 'good' : score >= 46 ? 'fair' : 'avoid';

    out.push({
      dateStr,
      weekday,
      weekdayTa: VARA_NAMES[weekday].ta,
      weekdayEn: VARA_NAMES[weekday].en,
      tithiTa: TITHI_NAMES[tithiIdx].ta,
      tithiEn: TITHI_NAMES[tithiIdx].en,
      pakshaTa: tithiRaw < 15 ? 'வளர்பிறை' : 'தேய்பிறை',
      pakshaEn: tithiRaw < 15 ? 'Shukla' : 'Krishna',
      nakshatraTa: NAKSHATRAS[nak].ta,
      nakshatraEn: NAKSHATRAS[nak].en,
      yogaTa: YOGA_NAMES[yoga].ta,
      yogaEn: YOGA_NAMES[yoga].en,
      tamilMonthIdx: monthIdx,
      score,
      rating,
      ...(excluded ? { excluded } : {}),
      goodTa,
      goodEn,
      cautionTa,
      cautionEn,
    });
  }
  return out;
}
