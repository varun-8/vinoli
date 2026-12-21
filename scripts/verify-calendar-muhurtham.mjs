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
const { calendarMarriageMuhurtham } = await import('../mobile/src/components/calendar/marriageMuhurtham.ts');
const { findMuhurthamDays } = await import('../mobile/src/vedic/muhurtham.ts');
const groups = [
  ['2026-12-01', 13.0827, 80.2707, 'Asia/Kolkata'],
  ['2027-02-01', 11.341, 77.7172, 'Asia/Kolkata'],
  ['2027-03-01', 51.5072, -0.1276, 'Europe/London'],
];
let checks = 0;
let positive = 0;
let negative = 0;
for (const [start, lat, lng, timezone] of groups) {
  const general = findMuhurthamDays('marriage', start, 31, lat, lng, timezone);
  const personal = findMuhurthamDays('marriage', start, 31, lat, lng, timezone, 1, 3);
  assert.ok(personal.some((day, i) => day.score !== general[i].score));
  for (const [i, day] of general.entries()) {
    const calendar = calendarMarriageMuhurtham(day.dateStr, lat, lng, timezone);
    assert.equal(calendar.rating, day.rating);
    assert.equal(calendar.favourable, day.rating === 'excellent' || day.rating === 'good');
    assert.doesNotMatch([...calendar.cautionEn, ...day.goodEn].join(' '), /for you/i);
    assert.equal(day.dateStr, personal[i].dateStr);
    if (calendar.favourable) positive++;
    else negative++;
    checks++;
  }
}
assert.ok(positive > 0 && negative > 0);
console.log(`Calendar marriage muhurtham: ${checks} dates (${positive} favourable, ${negative} not marked), 3 location/timezone cases.`);
