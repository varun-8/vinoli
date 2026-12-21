import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const requireFromMobile = createRequire(new URL('../mobile/package.json', import.meta.url));
const ts = requireFromMobile('typescript');
// Resolve extensionless TS imports and elide legacy type-only imports, as Expo does.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (context.parentURL?.startsWith('file:') && specifier.startsWith('.')) {
    const ts = new URL(specifier + '.ts', context.parentURL);
    if (existsSync(fileURLToPath(ts))) return nextResolve(ts.href, context);
  }
  return nextResolve(specifier, context);
}, load(url, context, nextLoad) {
  if (url.startsWith('file:') && url.endsWith('.ts') && !url.includes('/node_modules/')) {
    const code = readFileSync(fileURLToPath(url), 'utf8');
    const { outputText } = ts.transpileModule(code, {
      fileName: fileURLToPath(url), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
} });
const { castBirthChart } = await import('../mobile/src/vedic/chart.ts');
const {
  buildCombinedReadingPrompt, TOPIC_SPECS, requiredSections, isReadingSectionAvailable, readingEvidenceYears,
} = await import('../mobile/src/vedic/exportText.ts');
const { formatProviderReading } = await import('../mobile/src/components/ai/readingResponse.ts');
const today = new Date('2026-12-21T06:00:00Z');
const input = { name: 'Synthetic Fixture', date: '1994-05-14', time: '08:30', gender: 'male', place: 'Fixture City', lat: 13.08, lng: 80.27, timezone: 'Asia/Kolkata', ayanamsa: 'lahiri' };
const chart = castBirthChart(input);
const unknown = castBirthChart({ ...input, unknownTime: true });
const selected = Object.keys(TOPIC_SPECS);
assert.equal(selected.length, 14);
const multi = buildCombinedReadingPrompt(chart, { today, focus: [...selected, 'career'], question: 'Compare work and business' });
assert.equal((multi.match(/^# VEDIC CHART READING$/gm) ?? []).length, 1);
assert.equal((multi.match(/^## SHARED CHART EVIDENCE/gm) ?? []).length, 1);
assert.equal((multi.match(/\[\bE\d+\] D1 PLANETS/g) ?? []).length, 1);
assert.equal((multi.match(/Compare work and business/g) ?? []).length, 1);
assert.doesNotMatch(multi, /ONLY ONE TOPIC|Synthetic Fixture|Fixture City/);
for (const id of selected) {
  const title = '## ' + TOPIC_SPECS[id].title + ' [' + id + ']';
  assert.equal(multi.split(title).length, 2, 'One heading per selected topic: ' + id);
  const section = multi.split(title)[1].split(/\n## /)[0];
  assert.match(section, /### POINTS TO COVER/);
  assert.match(section, /### COMPUTED FACTS/);
  assert.match(section, /### TIMING LIMIT/);
  assert.ok(section.includes(TOPIC_SPECS[id].ask[0]));
}
const career = buildCombinedReadingPrompt(chart, { today, focus: 'career' });
for (const term of ['government/public service', 'private employment', 'self-employment', 'Career progression', 'Work fit', 'D10', 'Amatyakaraka', 'D10 service, enterprise, vocation and gains', 'TOPIC TIMELINE', 'SLOW TRANSITS']) assert.ok(career.includes(term), term);
assert.doesNotMatch(career, /## Business versus job/);
assert.ok(requiredSections(['career','marriage']).has('karakas'));
assert.ok(requiredSections(['career','marriage']).has('transits'));
assert.ok(requiredSections(['career','marriage']).has('doshas'));
assert.equal(isReadingSectionAvailable('dashaTimeline',['health']), false);
assert.equal(isReadingSectionAvailable('dashaTimeline',['health','career']), true);
assert.equal(isReadingSectionAvailable('ashtakavarga',['career'], true), false);
const extra = buildCombinedReadingPrompt(chart, { today, focus: 'career', sections: { birthPanchangam: true, ashtakavarga: true, vargas: true, houseLords: true } });
for (const term of ['### BIRTH PANCHANGAM','### SARVASHTAKAVARGA','### HOUSES (all 12)','### DIVISIONAL CHARTS (available']) assert.ok(extra.includes(term), term);
const health = buildCombinedReadingPrompt(chart, { today, focus: 'health', sections: { dashaTimeline: true, doshas: true, transits: true, remedies: true, vargas: true, today: true } });
assert.match(health, /sleep and rest, stress and recovery/);
assert.doesNotMatch(health, /### (VIMSHOTTARI DASHA|TOPIC TIMELINE|SLOW TRANSITS|DOSHA CHECKS|REMEDIAL TEMPLES|DIVISIONAL CHARTS)|Sun \(heart\/bones\)/);
assert.match(health, /Do not give an event date or time window/);
assert.deepEqual(readingEvidenceYears(chart, 'health', today), []);
assert.deepEqual(readingEvidenceYears(unknown, 'career', today), []);
const limited = buildCombinedReadingPrompt(unknown, { today, focus: ['career','health'] });
assert.match(limited, /^# VEDIC READING — BIRTH TIME UNKNOWN/);
assert.doesNotMatch(limited, /06:00|D1 PLANETS|TOPIC TIMELINE|Age today/);
const result = (id, summary, overrides = {}) => ({ id, summary, positives: [], cautions: [], timing: [], ...overrides });
const topics = [{ id: 'career', label: 'Career', years: [2028, 2030] }, { id: 'health', label: 'Wellbeing', allowTiming: false, years: [] }];
const a = result('career', 'Consider structured work.', { facets:[{ heading:'Public and private paths', detail:'Compare the day-to-day work.' }], positives:['A steady routine may help.'], timing: ['2028 could support a review.', '2035 could support a review.', '2028–2030 may suit a move.', '2028-02-14 may suit a move.'] });
const b = result('health', 'In 2030 a shift may happen.', { positives: ['A steady routine may help.', 'A routine for sleep can help.'], timing: ['2030 could support a review.'] });
const render = (top) => formatProviderReading(JSON.stringify({ topics: top }), 'en', true, topics);
const rendered = render([a,b]);
assert.match(rendered, /## Career[\s\S]*### Public and private paths[\s\S]*## Wellbeing/);
assert.match(rendered, /2028 could support a review/);
assert.doesNotMatch(rendered, /2030|2035|02-14/);
assert.equal((rendered.match(/A steady routine may help/g) ?? []).length, 1);
assert.match(rendered, /A routine for sleep can help/);
for (const bad of [[b,a],[a,a],[a],[{...a,id:'general'},b],[a,{...b, extra:'wrong'}],[a,{...b,summary:'Cancer is likely.'}],[{...a, summary:'Mars in Aries'},b]]) assert.throws(() => render(bad));
const one = formatProviderReading(JSON.stringify({ summary:'The evidence is mixed.', positives:[],cautions:[],timing:[],facets:[{heading:'Job or business',detail:'Check your financial runway before deciding.'}] }), 'en', false, [topics[0]]);
assert.match(one, /Job or business/);
console.log('All 14 topic maps, shared evidence, complete optional data, clinical/timing guards, and strict response ordering passed.');

const { stagePromptDraft, takePromptDraft } = await import('../mobile/src/components/ai/promptDraft.ts');
const draft = { prompt: multi, topics, language: 'ta', profileId: 'synthetic' };
stagePromptDraft(draft);
assert.equal(takePromptDraft('another-chart'), undefined, 'Do not use prepared evidence for a different chart');
assert.equal(takePromptDraft('synthetic'), undefined, 'A rejected handoff must also be cleared');
stagePromptDraft(draft);
assert.deepEqual(takePromptDraft('synthetic'), draft);
assert.equal(takePromptDraft('synthetic'), undefined, 'Hand off once without persisting chart data');
console.log('Prepared prompt stays tied to the selected chart and cannot be reused after handoff.');
