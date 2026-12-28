import assert from 'node:assert/strict';
import reference from './ashtakavarga-reference.json';
import { BAV_TABLES, computeAshtakavarga } from '../mobile/src/vedic/ashtakavarga';
import { castBirthChart } from '../mobile/src/vedic/chart';
import { computeBhavaBala, computeShadbala, houseDirection, naturalStrength, SEVEN, solarLords } from '../mobile/src/vedic/strengthMetrics';
import { evaluateSevvaiDosha } from '../mobile/src/vedic/porutham';
import { GRAHAS, RASIS } from '../mobile/src/vedic/constants';
import { readingEvidence } from '../mobile/src/vedic/readingEvidence';

// Source order is significant. Bit zero denotes the first house from the contributor.
const sources = [...SEVEN, 'La' as const];
for (const [i, target] of SEVEN.entries()) {
  for (const [j, contributor] of sources.entries()) {
    const offsets = BAV_TABLES[target][contributor];
    assert.equal(new Set(offsets).size, offsets.length);
    for (let h = 1; h <= 12; h++) {
      assert.equal(offsets.includes(h), !!(reference.masks[i][j] & (1 << (h - 1))), target + '/' + contributor + '/' + h);
    }
  }
}
for (const { signs, bav, sav } of reference.fixtures) {
  for (let r = 0; r < 12; r++) {
    const shifted = Object.fromEntries(Object.entries(signs).map(([k,s]) => [k,(s+r)%12]));
    const result = computeAshtakavarga(shifted);
    for (let i = 0; i < 12; i++) {
      const sign = (i+r)%12;
      SEVEN.forEach((p,k) => assert.equal(result.bav[p][sign], bav[k][i]));
      assert.equal(result.sav[sign], sav[i]);
    }
  }
}
assert.throws(() => computeAshtakavarga({}), RangeError);
// Independent B.V. Raman example in PyJHora. Vinoli records minute precision.
const base = { name: 'Fixture', place: '', date: '1918-10-16', time: '14:22',
  timezone: 'Asia/Kolkata', lat: 13, lng: 77 + 35/60, ayanamsa: 'raman' as const };
const chart = castBirthChart(base);
const shad = computeShadbala(chart);
const values = shad.planets;
assert.deepEqual(values.map(p => p.parts.sapta), [90,48.75,90,135,71.25,116.25,97.5]);
assert.deepEqual(values.map(p => p.parts.ojha), [30,15,15,30,15,30,15]);
assert.deepEqual(values.map(p => p.parts.kendra), [60,30,30,60,15,15,30]);
assert.deepEqual(values.map(p => p.parts.drekkana), [15,0,0,0,0,15,0]);
assert.deepEqual(values.map(p => p.temporal.tri), [0,0,0,0,60,0,60]);
assert.deepEqual(values.map(p => p.temporal.dina), [0,0,0,45,0,0,0]);
assert.deepEqual(values.map(p => p.temporal.hora), [0,60,0,0,0,0,0]);
for (const [i, p] of values.entries()) {
  assert.ok(Math.abs(naturalStrength(p.id) - [60,51.43,17.14,25.70,34.28,42.85,8.57][i]) < 0.02);
  assert.ok(Math.abs(p.temporal.natonnata - [48.32,11.68,11.68,60,48.32,48.32,11.68][i]) < 0.4);
  assert.ok(Math.abs(p.temporal.ayana - [38.12,43.44,1.84,41.25,59.4,23.75,13.75][i]) < 0.6);
}
// Explicitly report disagreement rather than certifying totals or tuning them to the fixture.
console.log('Raman total differences in virupas', values.map((p,i) =>
  (p.total - [424.24,389.80,306.20,537.02,433.71,376.15,389.21][i]).toFixed(2)));
assert.equal(computeShadbala(castBirthChart({ ...base, unknownTime: true })).solar, null);
assert.equal(computeShadbala(castBirthChart({ ...base, lat: 80, date: '2020-06-22' })).solar, null);
for (const [at, p] of [[0,'Me'], [4.99,'Me'], [5,'Su'], [10,'Sa'], [15,'Mo'], [18,'Ve'], [21,'Ma']] as const) {
  assert.equal(solarLords(at,0,15,24,3)?.tribhaga, p);
}
assert.equal(solarLords(24,0,15,24,3),null);
assert.equal(solarLords(0,0,15,24,3)?.hora,'Me');
assert.equal(solarLords(1,0,15,24,3)?.hora,'Mo');
assert.equal(solarLords(0.99,0,15,23,3)?.hora,'Mo');
for (const [sign, peak] of [10,10,1,7,10,1,1,7,10,4,1,4].entries()) {
  for (let step = 0; step < 12; step++) {
    assert.equal(houseDirection((peak-1+step)%12+1, sign), [60,50,40,30,20,10,0,10,20,30,40,50][step]);
  }
}
assert.equal(houseDirection(1,8,14.999),60);
assert.equal(houseDirection(10,9,14.999),60);
for (const h of computeBhavaBala(chart,shad)) {
  assert.ok(Math.abs(h.total - h.lordBala - h.drishti - h.directional) < 0.11);
}
const states = new Set<string>();
const samples = Array.from({ length: 12 }, (_,m) => castBirthChart({
  ...base, date:'1996-' + String(m+1).padStart(2,'0') + '-12',
}));
samples.push(castBirthChart({ ...base, date:'1993-04-12', time:'06:40', lat:9.92, lng:78.12, ayanamsa:'lahiri' }));
for (const c of samples) {
  const sign = (id: string) => c.placements.find(p => p.id === id)!.signIndex;
  assert.equal(c.yogas.some(y => y.id === 'gajakesari' && y.present), (sign('Ju')-sign('Mo')) % 3 === 0);
  assert.equal(c.yogas.some(y => y.id === 'budhaditya' && y.present), sign('Su') === sign('Me'));
  const check = evaluateSevvaiDosha(c);
  const yoga = c.yogas.find(y => y.id === 'kuja-dosha')!;
  assert.equal(yoga.present, check.hasDosha);
  assert.equal(yoga.severity === 'mild', check.cancelled);
  states.add(check.hasDosha ? 'present' : check.cancelled ? 'cancelled' : 'absent');
  const { roles } = readingEvidence(c, [1,2,3,4,5,6,7,8,9,10,11,12], []);
  assert.equal(roles.length,7);
  for (const role of roles) {
    for (const h of role.owns) assert.equal(RASIS[(c.ascendant.index+h-1)%12].lord,role.id);
    const host = RASIS[c.placements.find(p => p.id === role.id)!.signIndex].lord;
    assert.equal(role.relation, host === role.id ? 'self' : GRAHAS[role.id].friends.includes(host) ? 'friend'
      : GRAHAS[role.id].enemies.includes(host) ? 'enemy' : 'neutral');
  }
}
assert.equal(states.size,3);
console.log('672 contribution cells, 192 worked cells with all rotations, strength components, lord relations and Sevvai states passed.');
