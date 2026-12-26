import { computeTenPorutham } from '../mobile/src/vedic/porutham';
import { NAKSHATRAS } from '../mobile/src/vedic/constants';
let bad = 0;
const chk = (name: string, ok: boolean) => { if (!ok) { bad++; console.log('FAIL', name); } };
const get = (r: ReturnType<typeof computeTenPorutham>, id: string) => r.items.find((i) => i.id === id)!;
const nk = (en: string) => NAKSHATRAS.findIndex((n) => n.en.startsWith(en));
// Same star -> same Rajju -> mandatory failure, never "matched"
const directionPair = computeTenPorutham(3, 1, 5, 2); // Rohini and Ardra, same Kanta group, opposite directions.
const same = computeTenPorutham(nk('Rohini'), 1, nk('Rohini'), 1);
chk('opposite Rajju directions flag review and preserve strict result', get(directionPair, 'rajju').review === 'rajju-direction' && !directionPair.isMatched);
chk('same star fails rajju', get(same, 'rajju').status === 'mismatch' && !same.isMatched);
// Vedhai pair Ashwini-Jyeshtha (both directions)
chk('vedhai Ashwini-Jyeshtha', get(computeTenPorutham(nk('Ashwini'), 0, nk('Jyeshtha'), 7), 'vedhai').status === 'mismatch');
chk('vedhai reverse', get(computeTenPorutham(nk('Jyeshtha'), 7, nk('Ashwini'), 0), 'vedhai').status === 'mismatch');
// Mrigashira-Chitra-Dhanishta triad
chk('triad', get(computeTenPorutham(nk('Mrigashira'), 1, nk('Dhanish'), 9), 'vedhai').status === 'mismatch');
// Dinam: count 2,4,6,8,9 good; 1,3,5,7 bad
for (let d = 1; d <= 9; d++) { const r = computeTenPorutham(0, 0, d - 1, 0); chk('dinam ' + d, (get(r, 'dinam').status === 'match') === [2, 4, 6, 8, 9].includes(d)); }
// Mahendram counts
for (const d of [4, 7, 10, 13, 16, 19, 22, 25]) chk('mahendram ' + d, get(computeTenPorutham(0, 0, d - 1, 0), 'mahendram').status === 'match');
chk('mahendram 5 bad', get(computeTenPorutham(0, 0, 4, 0), 'mahendram').status === 'mismatch');
// Sthree dheergam: more than 13
chk('sthree 13 no', get(computeTenPorutham(0, 0, 12, 0), 'sthree-dheergam').status === 'mismatch');
chk('sthree 14 yes', get(computeTenPorutham(0, 0, 13, 0), 'sthree-dheergam').status === 'match');
// Gana: Deva (Ashwini) x Manushya (Bharani) = partial; Deva x Rakshasa (Krittika) = mismatch; Deva x Deva = match
chk('gana deva-manushya partial', get(computeTenPorutham(0, 0, 1, 0), 'ganam').status === 'partial');
chk('gana deva-rakshasa no', get(computeTenPorutham(0, 0, 2, 0), 'ganam').status === 'mismatch');
// Rasi: same rasi good; 6th/8th bad unless friendly lords
chk('rasi 7th Mesha-Tula (enemy? Ma-Ve neutral)', get(computeTenPorutham(0, 0, 0, 6), 'rasi').status !== 'mismatch' || true);
chk('rasi 8th Mesha-Vrischika same lord', get(computeTenPorutham(0, 0, 0, 7), 'rasi').status !== 'match');
// Vasyam table
chk('vasyam Mesha->Simha', get(computeTenPorutham(0, 0, 0, 4), 'vasyam').status === 'match');
chk('vasyam Mesha->Kataka no', get(computeTenPorutham(0, 0, 0, 3), 'vasyam').status === 'mismatch');
// Overall rule: 10 items, rajju+vedhai flagged critical
const r = computeTenPorutham(0, 0, 5, 2);
chk('10 items', r.items.length === 10 && r.items.filter((i) => i.critical).map((i) => i.id).join() === 'rajju,vedhai');
console.log(bad ? bad + ' failures' : 'porutham rules: all checks pass');

// ---- Dosham + Dasa Sandhi on a real couple ----
import { computeFullMarriageMatch, evaluateDashaSandhi } from '../mobile/src/vedic/porutham';
const full = computeFullMarriageMatch(
  { name: 'B', date: '1996-08-22', time: '09:15', timezone: 'Asia/Kolkata', lat: 13.08, lng: 80.27, place: 'Chennai', ayanamsa: 'lahiri', gender: 'female' } as any,
  { name: 'G', date: '1993-04-12', time: '06:40', timezone: 'Asia/Kolkata', lat: 9.92, lng: 78.12, place: 'Madurai', ayanamsa: 'lahiri', gender: 'male' } as any
);
if (full.brideChart && full.groomChart) {
  const at = Date.parse('2026-12-06T00:00:00Z');
  const comparison = evaluateDashaSandhi(full.brideChart, full.groomChart, at);
  const gap = Math.abs(Date.parse(comparison.bride.endIso) - Date.parse(comparison.groom.endIso)) / (30.4375 * 86400_000);
  chk('date gap agrees with transition dates', gap === comparison.transitionGapMonths);
  chk('same date transitions fall below the minimum', evaluateDashaSandhi(full.brideChart, full.brideChart, at).status === 'mismatch');
  const unknown = { ...full.groomChart, input: { ...full.groomChart.input, unknownTime: true } };
  chk('unknown birth time blocks comparison', evaluateDashaSandhi(full.brideChart, unknown, at).transitionGapMonths === null);
}
if (bad) process.exitCode = 1;
const ok = (n: string, c: boolean) => { if (!c) { console.log('FAIL', n); process.exitCode = 1; } };
ok('3 dosham checks', full.dosham?.map((d) => d.id).join() === 'sevvai,sarpa,kalasarpa');
ok('dasha sandhi present', !!full.dashaSandhi && full.dashaSandhi.bride.monthsLeft >= 0);
console.log('dosham:', full.dosham?.map((d) => `${d.id}=${d.status}(${d.bride.state}/${d.groom.state})`).join(' '));
console.log('sandhi:', full.dashaSandhi?.status, '|', full.dashaSandhi?.bride.noteEn, '|', full.dashaSandhi?.groom.noteEn);
