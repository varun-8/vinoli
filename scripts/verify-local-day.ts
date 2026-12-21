import assert from 'node:assert/strict';
import { addDaysStr, localDateOf } from '../mobile/src/vedic/ephemeris';
import { localDateOf as webLocalDate } from '../src/lib/vedic/ephemeris';

const examples = [
  ['2026-12-21T20:45:00Z', 'Asia/Kolkata', '2026-12-22', '2026-12-23'],
  ['2026-12-21T20:45:00Z', 'America/Los_Angeles', '2026-12-21', '2026-12-22'],
  ['2026-12-31T11:30:00Z', 'Pacific/Auckland', '2027-01-01', '2027-01-02'],
  ['2027-03-13T21:00:00Z', 'America/New_York', '2027-03-13', '2027-03-14'],
] as const;

for (const [iso, zone, today, tomorrow] of examples) {
  const date = new Date(iso);
  assert.equal(localDateOf(date, zone), today, zone);
  assert.equal(webLocalDate(date, zone), today, zone + ' web');
  assert.equal(addDaysStr(localDateOf(date, zone), 1), tomorrow, zone + ' tomorrow');
  assert.equal(addDaysStr(tomorrow, -1), today, zone + ' yesterday');
}
console.log('16 selected-city date checks passed, including year rollover and a DST weekend');
