import { vimshottariAt } from '../mobile/src/vedic/dasha';
import { computeTenPorutham } from '../mobile/src/vedic/porutham';
import { doubleTransit, slowTransits, vargaLines } from '../mobile/src/vedic/promptFacts';
import { castBirthChart } from '../mobile/src/vedic/chart';
import { buildChartText, buildTopicReadingPackets, classifyReadingTopics, inferReadingTopics, estimateTokens, PROMPT_TOKEN_LIMIT, TOPIC_SPECS, AiFocus, AiSections } from '../mobile/src/vedic/exportText';

const charts = [
  castBirthChart({ name: 'T', date: '1996-08-22', time: '09:15', timezone: 'Asia/Kolkata', lat: 13.08, lng: 80.27, place: 'Chennai', ayanamsa: 'lahiri', gender: 'male' } as any),
  castBirthChart({ name: 'S', date: '2010-02-11', time: '23:40', timezone: 'Asia/Kolkata', lat: 9.92, lng: 78.12, place: 'Madurai', ayanamsa: 'lahiri', gender: 'female' } as any),
  castBirthChart({ name: 'U', date: '1971-11-03', time: '06:00', unknownTime: true, timezone: 'Asia/Kolkata', lat: 11.0, lng: 76.96, place: 'Coimbatore', ayanamsa: 'lahiri', gender: 'female' } as any),
];
const today = new Date('2026-12-06T00:00:00Z');
const ALL: AiSections = { birthPanchangam: true, houseLords: true, karakas: true, doshas: true, transits: true, today: true, remedies: true, vargas: true, ashtakavarga: true, dashaTimeline: true };
const topics = Object.keys(TOPIC_SPECS) as AiFocus[];
let bad = 0;
let worst = 0;
const fail = (m: string) => { bad++; console.log('FAIL', m); };
const check = (label: string, focus: AiFocus[], txt: string) => {
  const tk = estimateTokens(txt);
  worst = Math.max(worst, tk);
  if (tk >= PROMPT_TOKEN_LIMIT) fail(`${label}: ${tk} tokens`);
  if (/ASK FIRST|Please answer these|reply with only a short list of questions/i.test(txt) || !txt.includes('Do NOT ask the user any questions')) fail(`${label}: question rule`);
  if (focus.length === 1 && focus[0] === 'health') {
    if (!txt.startsWith('# WELLNESS GUIDANCE ONLY') || /D1 PLANETS|@window|DOSHA CHECKS|birth star/i.test(txt)) fail(`${label}: wellness prompt contains chart evidence`);
    return;
  }
  if (/BIRTH TIME (UNKNOWN|SENSITIVE)/.test(txt)) {
    for (const hidden of ['D1 PLANETS', '## TOPIC TIMELINE', 'Lagna ', 'Age today', '06:00']) {
      if (txt.includes(hidden)) fail(label + ': estimated-time chart leaked ' + hidden);
    }
    if (!txt.includes('Do not give event dates') || !txt.includes('Stable Moon sign')) fail(label + ': missing uncertainty guard');
    return;
  }
  if (/\*\*Basis:\*\*|state the assumption|cite BAV bindus/.test(txt)) fail(label + ': shows technical basis or invents life facts');
  if (!txt.includes('State the strongest supported adverse tendency') || !txt.includes('Do not offset every warning')) fail(label + ': missing rule for direct cautions');
  for (const need of ['ANSWER FORMAT', '## POINTS TO COVER', '## NATIVE', 'Age today', '## TOPIC TIMELINE', 'D1 PLANETS']) if (!txt.includes(need)) fail(`${label}: missing ${need}`);
  focus.forEach((f) => {
    const minor = Number(/Age today: (\d+)/.exec(txt)?.[1]) < 18;
    const first = minor && (f === 'marriage' || f === 'children')
      ? 'For a minor discuss only age-appropriate communication and family support.'
      : TOPIC_SPECS[f].ask[0].slice(0, 30);
    if (!txt.includes(first)) fail(`${label}: first point of ${f}`);
    if (focus.length > 1 && !txt.includes(`. ${TOPIC_SPECS[f].title}`)) fail(`${label}: heading ${f}`);
  });
  if (focus.length === 1) {
    const spec = TOPIC_SPECS[focus[0]];
    for (const hn of spec.houses) if (!new RegExp(`^H${hn} `, 'm').test(txt)) fail(`${label}: house ${hn}`);
    for (const v of spec.vargas) if (v !== 'D1' && v !== 'D60' && !new RegExp(`^${v} `, 'm').test(txt)) fail(`${label}: varga ${v}`);
    if (!txt.includes('ONLY ONE TOPIC')) fail(`${label}: single depth`);
  } else if (!txt.includes('Several topics were chosen')) fail(`${label}: multi line`);
};
const combos: AiFocus[][] = [
  ['career', 'marriage'], ['education', 'career'], ['marriage', 'children', 'family'], ['career', 'finance', 'business'],
  ['health', 'legal', 'timing', 'foreign'], topics.slice(0, 7), topics,
];
for (const [ci, c] of charts.entries()) {
  for (const f of topics) {
    check(`c${ci} ${f}`, [f], buildChartText(c, { focus: [f], today }));
    check(`c${ci} ${f} all-sections`, [f], buildChartText(c, { focus: [f], today, sections: ALL, question: 'When will I get a stable job and should I move abroad?' }));
  }
  for (const combo of combos) {
    check(`c${ci} ${combo.join('+')}`, combo, buildChartText(c, { focus: combo, today }));
    check(`c${ci} ${combo.join('+')} all-sections`, combo, buildChartText(c, { focus: combo, today, sections: ALL, partner: charts[1] }));
  }
}
// The user-facing multi-topic flows must retain the entire single-topic evidence pack.
for (const [ci, c] of charts.entries()) {
  const packs = buildTopicReadingPackets(c, { focus: topics, today });
  if (packs.map((pack) => pack.focus).join(',') !== topics.join(',')) fail('packet order or coverage');
  for (const { focus, text } of packs) {
    check('topic packet ' + ci + ' ' + focus, [focus], text);
    if (text !== buildChartText(c, { focus, today })) fail('topic packet differs from independent reading');
    const restricted = ci === 1 && (focus === 'marriage' || focus === 'children');
    if (restricted && /possible spouse traits|physical intimacy|parenting strengths|@window marriage-/.test(text)) fail('adult content for minor');
    if (!restricted && focus !== 'health' && !c.input.unknownTime && !text.includes('## COMPUTED FACTS — ' + TOPIC_SPECS[focus].title.toUpperCase())) {
      fail('topic packet omitted computed facts: ' + focus);
    }
  }
}
const controlPacks = buildTopicReadingPackets(charts[0], { focus: ['career', 'business'], today });
if (!controlPacks[1].text.includes('trade and partnerships') || controlPacks[0].text.includes('trade and partnerships')) {
  fail('business evidence should not be the career evidence reused wholesale');
}
const unknownPartner = buildTopicReadingPackets(charts[0], { focus: ['career', 'marriage'], partner: charts[2], today });
if (/MARRIAGE PARTNER/.test(unknownPartner[0].text)) fail('partner data in career');
const partnerBlock = unknownPartner[1].text.split(/^## /m).find((h) => h.startsWith('MARRIAGE PARTNER')) ?? '';
if (!partnerBlock.includes('birth time is unknown') || /Lagna|dasha|06:00/.test(partnerBlock)) fail('assumed partner chart leaked');
for (const [question, expected] of [
  ['தொழில்', 'career'],
  ['எனக்கு சொந்தத் தொழில் எப்படி?', 'business'],
  ['முகூர்த்தம் எப்போது?', 'timing'],
  ['எப்போது நல்ல காலம்?', 'timing'],
  ['When will I get a job?', 'career'],
]) if (inferReadingTopics(question).join() !== expected) fail('topic routing: ' + question);
if (classifyReadingTopics('எப்போது நல்ல காலம்?').length) fail('generic follow-up should keep current topic');

for (const chart of charts.slice(0, 2)) {
  for (const f of topics) {
    const packet = buildChartText(chart, { focus: f, today });
    const required = TOPIC_SPECS[f].vargas.filter((code) => code !== 'D1' && code !== 'D60');
    for (const line of vargaLines(chart, required)) if (!packet.includes(line)) fail(f + ': divisional payload differs from chart: ' + line);
    if (f !== 'spiritual' && /^D60 /m.test(packet)) fail(f + ': unsolicited D60');
  }
}
const unstable = { ...charts[0], lagna: { ...charts[0].lagna, degInSign: 0 } };
const unstablePrompt = buildChartText(unstable, { focus: 'finance', sections: { vargas: true }, today });
if (/^D60 /m.test(unstablePrompt) || !/^D2 /m.test(unstablePrompt)) fail('unstable all-vargas should omit only unreliable D60');
const unstableD2 = /^D2 .*$/m.exec(unstablePrompt)?.[0];
if (!unstableD2?.includes('houses omitted') || /\bh\d+\b/.test(unstableD2)) fail('unstable varga sends guessed houses');
const nearCusp = Array.from({ length: 24 }, (_, hour) => castBirthChart({ ...charts[0].input, time: `${String(hour).padStart(2, '0')}:00` }))
  .map(chart => buildChartText(chart, { focus: 'marriage', today }))
  .find(text => text.includes('BIRTH TIME SENSITIVE'));
if (!nearCusp || /D1 PLANETS|@window|TOPIC TIMELINE|Age today/.test(nearCusp)) fail('birth-time-sensitive reading leaked house or timing data');
const at = new Date(charts[0].dasha.mahadashas[0].startIso);
const snap = vimshottariAt(charts[0].dasha.mahadashas, at);
const historical = buildChartText(charts[0], { focus: 'career', today: at });
if (!historical.includes('Now: ' + snap.currentMahadasha.lordEn + ' MD') ||
    !historical.includes(snap.currentBhukti.lordEn + ' bhukti')) fail('reading uses stale dasha instead of snapshot');
const historicalTiming = buildChartText(charts[0], { focus: 'timing', today: at });
if (!historicalTiming.includes('Current Dasha: ' + snap.currentMahadasha.lordEn + ' MD')) fail('timing facts use stale dasha instead of snapshot');
// Compare two adults. Keep the younger chart above for age-restriction tests.
const adultPartner = castBirthChart({ ...charts[0].input, gender: 'female' });
const expectedPair = computeTenPorutham(adultPartner.nakshatra.index, adultPartner.moonSign.index, charts[0].nakshatra.index, charts[0].moonSign.index);
const pair = buildChartText(charts[0], { focus: 'marriage', partner: adultPartner, today });
if (!pair.includes('Computed directional Tamil matching') ||
    expectedPair.items.some((i) => !pair.includes(i.nameEn + ': ' + i.status))) fail('missing precomputed directional porutham');
if (/^@window marriage-/m.test(pair)) fail('partner prompt supplies speculative wedding timing');
const unspecifiedPartner = { ...adultPartner, input: { ...adultPartner.input, gender: undefined } };
if (!buildChartText(charts[0], { focus: 'marriage', partner: unspecifiedPartner, today })
    .includes('matching roles were not available')) fail('assumed directional matching roles');

const c = charts[0];
const day = 86_400_000;
const from = Date.parse('2026-05-20T00:00:00Z');
const guruIngress = slowTransits(c, from, 0.1, ['Ju']).find(segment => segment.sign === 3)?.start;
// Drik Panchang, Delhi local time (IST), Jupiter enters Cancer on June 2 at 02:25.
if (!guruIngress || Math.abs(guruIngress - Date.parse('2026-06-01T20:55:00Z')) > 45 * 60_000) fail('Jupiter ingress differs from the published Lahiri date/time');
const target = c.ascendant.index;
const windows = doubleTransit(c, [
  { id: 'Ju', sign: target, start: 0, end: 40 * day },
  { id: 'Ju', sign: target, start: 42 * day, end: 80 * day },
  { id: 'Sa', sign: target, start: 0, end: 80 * day },
], 1);
if (windows.length !== 2 || windows[0].end !== 40 * day || windows[1].start !== 42 * day) fail('double transit filled a gap');
const merged = doubleTransit(c, [
  { id: 'Ju', sign: target, start: 0, end: 45 * day },
  { id: 'Sa', sign: target, start: 0, end: 20 * day },
  { id: 'Sa', sign: target, start: 20 * day, end: 45 * day },
], 1);
if (merged.length !== 1 || merged[0].end !== 45 * day) fail('continuous double transit was dropped before merging');
for (const f of topics) console.log(f.padEnd(10), String(estimateTokens(buildChartText(c, { focus: [f], today }))).padStart(5), 'tokens');
for (const combo of combos) console.log(combo.join('+').slice(0, 40).padEnd(42), String(estimateTokens(buildChartText(c, { focus: combo, today }))).padStart(5), 'tokens');
console.log(bad ? `${bad} failures` : `all prompts pass; largest estimate ${worst} tokens (limit ${PROMPT_TOKEN_LIMIT}); no prompt asks the user questions`);
process.exit(bad ? 1 : 0);
