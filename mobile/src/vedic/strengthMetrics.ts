import { uchchaBala } from './strengths';
import { GRAHAS, RASIS } from './constants';
import { getDivisionalSign } from './divisional';
import { Body, HourAngle, Observer, SearchRiseSet } from 'astronomy-engine';
import { getSiderealPlanetPosition, localDateOf } from './ephemeris';
import type { FullChartResult } from './chart';

/**
 * App estimates. The totals below are not independently verified classical strengths:
 *  - Vimshopaka Bala (Shad / Sapta / Dasa / Shodasa varga), out of 20
 *  - Shadbala (six-fold strength) in virupas
 *  - Bhava Bala (whole-sign directional and aspect estimates)
 * All use whole-sign houses and the same sidereal longitudes as the rest of the app.
 */

export type Seven = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa';
export const SEVEN: Seven[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];

const norm = (d: number) => ((d % 360) + 360) % 360;
const angDist = (a: number, b: number) => {
  const d = Math.abs(norm(a) - norm(b));
  return d > 180 ? 360 - d : d;
};

/* ------------------------------------------------------------------ */
/* Relations (panchadha maitri)                                         */
/* ------------------------------------------------------------------ */

type Rel = 'adhiMitra' | 'mitra' | 'sama' | 'shatru' | 'adhiShatru';

function natural(p: Seven, q: string): 'F' | 'N' | 'E' {
  const g = GRAHAS[p];
  if (g.friends.includes(q as never)) return 'F';
  if (g.enemies.includes(q as never)) return 'E';
  return 'N';
}

/** Compound (natural + temporary) relation of planet p towards the lord q of a sign. */
function compound(p: Seven, q: Seven, d1Sign: Record<string, number>): Rel {
  const nat = natural(p, q);
  const off = (((d1Sign[q] - d1Sign[p]) % 12) + 12) % 12; // 0 = same sign, 1 = 2nd, ...
  const temp: 'F' | 'E' = [1, 2, 3, 9, 10, 11].includes(off) ? 'F' : 'E';
  if (nat === 'F') return temp === 'F' ? 'adhiMitra' : 'sama';
  if (nat === 'N') return temp === 'F' ? 'mitra' : 'shatru';
  return temp === 'F' ? 'sama' : 'adhiShatru';
}

function signLord(sign: number): Seven {
  return RASIS[sign].lord as Seven;
}

/* ------------------------------------------------------------------ */
/* Vimshopaka Bala                                                      */
/* ------------------------------------------------------------------ */

export type VimshopakaScheme = 'shad' | 'sapta' | 'dasa' | 'shodasa';

export const VIMSHOPAKA_WEIGHTS: Record<VimshopakaScheme, Record<string, number>> = {
  shad: { D1: 6, D2: 2, D3: 4, D9: 5, D12: 2, D30: 1 },
  sapta: { D1: 5, D2: 2, D3: 3, D7: 2.5, D9: 4.5, D12: 2, D30: 1 },
  dasa: { D1: 3, D2: 1.5, D3: 1.5, D7: 1.5, D9: 1.5, D10: 1.5, D12: 1.5, D16: 1.5, D30: 1.5, D60: 5 },
  shodasa: { D1: 3.5, D2: 1, D3: 1, D4: 0.5, D7: 0.5, D9: 3, D10: 0.5, D12: 0.5, D16: 2, D20: 0.5, D24: 0.5, D27: 0.5, D30: 1, D40: 0.5, D45: 0.5, D60: 4 },
};

const VIM_POINTS: Record<Rel | 'own', number> = { own: 20, adhiMitra: 18, mitra: 15, sama: 10, shatru: 7, adhiShatru: 5 };

export interface VimshopakaResult {
  schemes: Record<VimshopakaScheme, Record<Seven, number>>;
  weights: typeof VIMSHOPAKA_WEIGHTS;
}

/** Points (out of 20) of planet p when it sits in `sign` of a divisional chart. */
function vargaPoints(p: Seven, sign: number, d1Sign: Record<string, number>): { key: Rel | 'own'; points: number } {
  const lord = signLord(sign);
  if (lord === p || GRAHAS[p].ownSigns.includes(sign) || GRAHAS[p].exaltSign === sign) return { key: 'own', points: VIM_POINTS.own };
  const rel = compound(p, lord, d1Sign);
  return { key: rel, points: VIM_POINTS[rel] };
}

export function computeVimshopaka(chart: FullChartResult): VimshopakaResult {
  const lon: Record<string, number> = {};
  chart.placements.forEach((p) => (lon[p.id] = p.longitude));
  const d1Sign: Record<string, number> = {};
  chart.placements.forEach((p) => (d1Sign[p.id] = p.signIndex));

  const schemes = {} as VimshopakaResult['schemes'];
  (Object.keys(VIMSHOPAKA_WEIGHTS) as VimshopakaScheme[]).forEach((sch) => {
    const out = {} as Record<Seven, number>;
    SEVEN.forEach((p) => {
      let total = 0;
      Object.entries(VIMSHOPAKA_WEIGHTS[sch]).forEach(([code, w]) => {
        const div = Number(code.slice(1));
        const sign = div === 1 ? d1Sign[p] : getDivisionalSign(lon[p], div);
        total += (w * vargaPoints(p, sign, d1Sign).points) / 20;
      });
      out[p] = Number(total.toFixed(2));
    });
    schemes[sch] = out;
  });
  return { schemes, weights: VIMSHOPAKA_WEIGHTS };
}

/* ------------------------------------------------------------------ */
/* Shadbala                                                             */
/* ------------------------------------------------------------------ */

export interface ShadbalaPlanet {
  id: Seven;
  sthana: number;
  dig: number;
  kala: number;
  cheshta: number;
  naisargika: number;
  drik: number;
  total: number; // virupas
  rupas: number;
  required: number; // virupas
  ratio: number;
  strong: boolean;
  temporal: { natonnata: number; paksha: number; tri: number; dina: number; hora: number; ayana: number };
  parts: { uchcha: number; sapta: number; ojha: number; kendra: number; drekkana: number };
}

export interface ShadbalaResult {
  solar: ReturnType<typeof solarLords> | null;
  planets: ShadbalaPlanet[];
  strongest: Seven;
  weakest: Seven;
}

// BPHS 27.14. Round only when formatting the final components.
const NATURAL_ORDER: Seven[] = ['Sa', 'Ma', 'Me', 'Ju', 'Ve', 'Mo', 'Su'];
export const naturalStrength = (p: Seven) => 60 * (NATURAL_ORDER.indexOf(p) + 1) / 7;
const REQUIRED: Record<Seven, number> = { Su: 390, Mo: 360, Ma: 300, Me: 420, Ju: 390, Ve: 330, Sa: 300 };
const DIG_HOUSE: Record<Seven, number> = { Me: 1, Ju: 1, Su: 10, Ma: 10, Sa: 7, Mo: 4, Ve: 4 };
const MEAN_SPEED: Record<string, number> = { Ma: 0.524, Me: 1.383, Ju: 0.083, Ve: 1.2, Sa: 0.033 };
const SAPTA_CODES = [1, 2, 3, 7, 9, 12, 30];
const HORA_ORDER: Seven[] = ['Su', 'Ve', 'Me', 'Mo', 'Sa', 'Ju', 'Ma'];
const WEEKDAY_LORD: Seven[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];

/** Parashari drishti strength in virupas (0-60) cast by a planet at distance d degrees ahead of the aspected point. */
function aspectVirupa(d: number): number {
  if (d < 30) return 0;
  if (d < 60) return (d - 30) / 2;
  if (d < 90) return d - 45;
  if (d < 120) return 45 - (d - 90) / 2;
  if (d < 150) return 150 - d;
  if (d < 180) return 2 * (d - 150);
  if (d <= 300) return (300 - d) / 2;
  return 0;
}

/** Special full aspects (Mars 4/8, Jupiter 5/9, Saturn 3/10) by whole-sign house distance. */
function specialFull(p: Seven, fromHouse: number, toHouse: number): boolean {
  const n = ((toHouse - fromHouse + 12) % 12) + 1;
  if (p === 'Ma') return n === 4 || n === 8;
  if (p === 'Ju') return n === 5 || n === 9;
  if (p === 'Sa') return n === 3 || n === 10;
  return false;
}

/** BPHS 27.12–13. Half-open intervals, 24 equal parts of sunrise to sunrise. */
export function solarLords(at: number, rise: number, set: number, next: number, weekday: number) {
  if (!(rise <= at && at < next && rise < set && set < next && WEEKDAY_LORD[weekday])) return null;
  const day = at < set;
  const third = Math.floor(day ? 3 * (at - rise) / (set - rise) : 3 * (at - set) / (next - set));
  const tribhaga = (day ? ['Me', 'Su', 'Sa'] : ['Mo', 'Ve', 'Ma'])[third] as Seven;
  const dina = WEEKDAY_LORD[weekday];
  const hour = Math.floor(24 * (at - rise) / (next - rise));
  return { dina, tribhaga, hora: HORA_ORDER[(HORA_ORDER.indexOf(dina) + hour) % 7] };
}

function solarAtBirth(chart: FullChartResult) {
  if (chart.input.unknownTime) return null;
  const { lat, lng, timezone } = chart.input;
  const observer = new Observer(lat, lng, 0);
  const at = Date.parse(chart.utcIso);
  // Require real solar events. Calendar display fallbacks are not evidence.
  const rise = SearchRiseSet(Body.Sun, observer, 1, new Date(at + 1), -1.1)?.date;
  if (!rise) return null;
  const set = SearchRiseSet(Body.Sun, observer, -1, rise, 1.1)?.date;
  const next = SearchRiseSet(Body.Sun, observer, 1, new Date(+rise + 60_000), 1.1)?.date;
  if (!set || !next) return null;
  const weekday = new Date(localDateOf(rise, timezone) + 'T00:00:00Z').getUTCDay();
  return solarLords(at, +rise, +set, +next, weekday);
}

export function computeShadbala(chart: FullChartResult): ShadbalaResult {
  const byId = (id: string) => chart.placements.find((p) => p.id === id)!;
  const d1Sign: Record<string, number> = {};
  chart.placements.forEach((p) => (d1Sign[p.id] = p.signIndex));
  const lagnaSign = chart.ascendant.index;
  const utc = new Date(chart.utcIso);

  // Apparent solar noon is hour angle zero. Fold around local midnight.
  const hourAngle = HourAngle(Body.Sun, utc, new Observer(chart.input.lat, chart.input.lng, 0));
  const fromNoon = Math.min(hourAngle, 24 - hourAngle);
  const solar = solarAtBirth(chart);

  const sun = byId('Su');
  const moon = byId('Mo');
  const elong = angDist(moon.longitude, sun.longitude); // 0..180
  const eps = (23.4393 * Math.PI) / 180;
  const declination = (p: Seven) => {
    const trop = ((byId(p).longitude + chart.ayanamsaDeg) * Math.PI) / 180;
    return (Math.asin(Math.sin(eps) * Math.sin(trop)) * 180) / Math.PI;
  };

  const planets: ShadbalaPlanet[] = SEVEN.map((p) => {
    const pl = byId(p);
    const lon = pl.longitude;

    // ---- Sthana bala
    const uchcha = uchchaBala(p, lon);
    let sapta = 0;
    SAPTA_CODES.forEach((div) => {
      const sign = div === 1 ? pl.signIndex : getDivisionalSign(lon, div);
      const lord = signLord(sign);
      let pts: number;
      if (div === 1 && pl.dignity === 'Moolatrikona') pts = 45;
      else if (lord === p || GRAHAS[p].ownSigns.includes(sign)) pts = 30;
      else {
        const rel = compound(p, lord, d1Sign);
        pts = rel === 'adhiMitra' ? 22.5 : rel === 'mitra' ? 15 : rel === 'sama' ? 7.5 : rel === 'shatru' ? 3.75 : 1.875;
      }
      sapta += pts;
    });
    const navSign = getDivisionalSign(lon, 9);
    const female = p === 'Mo' || p === 'Ve';
    const evenSign = (s: number) => s % 2 === 1;
    const ojha = (female ? (evenSign(pl.signIndex) ? 15 : 0) + (evenSign(navSign) ? 15 : 0) : (!evenSign(pl.signIndex) ? 15 : 0) + (!evenSign(navSign) ? 15 : 0));
    const kendra = [1, 4, 7, 10].includes(pl.house) ? 60 : [2, 5, 8, 11].includes(pl.house) ? 30 : 15;
    const drek = Math.floor(pl.degInSign / 10); // 0,1,2
    const drekWanted = p === 'Su' || p === 'Ma' || p === 'Ju' ? 0 : p === 'Me' || p === 'Sa' ? 1 : 2;
    const drekkana = drek === drekWanted ? 15 : 0;
    const sthana = uchcha + sapta + ojha + kendra + drekkana;

    // ---- Dig bala (whole-sign house centres)
    const strongLon = norm((lagnaSign + DIG_HOUSE[p] - 1) * 30 + 15);
    const dig = (180 - angDist(lon, strongLon)) / 3;

    // ---- Kala bala (Natonnata, Paksha, Tribhaga, Dina, Hora, Ayana)
    const nata = fromNoon * 5;
    const natonnata = p === 'Me' ? 60 : p === 'Mo' || p === 'Ma' || p === 'Sa' ? nata : 60 - nata;
    const benefic = p === 'Ju' || p === 'Ve' || p === 'Mo' || p === 'Me';
    const paksha = (benefic ? elong / 3 : 60 - elong / 3) * (p === 'Mo' ? 2 : 1);
    const tri = p === 'Ju' || solar?.tribhaga === p ? 60 : 0;
    const dina = solar?.dina === p ? 45 : 0;
    const hora = solar?.hora === p ? 60 : 0;
    const dec = declination(p);
    const north = p === 'Me' ? Math.abs(dec) : p === 'Mo' || p === 'Sa' ? -dec : dec;
    const ayana = Math.max(0, Math.min(60, ((23.45 + north) / 46.9) * 60)) * (p === 'Su' ? 2 : 1);
    const kala = natonnata + paksha + tri + dina + hora + ayana;

    // ---- Cheshta bala
    let cheshta: number;
    if (p === 'Su') cheshta = ayana;
    else if (p === 'Mo') cheshta = paksha;
    else {
      const pos = getSiderealPlanetPosition(p, utc, chart.input.ayanamsa ?? 'lahiri');
      const ratio = pos.speed / MEAN_SPEED[p];
      cheshta = pos.speed < 0 ? 60 : ratio < 0.1 ? 15 : ratio < 0.5 ? 30 : ratio < 0.9 ? 15 : ratio <= 1.1 ? 7.5 : ratio <= 1.5 ? 45 : 30;
    }

    // ---- Naisargika
    const naisargika = naturalStrength(p);

    // ---- Drik bala (benefic aspects add, malefic subtract; one quarter of the virupas)
    let drik = 0;
    SEVEN.forEach((q) => {
      if (q === p) return;
      const qa = byId(q);
      const d = norm(lon - qa.longitude);
      let v = aspectVirupa(d);
      if (specialFull(q, qa.house, pl.house)) v = 60;
      drik += (GRAHAS[q].naturalBenefic ? 1 : -1) * (v / 4);
    });

    const total = sthana + dig + kala + cheshta + naisargika + drik;
    return {
      id: p,
      sthana: Math.round(sthana * 10) / 10,
      dig: Math.round(dig * 10) / 10,
      kala: Math.round(kala * 10) / 10,
      cheshta: Math.round(cheshta * 10) / 10,
      naisargika: Math.round(naisargika * 10) / 10,
      drik: Math.round(drik * 10) / 10,
      total: Math.round(total * 10) / 10,
      rupas: Math.round((total / 60) * 100) / 100,
      required: REQUIRED[p],
      ratio: Math.round((total / REQUIRED[p]) * 100) / 100,
      strong: total >= REQUIRED[p],
      temporal: { natonnata, paksha, tri, dina, hora, ayana },
      parts: { uchcha, sapta, ojha, kendra, drekkana },
    };
  });

  const sorted = [...planets].sort((a, b) => b.ratio - a.ratio);
  return { solar, planets, strongest: sorted[0].id, weakest: sorted[sorted.length - 1].id };
}

/* ------------------------------------------------------------------ */
/* Bhava Bala                                                           */
/* ------------------------------------------------------------------ */

export interface BhavaBalaHouse {
  house: number;
  signIndex: number;
  lord: Seven;
  directional: number;
  lordBala: number; // virupas (the lord's Shadbala)
  drishti: number; // net aspect strength on the house
  total: number;
  rupas: number;
  level: 'strong' | 'medium' | 'weak';
}

/** Phaladeepika, Bhava Bala. Whole-sign midpoints at 15° use the latter half. */
export function houseDirection(house: number, sign: number, degree = 15) {
  const peak = [2, 5, 6, 10].includes(sign) || (sign === 8 && degree < 15) ? 1
    : sign === 3 || sign === 7 ? 7
    : sign === 11 || (sign === 9 && degree >= 15) ? 4 : 10;
  const steps = Math.abs(house - peak);
  return 60 - 10 * Math.min(steps, 12 - steps);
}

export function computeBhavaBala(chart: FullChartResult, shad: ShadbalaResult): BhavaBalaHouse[] {
  const byId = (id: string) => chart.placements.find((p) => p.id === id)!;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const house = i + 1;
    const sign = (chart.ascendant.index + i) % 12;
    const lord = signLord(sign);
    const lordBala = shad.planets.find((x) => x.id === lord)!.total;
    const mid = sign * 30 + 15;
    let drishti = 0;
    SEVEN.forEach((q) => {
      const qa = byId(q);
      if (qa.signIndex === sign) return; // occupants are not counted as aspecters of their own house
      let v = aspectVirupa(norm(mid - qa.longitude));
      if (specialFull(q, qa.house, house)) v = 60;
      drishti += (GRAHAS[q].naturalBenefic ? 1 : -1) * (v / 4);
    });
    const directional = houseDirection(house, sign);
    const total = lordBala + directional + drishti;
    return { house, signIndex: sign, lord, lordBala, directional, drishti: Math.round(drishti * 10) / 10, total: Math.round(total * 10) / 10, rupas: Math.round((total / 60) * 100) / 100, level: 'medium' as BhavaBalaHouse['level'] };
  });
  const avg = rows.reduce((s, r) => s + r.total, 0) / 12;
  return rows.map((r) => ({ ...r, level: r.total >= avg * 1.1 ? 'strong' : r.total <= avg * 0.9 ? 'weak' : 'medium' }));
}
