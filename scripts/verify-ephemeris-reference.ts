import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { PlanetId } from '../mobile/src/vedic/constants';
import { getAyanamsa, getJulianDay, getSiderealAscendant, getSiderealPlanetPosition } from '../mobile/src/vedic/ephemeris';

interface Fixture {
  iso: string;
  lat: number;
  lon: number;
  ayanamsa: number;
  asc: number;
  planets: Record<Exclude<PlanetId, 'La'>, number>;
}
const fixtures = JSON.parse(readFileSync(path.resolve('scripts/swiss-lahiri-fixtures.json'), 'utf8')) as Fixture[];
const angleError = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
let max = 0;
let comparisons = 0;
for (const fixture of fixtures) {
  const instant = new Date(fixture.iso);
  const check = (label: string, actual: number, expected: number) => {
    const error = angleError(actual, expected);
    assert.ok(error <= 0.02, [fixture.iso, label, actual, expected, error].join(' '));
    max = Math.max(max, error);
    comparisons++;
  };
  check('mean Lahiri ayanamsa', getAyanamsa(getJulianDay(instant), 'lahiri'), fixture.ayanamsa);
  check('sidereal ascendant', getSiderealAscendant(instant, fixture.lat, fixture.lon, 'lahiri'), fixture.asc);
  for (const [planet, expected] of Object.entries(fixture.planets)) {
    check(planet, getSiderealPlanetPosition(planet as Exclude<PlanetId, 'La'>, instant, 'lahiri').longitude, expected);
  }
}
console.log(comparisons + ' Lahiri reference checks passed; maximum angular difference ' + max.toFixed(6) + ' degrees');
