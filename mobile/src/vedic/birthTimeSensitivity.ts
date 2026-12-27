import type { FullChartResult } from './chart';
import { getDivisionalSign } from './divisional';
import { getSiderealAscendant, getSiderealPlanetPosition } from './ephemeris';
import { nakshatraAtLongitude } from './zodiacSegments';

export type SensitivePlacement = 'lagna' | 'moonSign' | 'birthStar' | 'navamsaLagna' | 'dasamsaLagna';
export type BirthTimeComparison = { minutes: 5 | 15; changes: SensitivePlacement[] };
type PlacementSnapshot = Record<SensitivePlacement, number>;
const fields: SensitivePlacement[] = ['lagna', 'moonSign', 'birthStar', 'navamsaLagna', 'dasamsaLagna'];

function positions(asc: number, moon: number): PlacementSnapshot {
  return {
    lagna: getDivisionalSign(asc, 1),
    moonSign: getDivisionalSign(moon, 1),
    birthStar: nakshatraAtLongitude(moon).index,
    navamsaLagna: getDivisionalSign(asc, 9),
    dasamsaLagna: getDivisionalSign(asc, 10),
  };
}

/** Check both sides of the entered instant one minute at a time. This is a sampled
 * comparison of calculated placements, not birth-time rectification or a prediction. */
export function compareBirthTime(chart: FullChartResult): BirthTimeComparison[] | null {
  if (chart.input.unknownTime) return null;
  const birth = Date.parse(chart.utcIso);
  const moon = chart.placements.find((p) => p.id === 'Mo');
  if (!moon || !Number.isFinite(birth)) return null;
  const { lat, lng, ayanamsa = 'lahiri' } = chart.input;
  const center = positions(chart.lagna.longitude, moon.longitude);
  const withinFive = new Set<SensitivePlacement>();
  const withinFifteen = new Set<SensitivePlacement>();
  for (let offset = -15; offset <= 15; offset++) {
    if (offset === 0) continue;
    const at = new Date(birth + offset * 60_000);
    const sample = positions(
      getSiderealAscendant(at, lat, lng, ayanamsa),
      getSiderealPlanetPosition('Mo', at, ayanamsa).longitude,
    );
    for (const field of fields) {
      if (sample[field] === center[field]) continue;
      withinFifteen.add(field);
      if (Math.abs(offset) <= 5) withinFive.add(field);
    }
  }
  return [
    { minutes: 5, changes: fields.filter((field) => withinFive.has(field)) },
    { minutes: 15, changes: fields.filter((field) => withinFifteen.has(field)) },
  ];
}

const readingStatusCache = new WeakMap<FullChartResult, 'stable' | 'sensitive'>();

export function readingBirthTimeStatus(chart: FullChartResult): 'stable' | 'sensitive' | 'unknown' {
  if (chart.input.unknownTime) return 'unknown';
  const cached = readingStatusCache.get(chart);
  if (cached) return cached;
  const comparison = compareBirthTime(chart);
  const status = !comparison || comparison[0].changes.some(change =>
    change === 'lagna' || change === 'birthStar' || change === 'moonSign') ? 'sensitive' : 'stable';
  readingStatusCache.set(chart, status);
  return status;
}
