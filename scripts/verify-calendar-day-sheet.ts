import assert from 'node:assert/strict';
import { calendarMarriageMuhurtham } from '../mobile/src/components/calendar/marriageMuhurtham';
import { findMuhurthamDays } from '../mobile/src/vedic/muhurtham';
import { calendarAgenda } from '../mobile/src/components/calendar/calendarAgenda';
import { tamilNaduHolidays } from '../mobile/src/components/calendar/tamilNaduHolidays';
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
assert.deepEqual([...completed], []);
old();
afterSheetPaint(() => completed.push('new date'), request, cancel);
paint();
assert.deepEqual([...completed], []);
paint();
assert.deepEqual([...completed], ['new date']);
const close = afterSheetPaint(() => completed.push('closed'), request, cancel);
close();
paint();
paint();
assert.deepEqual(completed, ['new date']);

// Drik Panchang's published Chennai wedding calendar (2026, geoname 1264527).
// May 16 and June 15 partially overlap Adhika Masa, so a day-only screen excludes them.
const chennai = [13.0827, 80.2707, 'Asia/Kolkata'] as const;
for (const date of ['2026-05-16', '2026-05-18', '2026-05-25', '2026-05-29', '2026-06-15']) {
  const [day] = findMuhurthamDays('marriage', date, 1, ...chennai);
  assert.equal(day.excluded, 'adhika-masa', date);
  assert.equal(day.rating, 'avoid', date);
  assert.equal(calendarMarriageMuhurtham(date, ...chennai).favourable, false, date);
}
for (const date of ['2026-05-15', '2026-06-16']) {
  assert.equal(findMuhurthamDays('marriage', date, 1, ...chennai)[0].excluded, undefined, date);
}
assert.equal(findMuhurthamDays('travel', '2026-05-18', 1, ...chennai)[0].excluded, undefined);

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
  // All the data displayed in the expanded selected-day timetable is already
  // computed locally; the displayed transitions must have a following term.
  for (const transition of [details.tithiEnd, details.nakshatraEnd, details.yogaEnd, details.karanaEnd]) {
    assert.ok(transition.nextTa && transition.nextEn);
  }
  assert.ok(p.tithi.pakshaTa && p.tithi.pakshaEn);
  assert.ok(extras.rituTa && extras.ayanaTa && details.dayLength && details.moonRasi.ta);
  for (const slots of [p.gowriNallaNeram, p.gowriNight]) {
    assert.equal(slots.length, 8);
    for (const slot of slots) {
      assert.ok(slot.nameTa && slot.nameEn && slot.startTime && slot.endTime);
      assert.ok(slot.quality === 'good' || slot.quality === 'avoid');
    }
  }
  for (const isDay of [true, false]) {
    const slots = p.horai.filter(slot => slot.isDay === isDay);
    assert.equal(slots.length, 12);
    assert.ok(slots.every(slot => slot.lordTa && slot.lordEn && slot.startTime && slot.endTime));
  }
}
const holiday = tamilNaduHolidays(2027).filter((h) => h.date === '2027-08-15');
assert.equal(holiday.length, 2);
const cells = [null, { dateStr: '2027-08-15', day: 15 }, { dateStr: '2027-08-16', day: 16, vratamType: 'purnima' }];
const labels = () => ({ label: 'பௌர்ணமி', icon: 'full' as const });
const agenda = calendarAgenda(cells, { '2027-08-15': holiday }, 'ta', null, labels);
assert.deepEqual(agenda[0].titles, holiday.map((h) => h.nameTa));
assert.equal(agenda[0].icon, 'holiday');
assert.equal(agenda[1].icon, 'full');
assert.equal(calendarAgenda(cells, { '2027-08-15': holiday }, 'ta', '2027-08-16', labels).length, 1);
console.log('Calendar day sheet: deferred and cancelled work, local date shifts, and Tamil values passed.');
