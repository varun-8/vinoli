import { computeFullMarriageMatch } from '../mobile/src/vedic/porutham';
import { attentionItems, firstSentence, matchShareText, shortName } from '../mobile/src/vedic/poruthamSummary';

let pass = 0;
const fails: string[] = [];
const ok = (n: string, c: boolean, i = '') => (c ? pass++ : fails.push(`${n} ${i}`));
const inp = (name: string, date: string, time: string, g: 'male' | 'female', lat: number, lng: number) =>
  ({ name, gender: g, date, time, place: 'Chennai', lat, lng, timezone: 'Asia/Kolkata', ayanamsa: 'lahiri' }) as any;

ok('shortName', shortName('Rajju (Mangalya bandham)') === 'Rajju' && shortName('Dinam') === 'Dinam');
ok('firstSentence keeps short', firstSentence('Good. Second.') === 'Good.');
ok('firstSentence trims long on a word', (() => { const s = firstSentence('word '.repeat(60), 50); return s.endsWith('…') && s.length <= 51 && !/wor…$/.test(s); })());
ok('firstSentence empty', firstSentence('') === '');

const pairs: [any, any][] = [
  [inp('A', '1996-08-22', '09:15', 'female', 13.08, 80.27), inp('B', '1993-04-12', '06:40', 'male', 13.08, 80.27)],
  [inp('C', '1990-01-05', '23:10', 'female', 9.92, 78.12), inp('D', '1988-11-30', '02:30', 'male', 11.0, 76.96)],
  [inp('E', '2000-06-18', '12:00', 'female', 13.08, 80.27), inp('F', '2000-06-18', '12:00', 'male', 13.08, 80.27)],
  [inp('G', '1985-09-09', '17:45', 'female', 10.79, 78.7), inp('H', '1983-02-14', '08:05', 'male', 8.73, 77.7)],
];
for (const [b, g] of pairs) {
  const r = computeFullMarriageMatch(b, g);
  for (const lang of ['en', 'ta'] as const) {
    const a = attentionItems(r.items, lang);
    const bad = r.items.filter((i) => i.status !== 'match').length;
    ok(`${b.name}${g.name} ${lang} attention count`, a.length === bad, `${a.length} vs ${bad}`);
    ok(`${b.name}${g.name} ${lang} none are 'match'`, a.every((x) => (x.status as string) !== 'match'));
    // order: failures before partials; within each, mandatory first
    const rk = a.map((x) => (x.status === 'mismatch' ? 0 : 2) + (x.mandatory ? 0 : 1));
    ok(`${b.name}${g.name} ${lang} worst first`, rk.every((v, i) => i === 0 || rk[i - 1] <= v), rk.join());
    ok(`${b.name}${g.name} ${lang} notes non-empty`, a.every((x) => x.note.length > 0 && x.note.length <= 125));
    const txt = matchShareText(r, b.name, g.name, lang);
    ok(`${b.name}${g.name} ${lang} share has score`, txt.includes(`${r.totalScore}/10`));
    ok(`${b.name}${g.name} ${lang} share lists all 10`, (txt.match(/[✅⚠️❌]/gu) ?? []).length >= 10, txt);
    ok(`${b.name}${g.name} ${lang} share is short`, txt.length < 1100, String(txt.length));
    ok(`${b.name}${g.name} ${lang} share has disclaimer + brand`, /astrologer|ஜோதிடரை/.test(txt) && /Vinnoli|விண்ணொளி/.test(txt));
  }
  // a failed mandatory porutham always lands in the first rows
  const mand = r.items.filter((i) => i.critical && i.status === 'mismatch').length;
  const a = attentionItems(r.items, 'en');
  ok(`${b.name}${g.name} mandatory failures first`, a.slice(0, mand).every((x) => x.mandatory && x.status === 'mismatch'));
}
console.log(`${pass} checks passed, ${fails.length} failed`);
fails.slice(0, 20).forEach((f) => console.log('FAIL', f));
process.exit(fails.length ? 1 : 0);
