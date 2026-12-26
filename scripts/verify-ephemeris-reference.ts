import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { AyanamsaType, PlanetId } from '../mobile/src/vedic/constants';
import { getAyanamsa, getJulianDay, getSiderealAscendant, getSiderealPlanetPosition } from '../mobile/src/vedic/ephemeris';

interface Fixture {
  method?: AyanamsaType;
  iso: string;
  lat: number;
  lon: number;
  ayanamsa: number;
  asc: number;
  planets: Record<Exclude<PlanetId, 'La'>, number>;
}
// Alternative fixtures use Swiss Ephemeris 2.10.03 with sidereal modes 5, 3 and 0 (UT).
const fixtures = ['swiss-lahiri-fixtures.json', 'swiss-sidereal-fixtures.json'].flatMap(file =>
  JSON.parse(readFileSync(path.resolve('scripts', file), 'utf8').replace(/^\uFEFF/, '')) as Fixture[]);
const angleError = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
let max = 0;
let comparisons = 0;
for (const fixture of fixtures) {
  const instant = new Date(fixture.iso);
  const method = fixture.method ?? 'lahiri';
  const check = (label: string, actual: number, expected: number) => {
    const error = angleError(actual, expected);
    assert.ok(error <= 0.02, [method, fixture.iso, label, actual, expected, error].join(' '));
    max = Math.max(max, error);
    comparisons++;
  };
  check('mean ayanamsa', getAyanamsa(getJulianDay(instant), method), fixture.ayanamsa);
  check('sidereal ascendant', getSiderealAscendant(instant, fixture.lat, fixture.lon, method), fixture.asc);
  for (const [planet, expected] of Object.entries(fixture.planets)) {
    check(planet, getSiderealPlanetPosition(planet as Exclude<PlanetId, 'La'>, instant, method).longitude, expected);
  }
}
console.log(comparisons + ' sidereal reference checks passed; maximum angular difference ' + max.toFixed(6) + ' degrees');
