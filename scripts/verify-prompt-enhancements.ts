import assert from 'node:assert/strict';
import { castBirthChart } from '../mobile/src/vedic/chart';
import { buildChartText, estimateTokens, followupReadingTopics, TOPIC_SPECS, type AiFocus } from '../mobile/src/vedic/exportText';
import { compactReadingHistory } from '../mobile/src/components/ai/readingHistory';
import { READING_SECTIONS, readingSectionsFor, sectionRules } from '../mobile/src/components/ai/readingSections';
import { parseReadingResponse, renderGroundedReading } from '../mobile/src/components/ai/readingResponse';

const chart = castBirthChart({ name: 'fixture', date: '1996-08-22', time: '09:15', timezone: 'Asia/Kolkata', lat: 13.08, lng: 80.27, place: 'Chennai', gender: 'male' });
const minor = castBirthChart({ ...chart.input, date: '2010-02-11', time: '23:40', lat: 9.92, lng: 78.12 });
const unknown = castBirthChart({ ...chart.input, unknownTime: true });
const today = new Date('2026-12-06T00:00:00Z');
const all = Object.keys(TOPIC_SPECS) as AiFocus[];
const base = { assessment: 'supportive', summary: 'Some possibilities are worth exploring.', positives: [], cautions: [], timing: [] };
assert.deepEqual(Object.keys(READING_SECTIONS), all);
for (const focus of all) {
  const prompt = buildChartText(chart, { focus, today, chat: true, reply: 'en' });
  const plan = readingSectionsFor(prompt, true);
  assert.ok(plan.length >= 3, focus);
  assert.equal(new Set(plan.map(p => p.id)).size, plan.length);
  assert.ok(estimateTokens(sectionRules(plan)) < 420);
  const raw = JSON.stringify({ ...base, details: Object.fromEntries(plan.map(p => [p.id, null])) });
  const parsed = parseReadingResponse(raw, plan);
  const rendered = renderGroundedReading(parsed, 'en', prompt, true, plan);
  assert.match(rendered, /Insufficient information/);
  for (const section of plan) assert.ok(rendered.includes(section.en));
  assert.throws(() => parseReadingResponse(JSON.stringify(base), plan));
  assert.throws(() => parseReadingResponse(JSON.stringify({ ...base, details: {} }), plan));
  assert.deepEqual(readingSectionsFor(prompt, false), []);
  const follow = buildChartText(chart, { focus, today, chat: true, reply: 'en', question: 'PRIVATE-QUESTION-UNIQUE' });
  assert.doesNotMatch(follow, /PRIVATE-QUESTION-UNIQUE/);
  assert.deepEqual(readingSectionsFor(follow, true), []);
  if (focus !== 'health') assert.deepEqual(readingSectionsFor(buildChartText(unknown, { focus, today, chat: true }), true), []);
}
for (const focus of ['marriage', 'children'] as const) {
  assert.deepEqual(readingSectionsFor(buildChartText(minor, { focus, today, chat: true }), true), []);
}
const multiple = buildChartText(chart, { focus: ['career','finance','health'], today, chat: true, question: 'Career, income and health?' });
const mixedPlan = readingSectionsFor(multiple, true);
assert.deepEqual(mixedPlan.map(p => p.id), ['career','finance','health']);
assert.deepEqual(readingSectionsFor(multiple, false), mixedPlan);
const multiRaw = JSON.stringify({ ...base, details: { career: 'Review skills and role fit.', finance: 'Track recurring spending.', health: null } });
const multi = renderGroundedReading(parseReadingResponse(multiRaw, mixedPlan), 'en', multiple, true, mixedPlan);
assert.match(multi, /## Career/);
assert.match(multi, /## Finance/);
assert.match(multi, /Not enough information: Wellbeing/);
const marriage = buildChartText(chart, { focus: 'marriage', today, chat: true, reply: 'ta' });
const plan = readingSectionsFor(marriage, true);
const detail = Object.fromEntries(plan.map(section => [section.id, null])) as Record<string, string | null>;
detail.romance = 'துணையுடன் வெளிப்படையாகப் பேசுவது உதவும்.';
detail.intimacy = 'இருவரின் விருப்பங்களையும் எல்லைகளையும் மதிப்பது முக்கியம்.';
const parsed = parseReadingResponse(JSON.stringify({ ...base, summary: 'உறவில் பரஸ்பரப் புரிதல் முக்கியம்.', details: detail }), plan);
const ta = renderGroundedReading(parsed, 'ta', marriage, true, plan);
assert.match(ta, /காதலும் மன ஒற்றுமையும்/);
assert.match(ta, /பரஸ்பர நெருக்கமும் புரிதலும்/);
assert.throws(() => renderGroundedReading({ ...parsed, details: { ...detail, romance: '2029ல் திருமணம் நடக்கும்.' } }, 'ta', marriage, true, plan));
assert.throws(() => parseReadingResponse(JSON.stringify({ ...base, details: { ...detail, spouse: 'Your spouse is cheating.' } }), plan));
assert.throws(() => renderGroundedReading({ ...parsed, details: { ...detail, family: detail.romance } }, 'ta', marriage, true, plan));
assert.deepEqual(followupReadingTopics('When?', ['Give me my Career reading.']), ['career']);
assert.deepEqual(followupReadingTopics('What remedies help?', ['Give me my Marriage reading.']), ['marriage']);
assert.deepEqual(followupReadingTopics('எப்போது?', ['என் தொழில் பலனை சொல்லுங்கள்.', 'திருமணம் எப்படி?']), ['marriage']);
assert.deepEqual(followupReadingTopics('Business?', ['Career']), ['business']);
const history = [...Array.from({ length: 25 }, (_, i) => [
  {role: 'user' as const, content: 'question ' + i},
  {role: 'assistant' as const, content: 'Response with distinct content '.repeat(70) + i},
]).flat(), {role: 'user' as const, content: 'Latest question'}];
const compact = compactReadingHistory(history);
assert.equal(compact.at(-1)?.content, 'Latest question');
assert.equal(compact[0].role, 'user');
assert.ok(compact.length < history.length);
assert.ok(compact.reduce((n, t) => n + estimateTokens(t.content), 0) <= 1800);
assert.equal(history.length, 51);
assert.deepEqual(compactReadingHistory([{role:'user',content:'long '.repeat(2000)}]).map(t => t.content.length), [10000]);
console.log('14 comprehensive section plans, bilingual detail render, missing/duplicate/unsupported data, follow-up routing, and bounded chat context passed.');
console.log('History estimate:', history.reduce((n,t)=>n+estimateTokens(t.content),0), '→', compact.reduce((n,t)=>n+estimateTokens(t.content),0));
