import { castBirthChart } from '../mobile/src/vedic/chart';
import { buildChartText, buildTopicReadingPackets, estimateTokens, PROMPT_TOKEN_LIMIT, TOPIC_SPECS, AiFocus, AiSections } from '../mobile/src/vedic/exportText';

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
  if (txt.includes('BIRTH TIME UNKNOWN')) {
    for (const hidden of ['D1 PLANETS', '## TOPIC TIMELINE', 'Lagna ', 'Age today', '06:00']) {
      if (txt.includes(hidden)) fail(label + ': estimated-time chart leaked ' + hidden);
    }
    if (!txt.includes('Do not give event dates') || !txt.includes('Stable Moon sign')) fail(label + ': missing uncertainty guard');
    return;
  }
  if (/\*\*Basis:\*\*|state the assumption|cite BAV bindus/.test(txt)) fail(label + ': shows technical basis or invents life facts');
  for (const need of ['ANSWER FORMAT', '## POINTS TO COVER', '## NATIVE', 'Age today', '## TOPIC TIMELINE', 'D1 PLANETS']) if (!txt.includes(need)) fail(`${label}: missing ${need}`);
  focus.forEach((f) => {
    if (!txt.includes(TOPIC_SPECS[f].ask[0].slice(0, 30))) fail(`${label}: first point of ${f}`);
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
    if (!c.input.unknownTime && !text.includes('## COMPUTED FACTS — ' + TOPIC_SPECS[focus].title.toUpperCase())) {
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
const c = charts[0];
for (const f of topics) console.log(f.padEnd(10), String(estimateTokens(buildChartText(c, { focus: [f], today }))).padStart(5), 'tokens');
for (const combo of combos) console.log(combo.join('+').slice(0, 40).padEnd(42), String(estimateTokens(buildChartText(c, { focus: combo, today }))).padStart(5), 'tokens');
console.log(bad ? `${bad} failures` : `all prompts pass; largest estimate ${worst} tokens (limit ${PROMPT_TOKEN_LIMIT}); no prompt asks the user questions`);
process.exit(bad ? 1 : 0);
