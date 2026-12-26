import assert from 'node:assert/strict';
import { chartReport } from '../mobile/src/services/chartReport';
import { castBirthChart } from '../mobile/src/vedic/chart';

const chart = castBirthChart({
  name: '<script>', date: '1995-08-11', time: '12:00', unknownTime: true,
  lat: 13.08, lng: 80.27, place: 'Chennai', timezone: 'Asia/Kolkata', ayanamsa: 'lahiri',
});
for (const lang of ['ta', 'en'] as const) {
  const html = chartReport(chart, lang, [{ label: 'Place', value: 'A & B' }]);
  assert.doesNotMatch(html, /<script>|undefined|NaN/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /A &amp; B/);
  assert.match(html, lang === 'ta' ? /தோராயமானவை/ : /estimates/);
  assert.equal(html.split('<tr>').length, chart.placements.length + 2);
  for (const p of chart.placements) assert.ok(html.includes(p[lang]));
}
console.log('Bilingual report, placements, unknown time and escaping passed.');
