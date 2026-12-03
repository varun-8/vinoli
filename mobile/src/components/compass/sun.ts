import * as Astronomy from 'astronomy-engine';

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
  /** true while the Moon is growing (new → full) */
  moonWaxing: boolean;
}

/** Where the sun is now, and the bearings where it rises and sets today. */
export function sunBearings(lat: number, lng: number, date: Date): SunBearings {
  const obs = new Astronomy.Observer(lat, lng, 0);
  const now = azAt(obs, date);
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, start, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, start, 1);
  const meq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
  const mh = Astronomy.Horizon(date, obs, meq.ra, meq.dec, 'normal');
  return {
    moonAz: mh.azimuth,
    moonAlt: mh.altitude,
    moonWaxing: Astronomy.MoonPhase(date) < 180,
    az: now.azimuth,
    alt: now.altitude,
    rise: rise ? azAt(obs, rise.date).azimuth : null,
    set: set ? azAt(obs, set.date).azimuth : null,
  };
}
