import assert from 'node:assert/strict';
import { castBirthChart, type BirthInput } from '../mobile/src/vedic/chart';
import { RASIS } from '../mobile/src/vedic/constants';
import { vimshottariAt } from '../mobile/src/vedic/dasha';
import { TOPICS } from '../mobile/src/components/ai/topics';
import { buildChartText, buildTopicReadingPackets, estimateTokens, inferReadingTopics, PROMPT_TOKEN_LIMIT,
  READING_DEPTH, requiredSections, TOPIC_SPECS, type AiFocus } from '../mobile/src/vedic/exportText';
import { getDignity, uchchaBala, isCombust } from '../mobile/src/vedic/strengths';
import { charaKarakas, lordEvidence, padaSign, readingEvidence } from '../mobile/src/vedic/readingEvidence';
import { evaluateSevvaiDosha } from '../mobile/src/vedic/porutham';
import { parseReadingResponse, renderGroundedReading, READING_RESPONSE_RULES } from '../mobile/src/components/ai/readingResponse';
import { computeBhavaBala, computeShadbala } from '../mobile/src/vedic/strengthMetrics';

const input: BirthInput = { name: 'PRIVATE-NAME', date: '1996-08-22', time: '09:15', timezone: 'Asia/Kolkata',
  lat: 13.08, lng: 80.27, place: 'PRIVATE-PLACE', ayanamsa: 'lahiri', gender: 'male' };
const chart = castBirthChart(input);
const today = new Date('2026-12-06T00:00:00Z');
const opts = { today, reply: 'en', chat: true } as const;
const unknown = castBirthChart({ ...input, unknownTime: true });
const topics = TOPICS.map(t => t.id);
assert.deepEqual(topics, Object.keys(READING_DEPTH));
assert.deepEqual(topics, Object.keys(TOPIC_SPECS));
assert.equal(chart.utcIso, '1996-08-22T03:45:00.000Z');
assert.notEqual(castBirthChart({ ...input, lng: -80.27 }).ascendant.index, chart.ascendant.index);
assert.equal(castBirthChart({ ...input, timezone: 'America/New_York' }).utcIso, '1996-08-22T13:15:00.000Z');
for (const [id, sign, deg, expected] of [
  ['Mo', 1, 2.9999, 'Exalted'], ['Mo', 1, 3, 'Moolatrikona'], ['Me', 5, 14.999, 'Exalted'],
  ['Me', 5, 15, 'Moolatrikona'], ['Me', 5, 20, 'Own sign'], ['Me', 11, 22, 'Debilitated'],
] as const) assert.equal(getDignity(id, sign, deg), expected);
// Independent inclusive counts for all possible distances, rotated through every base.
for (let base = 0; base < 12; base++) {
  [10, 3, 5, 4, 9, 11, 10, 3, 5, 4, 9, 11].forEach((offset, i) =>
    assert.equal(padaSign(base, (base + i) % 12), (base + offset - 1) % 12));
}
const roles = charaKarakas(chart.placements);
assert.equal(Object.keys(roles).length, 7);
const classical = chart.placements.filter(p => !['Ra', 'Ke', 'La'].includes(p.id));
assert.equal(roles.Darakaraka?.degInSign, Math.min(...classical.map(x => x.degInSign)));
assert.equal(roles.Atmakaraka?.degInSign, Math.max(...classical.map(x => x.degInSign)));
assert.deepEqual(charaKarakas(classical.map(p => ({ ...p, degInSign: 5 }))), {});
const a = { ...classical[0], dignity: 'Own sign' as const, combust: false };
const b = { ...a, id: classical[1].id };
for (const [factors, grade] of [
  [[], 'insufficient'], [[a,a], 'weak'], [[a,b], 'strong support'],
  [[a,{ ...b, dignity: 'Debilitated' }], 'mixed'],
  [[{ ...a, dignity: 'Debilitated' }, { ...b, dignity: 'Neutral', combust: true }], 'strong caution'],
] as const) assert.equal(lordEvidence([...factors]).grade, grade);
const audit = readingEvidence(chart, [7, 2, 5, 8, 12], ['UL', 'A7', 'UL']);
assert.deepEqual(audit.padas.map(p => p.code), ['UL','A7']);
for (const pair of audit.conjunctions) {
  const [one, two] = [pair.a, pair.b].map(id => chart.placements.find(p => p.id === id)!);
  assert.equal(one.signIndex, two.signIndex);
  assert.equal(pair.separation, Math.abs(one.longitude - two.longitude));
}
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
assert.deepEqual(Object.values(chart.ashtakavarga.bav).map(sum), [48,49,39,54,56,52,39]);
assert.equal(sum(chart.ashtakavarga.sav), 337);
chart.ashtakavarga.sav.forEach((n, i) => assert.equal(n, sum(Object.values(chart.ashtakavarga.bav).map(row => row[i]))));
for (const [id, peak] of [['Su',10],['Mo',33],['Ma',298],['Me',165],['Ju',95],['Ve',357],['Sa',200]] as const) {
  assert.equal(uchchaBala(id, peak), 60);
  assert.equal(uchchaBala(id, (peak + 180) % 360), 0);
  assert.equal(uchchaBala(id, (peak + 90) % 360), 30);
}
assert.ok(isCombust('Me', 359, 1));
assert.ok(!isCombust('Me', 60, 1));
const shad = computeShadbala(chart);
assert.equal(shad.planets.filter(p => Number.isFinite(p.total)).length, 7);
assert.equal(computeBhavaBala(chart, shad).filter(h => Number.isFinite(h.total)).length, 12);
const markers: Record<AiFocus, RegExp> = {
  general: /temperament/, career: /overseas work/, business: /delegation/, finance: /irregular expenses/,
  marriage: /physical intimacy/, children: /caregiver/, family: /unequal workloads/, health: /busy days/,
  education: /credentials/, property: /repair costs/, foreign: /isolation/, legal: /neutral mediator/,
  spiritual: /solitary reflection/, timing: /short-term priorities/,
};
const current = vimshottariAt(chart.dasha.mahadashas, today);
for (const focus of topics) {
  const text = buildChartText(chart, { ...opts, focus });
  const tamil = buildChartText(chart, { ...opts, focus, reply: 'ta' });
  for (const point of [...TOPIC_SPECS[focus].ask, ...READING_DEPTH[focus]]) {
    assert.ok(tamil.includes(point) && text.includes(point), point);
  }
  assert.match(tamil, /தமிழ்|தமிழில்/);
  const limited = buildChartText(unknown, { ...opts, focus });
  assert.match(text, markers[focus]);
  for (const q of READING_DEPTH[focus]) assert.equal(text.split(q).length, 2, q);
  for (const other of topics.filter(t => t !== focus)) assert.ok(!text.includes(READING_DEPTH[other][0]));
  assert.doesNotMatch(text, /PRIVATE-|NaN|undefined|four concise|two short bullets|Markdown|Shadbala|Bhava Bala/);
  assert.ok(estimateTokens(text) < PROMPT_TOKEN_LIMIT, focus);
  assert.doesNotMatch(limited, /^@window|D1 PLANETS|LORD AUDIT|06:00|possible spouse traits/m);
  const focused = buildChartText(chart, { ...opts, focus, question: 'What should I watch for?' });
  assert.match(focused, /Specific Question Reading/);
  assert.ok(!focused.includes(READING_DEPTH[focus][0]));
  if (focus === 'health') {
    assert.doesNotMatch(text, /LORD AUDIT|D1 PLANETS|@window|Age today/);
    assert.equal(text, limited);
    continue;
  }
  assert.match(text, /Comprehensive Topic Reading/);
  assert.match(text, /not clear from supplied chart/);
  assert.match(limited, /BIRTH TIME UNKNOWN/);
  assert.match(text, /LORD AUDIT/);
  assert.match(text, /VIMSHOTTARI DASHA/);
  assert.ok(text.includes(current.currentMahadasha.lordEn + ' MD'));
  assert.ok(text.includes(current.currentBhukti.lordEn + ' bhukti'));
  assert.ok(text.includes(current.currentAntaram.lordEn + ' antaram'));
  assert.match(text, /## SLOW TRANSITS/);
  assert.doesNotMatch(focused, /POINTS TO COVER|Comprehensive Topic Reading/);
  for (const h of TOPIC_SPECS[focus].houses) {
    const index = (chart.ascendant.index + h - 1) % 12;
    const lord = RASIS[index].lord;
    assert.ok(lord !== 'Ra' && lord !== 'Ke');
    const row = text.split('\n').find(line => line.startsWith('H' + h + ' '));
    assert.ok(row?.endsWith('BAV ' + chart.ashtakavarga.bav[lord][index] + '/8'));
    assert.ok(text.includes('H' + h + '=' + chart.ashtakavarga.sav[index]));
  }
  assert.match(text, /D1 PLANETS/);
  assert.match(text, /SAV context/);
  for (const h of TOPIC_SPECS[focus].houses) assert.match(text, new RegExp('^H' + h + ' .*lord ', 'm'));
  for (const code of TOPIC_SPECS[focus].vargas.filter(v => !['D1','D60'].includes(v))) assert.match(text, new RegExp('^' + code + ' ', 'm'));
  assert.equal(/Projections: UL /.test(text), focus === 'marriage');
  const incomplete = buildChartText({ ...chart, placements: [] }, { ...opts, focus });
  assert.match(incomplete, /INCOMPLETE DATA/);
  assert.doesNotMatch(incomplete, /D1 PLANETS|@window/);
}
const otherChart = castBirthChart({ ...input, date: '1991-08-14', time: '04:50', lat: 9.9252, lng: 78.1198 });
assert.notDeepEqual(readingEvidence(otherChart, [7,2,5,8,12], ['UL','A7']), audit);
const marriage = buildChartText(chart, { ...opts, focus: 'marriage' });
assert.match(marriage, /@window marriage-1/);
assert.ok(marriage.includes(evaluateSevvaiDosha(chart).noteEn));
assert.doesNotMatch(marriage, /Kuja Dosha \(Sevvai Dosham\)/);
assert.doesNotMatch(buildChartText(chart, { ...opts, focus: 'legal' }), /^@window/m);
const absent = buildChartText({ ...chart, yogas: [], shodasavarga: [] }, { ...opts, focus: 'marriage' });
assert.doesNotMatch(absent, /^D9 |## YOGAS|Navamsa \(D9\):/m);
assert.match(buildChartText(chart, { focus: 'marriage', today, reply: 'ta' }), /கொடுக்கப்பட்ட ஜாதகத்திலிருந்து/);
assert.match(buildChartText(chart, { focus: 'marriage', today, reply: 'both' }), /then one short English line/);
assert.deepEqual(inferReadingTopics('What about romance?'), ['marriage']);
assert.deepEqual(inferReadingTopics('காதல்'), ['marriage']);
assert.ok(requiredSections(['spiritual']).has('dashaTimeline'));
const group: AiFocus[] = ['career', 'finance', 'marriage', 'career'];
const multi = buildChartText(chart, { ...opts, focus: group, question: 'Career, income and marriage?' });
assert.equal(multi.split('## D1 PLANETS').length, 2);
assert.doesNotMatch(multi, /ONLY ONE TOPIC|possible spouse traits/);
for (const id of new Set(group)) assert.ok(multi.includes('COMPUTED FACTS — ' + TOPIC_SPECS[id].title.toUpperCase()));
assert.deepEqual(buildTopicReadingPackets(chart, { ...opts, focus: group }).map(p => p.focus), [...new Set(group)]);
assert.ok(estimateTokens(multi) < PROMPT_TOKEN_LIMIT);
console.log('Combined chat estimate', estimateTokens(multi));
const response = { assessment: 'mixed', summary: 'Shared goals may help, but personal space could cause friction.',
  positives: ['Open conversations may come easily.', 'Make room for separate interests.', 'Discuss family visits together.',
    'Agree on a savings routine.', 'Check in about comfort and boundaries.'], cautions: ['Avoid assuming agreement about spending.'],
  timing: ['marriage-1 | Review expectations together.', 'career-1 | Unrelated point.'] };
for (const summary of ['You will have exactly two relationships.', 'Your spouse is cheating.', 'You will develop diabetes.', 'Your Upapada indicates success.']) {
  assert.throws(() => parseReadingResponse(JSON.stringify({ ...response, summary })));
}
const parsed = parseReadingResponse(JSON.stringify(response));
const rendered = renderGroundedReading(parsed, 'en', marriage + '\n' + READING_RESPONSE_RULES, true);
assert.match(rendered, /## Timing/);
assert.doesNotMatch(rendered, /Unrelated point|@window|D1/);
assert.throws(() => renderGroundedReading(parsed, 'en', '# VEDIC READING — INCOMPLETE DATA', true));
assert.throws(() => renderGroundedReading({ ...parsed, summary: 'Guaranteed in 2028.' }, 'en', marriage, true));
console.log(rendered);
console.log('All 14 topics, evidence, modes, conditions, projections and renderer passed.');

// Saved profiles contain inputs. Older profiles need no evidence fields or migration.
const legacy = JSON.stringify({ ...input, id: 'legacy-id', gender: undefined, ayanamsa: undefined });
const restored = JSON.parse(legacy);
const oldChart = castBirthChart(restored);
assert.match(buildChartText(oldChart, { ...opts, focus: 'marriage' }), /Projections: UL/);
assert.equal(JSON.stringify(restored), legacy);
assert.doesNotMatch(buildChartText({ ...chart, dasha: { ...chart.dasha, mahadashas: [] } },
  { ...opts, focus: 'career' }), /@window|D1 PLANETS/);

const taFixture = parseReadingResponse(JSON.stringify({
  assessment: 'mixed', summary: 'குடும்ப எதிர்பார்ப்புகளில் கருத்து வேறுபாடு இருக்கலாம்.',
  cautions: ['செலவுகளைப் பற்றிப் பேசாமல் முடிவெடுக்க வேண்டாம்.'],
  positives: ['இருவருக்கும் ஏற்ற சேமிப்புப் பழக்கத்தை உருவாக்கலாம்.'],
  timing: ['career-1 | தேவையற்ற குறிப்பு.'],
}));
const taAnswer = renderGroundedReading(taFixture, 'ta', marriage, true);
assert.match(taAnswer, /கவனிக்க வேண்டியவை/);
assert.doesNotMatch(taAnswer, /தேவையற்ற|career-1/);
console.log(taAnswer);

let peak = 0;
let count = 0;
for (const [i, first] of topics.entries()) {
  for (let j = i + 1; j < topics.length; j++) {
    for (let k = j + 1; k < topics.length; k++) {
      const focus = [first, topics[j], topics[k]];
      const combined = buildChartText(chart, { ...opts, focus, reply: 'ta',
        question: 'இந்த மூன்று விஷயங்களிலும் எனக்கு என்ன பலன்?' });
      const tokens = estimateTokens(combined);
      assert.ok(tokens < PROMPT_TOKEN_LIMIT, focus.join(',') + ' ' + tokens);
      assert.equal(combined.split('## D1 PLANETS').length, 2);
      for (const sector of focus) {
        if (sector === 'health') continue;
        assert.ok(combined.includes('COMPUTED FACTS — ' + TOPIC_SPECS[sector].title.toUpperCase()));
        for (const v of TOPIC_SPECS[sector].vargas.filter(code => !['D1', 'D60'].includes(code))) {
          assert.equal(combined.split('\n' + v + ' ').length, 2);
        }
      }
      peak = Math.max(peak, tokens);
      count++;
    }
  }
}
console.log(count, 'three-topic Tamil chats, maximum estimate', peak);
