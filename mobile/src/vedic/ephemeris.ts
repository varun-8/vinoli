import * as Astronomy from 'astronomy-engine';
import { AyanamsaType, PlanetId } from './constants';

export function normalizeDeg(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

export function getJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Mean ayanamsa in degrees, using reference J2000 offsets and a precession approximation.
 * Lahiri (Chitrapaksha / Thirukanitham): 23° 51' 25.8" at J2000.0 (JD 2451545.0)
 * Precession rate: 50.290966 arcsec/year + quadratic term
 */
export function getAyanamsa(jd: number, type: AyanamsaType = 'lahiri'): number {
  const t = (jd - 2451545.0) / 36525.0; // Julian centuries from J2000
  const precessionArcsec = 5029.0966 * t + 1.11113 * t * t;
  const precessionDeg = precessionArcsec / 3600.0;

  if (type === 'raman') {
    return 22.410791 + precessionDeg;
  }
  if (type === 'kp') {
    return 23.760240 + precessionDeg;
  }
  if (type === 'fagan') {
    return 24.740300 + precessionDeg; // Fagan–Bradley (24°02'31" at 1950.0)
  }
  // Lahiri (Chitrapaksha)
  return 23.8571667 + precessionDeg;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function zoneFormatter(kind: 'clock' | 'date' | 'time', timezone: string) {
  const key = `${kind}|${timezone}`;
  const existing = formatters.get(key);
  if (existing) return existing;
  const dateFields = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;
  const timeFields = { hour: '2-digit', minute: '2-digit' } as const;
  const formatter = kind === 'date' ? new Intl.DateTimeFormat('en-CA', { timeZone: timezone, ...dateFields })
    : kind === 'time' ? new Intl.DateTimeFormat('en-IN', { timeZone: timezone, ...timeFields, hour12: true })
    : new Intl.DateTimeFormat('en-US', { timeZone: timezone, ...dateFields, ...timeFields, second: '2-digit', hour12: false });
  if (formatters.size >= 48) {
    const oldest = formatters.keys().next().value;
    if (oldest !== undefined) formatters.delete(oldest);
  }
  formatters.set(key, formatter);
  return formatter;
}

export function formatLocalTime(date: Date, timezone: string): string {
  try {
    return zoneFormatter('time', timezone).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

/**
 * Convert a local wall-clock date ("YYYY-MM-DD") and time ("HH:MM") in an IANA timezone
 * into an exact UTC Date object without external timezone libraries.
 */
export function localDateTimeToUtc(dateStr: string, timeStr: string, timezone: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  // Wall-clock time interpreted as if it were UTC
  const wallAsUtc = Date.UTC(y, m - 1, d, hh, mm, 0);

  try {
    const formatter = zoneFormatter('clock', timezone);
    // Offset (ms) of the timezone at a given real instant
    const offsetAt = (instantMs: number): number => {
      const parts = formatter.formatToParts(new Date(instantMs));
      const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
      const tzHour = get('hour') === 24 ? 0 : get('hour');
      const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), tzHour, get('minute'), get('second'));
      return asUtc - Math.floor(instantMs / 1000) * 1000;
    };
    // Two passes: the offset must be evaluated at the real instant, not at the naive guess,
    // otherwise births within hours of a DST / historical offset change are off by that shift.
    let instant = wallAsUtc - offsetAt(wallAsUtc);
    instant = wallAsUtc - offsetAt(instant);
    return new Date(instant);
  } catch {
    // Fallback to IST (+05:30) if the timezone identifier is invalid
    return new Date(wallAsUtc - 5.5 * 3600 * 1000);
  }
}

/** Local calendar date ("YYYY-MM-DD") of an instant in an IANA timezone. */
export function localDateOf(date: Date, timezone: string): string {
  try {
    return zoneFormatter('date', timezone).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** Whole days from date string a to date string b (b - a). */
export function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** Add days to a "YYYY-MM-DD" string. */
export function addDaysStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Mean/True Lunar Ascending Node (Rahu) in tropical degrees (Meeus Ch. 47)
 */
function getTropicalRahu(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441.0 -
    (T * T * T * T) / 60616000.0;
  return normalizeDeg(omega);
}

const BODY_MAP: Partial<Record<PlanetId, Astronomy.Body>> = {
  Ma: Astronomy.Body.Mars,
  Me: Astronomy.Body.Mercury,
  Ju: Astronomy.Body.Jupiter,
  Ve: Astronomy.Body.Venus,
  Sa: Astronomy.Body.Saturn,
};

export function getTropicalPlanetLongitude(planet: PlanetId, date: Date): number {
  if (planet === 'Su') {
    return normalizeDeg(Astronomy.SunPosition(date).elon);
  }
  if (planet === 'Mo') {
    return normalizeDeg(Astronomy.EclipticGeoMoon(date).lon);
  }
  if (planet === 'Ra') {
    return getTropicalRahu(getJulianDay(date));
  }
  if (planet === 'Ke') {
    return normalizeDeg(getTropicalRahu(getJulianDay(date)) + 180);
  }
  const body = BODY_MAP[planet]!;
  const vec = Astronomy.GeoVector(body, date, true);
  return normalizeDeg(Astronomy.Ecliptic(vec).elon);
}

export function getSiderealPlanetPosition(
  planet: PlanetId,
  date: Date,
  ayanamsaType: AyanamsaType = 'lahiri'
): { longitude: number; speed: number; retrograde: boolean } {
  const jd = getJulianDay(date);
  const ayanamsa = getAyanamsa(jd, ayanamsaType);
  const trop = getTropicalPlanetLongitude(planet, date);
  const lon = normalizeDeg(trop - ayanamsa);

  // Compute daily speed via +/- 6 hour finite difference
  const dtHours = 6;
  const d1 = new Date(date.getTime() - dtHours * 3600 * 1000);
  const d2 = new Date(date.getTime() + dtHours * 3600 * 1000);
  const t1 = getTropicalPlanetLongitude(planet, d1);
  const t2 = getTropicalPlanetLongitude(planet, d2);
  let diff = t2 - t1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  const speed = diff * (24 / (2 * dtHours));

  // Sun and Moon are never retrograde; Rahu/Ketu are always retrograde
  const retrograde =
    planet === 'Ra' || planet === 'Ke'
      ? true
      : planet === 'Su' || planet === 'Mo'
        ? false
        : speed < 0;

  return { longitude: lon, speed, retrograde };
}

/**
 * Exact Sidereal Ascendant (Lagna) longitude in degrees (0..360)
 */
export function getSiderealAscendant(
  date: Date,
  lat: number,
  lng: number,
  ayanamsaType: AyanamsaType = 'lahiri'
): number {
  const jd = getJulianDay(date);
  const ayanamsa = getAyanamsa(jd, ayanamsaType);

  // Greenwich Mean Sidereal Time in hours -> degrees
  const gmstHours = Astronomy.SiderealTime(date);
  const lstDeg = normalizeDeg(gmstHours * 15.0 + lng);
  const lstRad = (lstDeg * Math.PI) / 180.0;

  // Mean obliquity of the ecliptic (Meeus)
  const T = (jd - 2451545.0) / 36525.0;
  const epsDeg = 23.4392911 - 0.0130042 * T;
  const epsRad = (epsDeg * Math.PI) / 180.0;
  const latRad = (lat * Math.PI) / 180.0;

  // Standard spherical astronomy Ascendant formula
  const y = Math.cos(lstRad);
  const x = -(Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  let tropAsc = (Math.atan2(y, x) * 180.0) / Math.PI;
  tropAsc = normalizeDeg(tropAsc);

  return normalizeDeg(tropAsc - ayanamsa);
}

/**
 * Compute exact local Sunrise & Sunset using astronomy-engine
 */
const solarTimes = new Map<string, { sunrise: number; sunset: number }>();

export function getSunriseSunset(
  dateStr: string,
  lat: number,
  lng: number,
  timezone: string
): { sunrise: Date; sunset: Date } {
  const key = `${dateStr}|${lat}|${lng}|${timezone}`;
  const cached = solarTimes.get(key);
  if (cached) return { sunrise: new Date(cached.sunrise), sunset: new Date(cached.sunset) };

  const midnightUtc = localDateTimeToUtc(dateStr, '00:00', timezone);
  const observer = new Astronomy.Observer(lat, lng, 0);

  const riseAstro = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, midnightUtc, 1);
  const setAstro = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, midnightUtc, 1);

  const sunrise = riseAstro ? riseAstro.date : new Date(midnightUtc.getTime() + 6 * 3600 * 1000);
  let sunset = setAstro ? setAstro.date : new Date(midnightUtc.getTime() + 18 * 3600 * 1000);
  if (sunset.getTime() < sunrise.getTime()) {
    const nextSet = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, sunrise, 1);
    if (nextSet) sunset = nextSet.date;
  }

  if (solarTimes.size >= 256) {
    const oldest = solarTimes.keys().next().value;
    if (oldest !== undefined) solarTimes.delete(oldest);
  }
  solarTimes.set(key, { sunrise: sunrise.getTime(), sunset: sunset.getTime() });
  return { sunrise, sunset };
}

/**
 * Moonrise on a given local date (first moonrise after local midnight), or null if none that day.
 */
export function getMoonrise(dateStr: string, lat: number, lng: number, timezone: string): Date | null {
  const midnightUtc = localDateTimeToUtc(dateStr, '00:00', timezone);
  const observer = new Astronomy.Observer(lat, lng, 0);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, midnightUtc, 1);
  return rise ? rise.date : null;
}
