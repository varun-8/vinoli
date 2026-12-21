import assert from 'node:assert/strict';
import { afterSheetPaint } from '../mobile/src/components/calendar/afterSheetPaint';
import { computeDayDetails } from '../mobile/src/vedic/dayDetails';
import { addDaysStr, localDateOf } from '../mobile/src/vedic/ephemeris';
import { computePanchangam, getTamilCalendarExtras } from '../mobile/src/vedic/panchangam';

const jobs = new Map<number, () => void>();
let nextId = 0;
const request = (job: () => void) => { jobs.set(++nextId, job); return nextId; };
const cancel = (id: number) => { jobs.delete(id); };
const paint = () => {
  for (const [id, job] of [...jobs]) if (jobs.delete(id)) job();
};

const completed: string[] = [];
const old = afterSheetPaint(() => completed.push('old date'), request, cancel);
paint();
assert.deepEqual(completed, []);
old();
afterSheetPaint(() => completed.push('new date'), request, cancel);
paint();
assert.deepEqual(completed, []);
paint();
assert.deepEqual(completed, ['new date']);
const close = afterSheetPaint(() => completed.push('closed'), request, cancel);
close();
paint();
paint();
assert.deepEqual(completed, ['new date']);

const sameInstant = new Date('2026-12-31T20:45:00Z');
assert.equal(localDateOf(sameInstant, 'Asia/Kolkata'), '2027-01-01');
assert.equal(localDateOf(sameInstant, 'America/Los_Angeles'), '2026-12-31');
assert.equal(addDaysStr('2026-12-31', 1), '2027-01-01');
assert.equal(addDaysStr('2027-01-01', -1), '2026-12-31');
assert.equal(addDaysStr('2028-02-28', 1), '2028-02-29');
assert.equal(addDaysStr('2028-02-29', 1), '2028-03-01');

const cases = [
  { lat: 13.08, lng: 80.27, tz: 'Asia/Kolkata', date: '2026-12-22' },
  { lat: 34, lng: -118, tz: 'America/Los_Angeles', date: '2026-12-21' },
];
for (const { lat, lng, tz, date } of cases) {
  const p = computePanchangam(date, lat, lng, tz);
  const extras = getTamilCalendarExtras(date, lat, lng, tz);
  const details = computeDayDetails(date, lat, lng, tz, extras);
  assert.ok(p.tithi.ta && p.nakshatra.ta && p.yoga.ta && p.karana.ta && p.vara.ta);
  assert.ok(extras.tamilDay > 0);
  assert.match(details.tithiEnd.until, /\d/);

}
console.log('Calendar day sheet: deferred and cancelled work, local date shifts, and Tamil values passed.');
