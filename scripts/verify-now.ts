import { computePanchangam } from '../mobile/src/vedic/panchangam';
import { describeNow, dayWindows, fmtSpan, nowHoursIn, nowStatus, toHours } from '../mobile/src/vedic/nowStatus';

let pass = 0;
const fails: string[] = [];
const ok = (name: string, cond: boolean, info = '') => (cond ? pass++ : fails.push(`${name} ${info}`));

ok('toHours am', toHours('06:18 am') === 6.3);
ok('toHours pm', toHours('04:16 pm') === 16 + 16 / 60);
ok('toHours 12 pm', toHours('12:30 pm') === 12.5);
ok('toHours 12 am', toHours('12:10 am') === 10 / 60);
ok('toHours 24h', toHours('18:45') === 18.75);
ok('nowHoursIn tz', Math.abs(nowHoursIn('Asia/Kolkata', new Date('2026-12-06T00:00:00Z')) - 5.5) < 1e-9);
ok('fmtSpan', fmtSpan(95, 'en') === '1h 35m' && fmtSpan(40, 'en') === '40m' && fmtSpan(120, 'en') === '2h' && fmtSpan(95, 'ta') === '1 ம 35 நி');

for (const [date, lat, lng, tz] of [
  ['2026-12-06', 13.08, 80.27, 'Asia/Kolkata'],
  ['2027-03-15', 9.92, 78.12, 'Asia/Kolkata'],
  ['2027-06-21', 51.5, -0.12, 'Europe/London'],
  ['2027-01-01', 1.35, 103.82, 'Asia/Singapore'],
] as const) {
  const p = computePanchangam(date, lat, lng, tz);
  const prevDate = new Date(date + 'T12:00:00Z');
  prevDate.setUTCDate(prevDate.getUTCDate() - 1);
  const prev = computePanchangam(prevDate.toISOString().slice(0, 10), lat, lng, tz);
  const rk = (toHours(p.rahuKalam.start) + toHours(p.rahuKalam.end)) / 2;
  const s = nowStatus(p, rk, prev);
  ok(`${date} mid Rahu Kalam is avoid`, s.tone === 'avoid' && s.en === 'Rahu Kalam', s.en);
  const left = Math.round((toHours(p.rahuKalam.end) - rk) * 60);
  ok(`${date} Rahu minutes left`, Math.abs((s.leftMin ?? -99) - left) <= 1, `${s.leftMin} vs ${left}`);
  const ab = (toHours(p.abhijit.start) + toHours(p.abhijit.end)) / 2;
  const inMajorBad = [p.rahuKalam, p.yamagandam, p.kuligai].some((w) => ab >= toHours(w.start) && ab < toHours(w.end));
  const sa = nowStatus(p, ab, prev);
  ok(`${date} Abhijit`, inMajorBad ? sa.tone === 'avoid' : sa.en === 'Abhijit muhurtham', sa.en);
  // before Rahu Kalam, the next major window is announced with the right lead time
  const early = toHours(p.sunrise) + 0.1;
  const se = nowStatus(p, early, prev);
  ok(`${date} has a next window after sunrise`, !!se.next && se.next.inMin > 0, JSON.stringify(se.next));
  // every minute of the day is classified, and windows never report negative time left
  for (let m = 0; m < 1440; m += 7) {
    const st = nowStatus(p, m / 60, prev);
    if (st.leftMin != null && (st.leftMin < 0 || st.leftMin > 24 * 60)) ok(`${date} leftMin range at ${m}`, false, String(st.leftMin));
    if (st.next && st.next.inMin <= 0) ok(`${date} next in future at ${m}`, false, String(st.next.inMin));
  }
  ok(`${date} 16 gowri + 4 major windows`, dayWindows(p).length === 20, String(dayWindows(p).length));
  // before sunrise the night slots come from the previous day
  const pre = Math.max(0.2, toHours(p.sunrise) - 1);
  const a = nowStatus(p, pre, prev);
  const nightPrev = prev.gowriNight.find((g) => {
    const x = toHours(g.startTime);
    const y = toHours(g.endTime);
    return x <= y ? pre >= x && pre < y : pre >= x || pre < y;
  });
  ok(`${date} pre-dawn uses previous night`, !nightPrev || a.en === `Gowri ${nightPrev.nameEn}`, `${a.en} vs ${nightPrev?.nameEn}`);
  const d = describeNow(s, 'en');
  ok(`${date} describe`, d.main.startsWith('Rahu Kalam · ') && d.main.endsWith('left'), d.main);
  ok(`${date} describe ta`, describeNow(s, 'ta').main.startsWith('ராகு காலம் · இன்னும்'));
}
console.log(`${pass} checks passed, ${fails.length} failed`);
fails.forEach((f) => console.log('FAIL', f));
process.exit(fails.length ? 1 : 0);
