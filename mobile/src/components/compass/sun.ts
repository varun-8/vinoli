import * as Astronomy from 'astronomy-engine';
import { addDaysStr, localDateOf, localDateTimeToUtc } from '../../vedic/ephemeris';

const azAt = (obs: Astronomy.Observer, date: Date) => {
  const eq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
  return Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal');
};

export interface SunBearings {
  /** current azimuth / altitude in degrees */
  az: number;
  alt: number;
  rise: number | null;
  set: number | null;
  moonAz: number;
  moonAlt: number;
}

let daily: { key: string; rise: number | null; set: number | null } | undefined;

/** Current sky bearings and rise/set in the selected city's civil day. */
export function sunBearings(lat: number, lng: number, date: Date, timezone: string): SunBearings {
  const obs = new Astronomy.Observer(lat, lng, 0);
  const now = azAt(obs, date);
  const civilDate = localDateOf(date, timezone);
  const key = `${lat}:${lng}:${timezone}:${civilDate}`;
  if (daily?.key !== key) {
    const start = localDateTimeToUtc(civilDate, '00:00', timezone);
    const end = localDateTimeToUtc(addDaysStr(civilDate, 1), '00:00', timezone);
    const days = (end.getTime() - start.getTime()) / 864e5;
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, start, days);
    const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, start, days);
    daily = { key, rise: rise ? azAt(obs, rise.date).azimuth : null, set: set ? azAt(obs, set.date).azimuth : null };
  }
  const meq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
  const mh = Astronomy.Horizon(date, obs, meq.ra, meq.dec, 'normal');
  return {
    moonAz: mh.azimuth,
    moonAlt: mh.altitude,
    az: now.azimuth,
    alt: now.altitude,
    rise: daily.rise,
    set: daily.set,
  };
}
