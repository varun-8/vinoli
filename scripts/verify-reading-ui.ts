import { isChartScreen, recentChart } from '../mobile/src/services/recentChartNavigation';
import assert from 'node:assert/strict';
import { chooseDayMarker } from '../mobile/src/components/calendar/dayMarkerSelection';
import { castBirthChart, type BirthInput } from '../mobile/src/vedic/chart';
import { compareBirthTime, type SensitivePlacement } from '../mobile/src/vedic/birthTimeSensitivity';

const saved = [{ id: 'sample-aditya' }, { id: 'newly-created' }, { id: 'last-actually-opened' }];
assert.equal(recentChart(saved, 'last-actually-opened')?.id, 'last-actually-opened');
assert.equal(recentChart(saved, 'sample-aditya'), undefined);
assert.equal(recentChart(saved, 'deleted'), undefined);
assert.equal(isChartScreen(['(tabs)']), false);
assert.equal(isChartScreen(['(tabs)', 'index']), false);
assert.equal(isChartScreen(['newchart']), false);
assert.equal(isChartScreen(['(tabs)', 'jathagam']), true);
assert.equal(isChartScreen(['jathagam-detail']), true);

const priority = ['holiday', 'festival', 'caution', 'observance'] as const;
for (let mask = 0; mask < 16; mask++) {
  const flags = Array.from({ length: 4 }, (_, i) => Boolean(mask & (1 << i)));
  assert.equal(chooseDayMarker({
    holiday: flags[0], festival: flags[1], personalAlert: flags[2], observance: flags[3],
  }), priority[flags.indexOf(true)] ?? null);
}

const input: BirthInput = {
  name: 'Fixture', date: '1996-08-22', time: '09:15',
  place: 'Chennai', lat: 13.0827, lng: 80.2707, timezone: 'Asia/Kolkata', ayanamsa: 'lahiri',
};
const chart = castBirthChart(input);
assert.equal(compareBirthTime(castBirthChart({ ...input, unknownTime: true })), null);
const windows = compareBirthTime(chart)!;
assert.deepEqual(windows.map((w) => w.minutes), [5, 15]);
assert.ok(windows[0].changes.every((key) => windows[1].changes.includes(key)));

function placements(c: ReturnType<typeof castBirthChart>): Record<SensitivePlacement, number | undefined> {
  return {
    lagna: c.ascendant.index, moonSign: c.moonSign.index, birthStar: c.nakshatra.index,
    navamsaLagna: c.shodasavarga.find((v) => v.meta.code === 'D9')?.lagnaSign,
    dasamsaLagna: c.shodasavarga.find((v) => v.meta.code === 'D10')?.lagnaSign,
  };
}
const base = placements(chart);
for (const [index, times] of [['09:10', '09:20'], ['09:00', '09:30']].entries()) {
  for (const time of times) {
    const changed = placements(castBirthChart({ ...input, time }));
    for (const key of Object.keys(base) as SensitivePlacement[]) {
      if (changed[key] !== base[key]) assert.ok(windows[index].changes.includes(key), key);
    }
  }
}
console.log('Calendar priority, Home recency, unknown-time guard, and sampled birth-time comparisons passed');
