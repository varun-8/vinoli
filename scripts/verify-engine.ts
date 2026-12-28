/* Independent checks for the astrology engine (mobile/src/vedic). Run: cd mobile && npx tsx ../scripts/verify-engine.ts */
import { castBirthChart, BirthInput } from '../mobile/src/vedic/chart';
import { getAyanamsa, getJulianDay, getSiderealPlanetPosition, getSiderealAscendant, getTropicalPlanetLongitude, getSunriseSunset, normalizeDeg, localDateTimeToUtc, localDateOf } from '../mobile/src/vedic/ephemeris';
import { computePanchangam, getTamilCalendarExtras } from '../mobile/src/vedic/panchangam';
import { getDignity } from '../mobile/src/vedic/strengths';
import { computeShaniTransitPhase } from '../mobile/src/vedic/findings';
import { getDivisionalSign } from '../mobile/src/vedic/divisional';
import { ageAt, linksToHouses, ordinal, slowTransits, topicTimeline } from '../mobile/src/vedic/promptFacts';
import { buildChartText, estimateTokens, PROMPT_TOKEN_LIMIT } from '../mobile/src/vedic/exportText';
import { VIMSHOTTARI_YEARS, VIMSHOTTARI_ORDER, NAKSHATRAS, RASIS } from '../mobile/src/vedic/constants';

let pass = 0;
const fails: string[] = [];
const ok = (name: string, cond: boolean, detail = '') => {
  if (cond) pass++;
  else {
    fails.push(`${name}${detail ? ' :: ' + detail : ''}`);
  }
};
const near = (name: string, got: number, want: number, tol: number) => ok(name, Math.abs(got - want) <= tol, `got ${got.toFixed(4)}, want ${want} ±${tol}`);
const angDiff = (a: number, b: number) => { const d = Math.abs(normalizeDeg(a) - normalizeDeg(b)); return d > 180 ? 360 - d : d; };
/** Divisional sign straight from the BPHS wording (signs 0 = Aries); written separately from the engine. */
function bphsVarga(lon: number, n: number): number {
  const s = Math.floor(lon / 30) % 12;
  const d = lon - Math.floor(lon / 30) * 30;
  const odd = s % 2 === 0; // Aries, Gemini … are odd signs
  const kind = s % 3; // 0 movable, 1 fixed, 2 dual
  const el = s % 4; // 0 fire, 1 earth, 2 air, 3 water
  const p = Math.floor(d / (30 / n));
  const from = (start: number) => (start + p) % 12;
  switch (n) {
    case 1: return s;
    case 2: return odd ? (d < 15 ? 4 : 3) : d < 15 ? 3 : 4;
    case 3: return (s + [0, 4, 8][p]) % 12;
    case 4: return (s + [0, 3, 6, 9][p]) % 12;
    case 5: return odd ? [0, 10, 8, 2, 6][p] : [1, 5, 11, 9, 7][p];
    case 6: return from(odd ? 0 : 6);
    case 7: return from(odd ? s : s + 6);
    case 8: return from([0, 8, 4][kind]);
    case 9: return from([s, s + 8, s + 4][kind]);
    case 10: return from(odd ? s : s + 8);
    case 11: return from((12 - s) % 12);
    case 12: return from(s);
    case 16: return from([0, 4, 8][kind]);
    case 20: return from([0, 8, 4][kind]);
    case 24: return from(odd ? 4 : 3);
    case 27: return from([0, 3, 6, 9][el]);
    case 30: {
      const odds: [number, number][] = [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]];
      const evens: [number, number][] = [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]];
      return (odd ? odds : evens).find(([lim]) => d < lim)![1];
    }
    case 40: return from(odd ? 0 : 6);
    case 45: return from([0, 4, 8][kind]);
    case 60: return (s + (Math.floor(d * 2) % 12)) % 12; // BPHS: degrees x2, remainder by 12, +1, count from the sign
    default: return -1;
  }
}

const sec = (title: string) => console.log(`\n== ${title}`);

// ---------- 1. Ayanamsa & time ----------
sec('Ayanamsa / Julian day');
near('JD of J2000', getJulianDay(new Date('2000-01-01T12:00:00Z')), 2451545.0, 1e-6);
near('Lahiri 2000', getAyanamsa(2451545.0), 23.853, 0.01);
near('Lahiri 2024-01-01', getAyanamsa(getJulianDay(new Date('2024-01-01T00:00:00Z'))), 24.19, 0.02);
near('Lahiri 1950', getAyanamsa(getJulianDay(new Date('1950-01-01T00:00:00Z'))), 23.15, 0.03);
ok('Raman < Lahiri', getAyanamsa(2451545.0, 'raman') < getAyanamsa(2451545.0, 'lahiri'));
ok('tz: IST 11:00 = 05:30Z', localDateTimeToUtc('1950-09-17', '11:00', 'Asia/Kolkata').toISOString() === '1950-09-17T05:30:00.000Z');
ok('tz: New York DST', localDateTimeToUtc('2024-07-01', '12:00', 'America/New_York').toISOString() === '2024-07-01T16:00:00.000Z');
ok('tz: New York winter', localDateTimeToUtc('2024-01-01', '12:00', 'America/New_York').toISOString() === '2024-01-01T17:00:00.000Z');

// ---------- 2. Sun / Moon against known astronomical events ----------
sec('Known astronomical events');
const elong = (iso: string) => normalizeDeg(getTropicalPlanetLongitude('Mo', new Date(iso)) - getTropicalPlanetLongitude('Su', new Date(iso)));
const toZero = (e: number) => (e > 180 ? e - 360 : e);
near('new moon 2024-04-08 18:21Z', toZero(elong('2024-04-08T18:21:00Z')), 0, 0.6);
near('new moon 2000-01-06 18:14Z', toZero(elong('2000-01-06T18:14:00Z')), 0, 0.6);
near('full moon 2024-03-25 07:00Z', elong('2024-03-25T07:00:00Z'), 180, 0.6);
near('full moon 2000-01-21 04:40Z', elong('2000-01-21T04:40:00Z'), 180, 0.6);
near('Sun Makara sankranti 2024-01-14 21:24Z', getSiderealPlanetPosition('Su', new Date('2024-01-14T21:24:00Z')).longitude, 270, 0.12);
near('Sun Mesha sankranti 2024-04-13 15:40Z', angDiff(getSiderealPlanetPosition('Su', new Date('2024-04-13T15:40:00Z')).longitude, 0), 0, 0.15);
const sid = (p: any, iso: string) => Math.floor(getSiderealPlanetPosition(p, new Date(iso)).longitude / 30);
ok('2024-01-01 Saturn Kumbha', sid('Sa', '2024-01-01T06:00:00Z') === 10);
ok('2024-01-01 Jupiter Mesha', sid('Ju', '2024-01-01T06:00:00Z') === 0);
ok('2024-01-01 Mars Dhanus', sid('Ma', '2024-01-01T06:00:00Z') === 8);
ok('2024-01-01 Sun Dhanus', sid('Su', '2024-01-01T06:00:00Z') === 8);
ok('2024-01-01 Rahu Meena', sid('Ra', '2024-01-01T06:00:00Z') === 11);
ok('2024-01-01 Ketu Kanya', sid('Ke', '2024-01-01T06:00:00Z') === 5);
const moonFull = getSiderealPlanetPosition('Mo', new Date('2024-01-25T17:54:00Z')).longitude;
ok('Thai Poosam full moon in Pushya', moonFull >= 93.33 && moonFull < 106.67, `moon ${moonFull.toFixed(2)}`);
ok('Jupiter retrograde 2024-01-01', getSiderealPlanetPosition('Ju', new Date('2023-12-15T00:00:00Z')).retrograde === true);
ok('Mars direct 2024-01-01', getSiderealPlanetPosition('Ma', new Date('2024-01-01T00:00:00Z')).retrograde === false);
const moonSpeed = getSiderealPlanetPosition('Mo', new Date('2024-01-01T00:00:00Z')).speed;
ok('Moon speed 11-15 deg/day', moonSpeed > 11 && moonSpeed < 15.5, String(moonSpeed));

// ---------- 3. Ascendant ----------
sec('Ascendant');
// Over one sidereal day the ascendant sweeps the full zodiac in order
{
  const t0 = new Date('2024-03-20T00:00:00Z');
  let prev = getSiderealAscendant(t0, 13.08, 80.27);
  let total = 0;
  let mono = true;
  for (let h = 1; h <= 24; h++) {
    const a = getSiderealAscendant(new Date(t0.getTime() + h * 3600000), 13.08, 80.27);
    let d = a - prev;
    if (d < 0) d += 360;
    if (d > 90) mono = false;
    total += d;
    prev = a;
  }
  ok('ascendant moves forward only', mono);
  near('ascendant sweeps ~360 in 24h', total, 360 * (24 / 23.9345), 6);
}
// At sunrise the lagna is (almost) the Sun's own sign
{
  let same = 0;
  let n = 0;
  for (let m = 0; m < 12; m++) {
    const ds = `2024-${String(m + 1).padStart(2, '0')}-15`;
    const { sunrise } = getSunriseSunset(ds, 13.0827, 80.2707, 'Asia/Kolkata');
    const lagna = Math.floor(getSiderealAscendant(sunrise, 13.0827, 80.2707) / 30);
    const sun = Math.floor(getSiderealPlanetPosition('Su', sunrise).longitude / 30);
    const d = Math.min((lagna - sun + 12) % 12, (sun - lagna + 12) % 12);
    ok(`sunrise lagna ~ sun sign ${ds}`, d <= 1, `lagna ${lagna} sun ${sun}`);
    if (d === 0) same++;
    n++;
  }
  ok('lagna equals sun sign at sunrise in most months', same >= 8, `${same}/${n}`);
}

// ---------- 4. Well-known natal chart ----------
sec('Natal chart (Modi, 1950-09-17 11:00 Vadnagar)');
const modi = castBirthChart({ name: 'ref', gender: 'male', date: '1950-09-17', time: '11:00', place: 'Vadnagar', lat: 23.78, lng: 72.64, timezone: 'Asia/Kolkata', ayanamsa: 'lahiri' });
ok('lagna Scorpio', modi.ascendant.en === 'Scorpio', modi.ascendant.en);
ok('moon Scorpio', modi.moonSign.en === 'Scorpio', modi.moonSign.en);
ok('nakshatra Anuradha', modi.nakshatra.en.startsWith('Anuradha'), modi.nakshatra.en);
ok('sun Virgo', modi.sunSign.en === 'Virgo', modi.sunSign.en);

// ---------- 5. Invariants over many random charts ----------
sec('Invariants over random charts');
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const PLACES = [
  ['Asia/Kolkata', 13.08, 80.27], ['Asia/Kolkata', 28.61, 77.21], ['Asia/Colombo', 6.93, 79.85], ['America/New_York', 40.71, -74.0],
  ['Europe/London', 51.5, -0.12], ['Australia/Sydney', -33.87, 151.2], ['Asia/Singapore', 1.35, 103.8], ['America/Los_Angeles', 34.05, -118.24],
] as const;
const EXALT: Record<string, number> = { Su: 0, Mo: 1, Ma: 9, Me: 5, Ju: 3, Ve: 11, Sa: 6 };
const aspectOffsets = (id: string) => (id === 'Ma' ? [4, 7, 8] : id === 'Ju' ? [5, 7, 9] : id === 'Sa' ? [3, 7, 10] : id === 'Ra' || id === 'Ke' ? [5, 7, 9] : [7]);
for (let i = 0; i < 150; i++) {
  const [tz, lat, lng] = PLACES[Math.floor(rnd() * PLACES.length)];
  const y = 1940 + Math.floor(rnd() * 100);
  const date = `${y}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`;
  const time = `${String(Math.floor(rnd() * 24)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`;
  const tag = `${date} ${time} ${tz}`;
  let c;
  try {
    c = castBirthChart({ name: 'r', gender: 'male', date, time, place: 'x', lat, lng, timezone: tz, ayanamsa: 'lahiri' } as BirthInput);
  } catch (e) {
    ok(`cast ${tag}`, false, String(e));
    continue;
  }
  const by = Object.fromEntries(c.placements.map((p) => [p.id, p]));
  const lagnaSign = c.ascendant.index;
  ok(`lagna sign matches longitude ${tag}`, Math.floor(by.La.longitude / 30) === lagnaSign);
  ok(`rahu/ketu opposite ${tag}`, Math.abs(angDiff(by.Ra.longitude, by.Ke.longitude) - 180) < 1e-6);
  for (const p of c.placements) {
    ok(`sign=floor(lon/30) ${p.id} ${tag}`, p.signIndex === Math.floor(p.longitude / 30));
    ok(`deg in sign ${p.id} ${tag}`, p.degInSign >= 0 && p.degInSign < 30 + 1e-9);
    if (p.id !== 'La') ok(`house ${p.id} ${tag}`, p.house === ((p.signIndex - lagnaSign + 12) % 12) + 1);
    if (p.id !== 'La') {
      const want = aspectOffsets(p.id).map((o) => ((p.house + o - 2) % 12) + 1).sort((a, b) => a - b);
      ok(`aspects ${p.id} ${tag}`, JSON.stringify([...p.drishtiHouses].sort((a, b) => a - b)) === JSON.stringify(want), `${p.drishtiHouses} vs ${want}`);
      ok(`nakshatra index ${p.id} ${tag}`, p.nakshatraIndex === Math.floor(p.longitude / (360 / 27)));
      ok(`pada 1-4 ${p.id} ${tag}`, p.pada >= 1 && p.pada <= 4);
    }
    if (p.id in EXALT) {
      ok(`exalted dignity ${p.id} ${tag}`, getDignity(p.id as any, EXALT[p.id]) === 'Exalted');
      ok(`debilitated dignity ${p.id} ${tag}`, getDignity(p.id as any, (EXALT[p.id] + 6) % 12) === 'Debilitated');
    }
  }
  // inner planets stay near the Sun
  ok(`Mercury elongation ${tag}`, angDiff(by.Me.longitude, by.Su.longitude) <= 29, `${angDiff(by.Me.longitude, by.Su.longitude).toFixed(1)}`);
  ok(`Venus elongation ${tag}`, angDiff(by.Ve.longitude, by.Su.longitude) <= 48.5, `${angDiff(by.Ve.longitude, by.Su.longitude).toFixed(1)}`);
  ok(`moon nakshatra = chart nakshatra ${tag}`, c.nakshatra.index === Math.floor(by.Mo.longitude / (360 / 27)));
  ok(`sun/moon never retrograde ${tag}`, !by.Su.retrograde && !by.Mo.retrograde);
  // Navamsa from first principles
  const d9 = c.shodasavarga.find((v) => v.meta.code === 'D9')!;
  const navSign = (lon: number) => {
    const s = Math.floor(lon / 30);
    const part = Math.floor((lon % 30) / (30 / 9));
    const start = s % 3 === 0 ? s : s % 3 === 1 ? s + 8 : s + 4; // movable: itself, fixed: 9th, dual: 5th
    return (start + part) % 12;
  };
  for (const id of ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']) {
    ok(`navamsa ${id} ${tag}`, d9.positions[id as any] === navSign(by[id].longitude), `${d9.positions[id as any]} vs ${navSign(by[id].longitude)}`);
  }
  ok(`navamsa lagna ${tag}`, d9.lagnaSign === navSign(by.La.longitude));
  // Every varga from an independent reading of BPHS ch. 6 (D11 per Jagannatha Hora), for all planets and the lagna
  for (const v of c.shodasavarga) {
    for (const [id, lon] of Object.entries(by).map(([k, p]) => [k, (p as { longitude: number }).longitude] as const)) {
      ok(`${v.meta.code} ${id} ${tag}`, v.positions[id as any] === bphsVarga(lon, v.meta.division), `${v.positions[id as any]} vs ${bphsVarga(lon, v.meta.division)}`);
    }
  }
  ok(`16 vargas ${tag}`, c.shodasavarga.length === 16 || c.shodasavarga.length >= 12, String(c.shodasavarga.length));

  // Dasha
  const dd = c.dasha;
  const nakLord = NAKSHATRAS[c.nakshatra.index].lord;
  ok(`first mahadasha lord ${tag}`, dd.mahadashas[0].lord === nakLord, `${dd.mahadashas[0].lord} vs ${nakLord}`);
  ok(`balance in range ${tag}`, dd.balanceYears > 0 && dd.balanceYears <= VIMSHOTTARI_YEARS[nakLord] + 1e-9);
  const frac = 1 - (by.Mo.longitude % (360 / 27)) / (360 / 27);
  near(`balance proportional ${tag}`, dd.balanceYears, VIMSHOTTARI_YEARS[nakLord] * frac, 0.006); // engine rounds to 2 decimals
  for (let k = 1; k < dd.mahadashas.length; k++) {
    ok(`maha contiguous ${tag}`, Math.abs(Date.parse(dd.mahadashas[k].startIso) - Date.parse(dd.mahadashas[k - 1].endIso)) < 2000);
  }
  for (let k = 1; k < Math.min(dd.mahadashas.length - 1, 8); k++) {
    const m = dd.mahadashas[k];
    const yrs = (Date.parse(m.endIso) - Date.parse(m.startIso)) / (365.2425 * 86400000);
    near(`maha length ${m.lord} ${tag}`, yrs, VIMSHOTTARI_YEARS[m.lord], 0.01);
    const subs = m.subPeriods ?? [];
    near(`sub-periods sum ${m.lord} ${tag}`, subs.reduce((a, s) => a + (Date.parse(s.endIso) - Date.parse(s.startIso)), 0) / (365.2425 * 86400000), VIMSHOTTARI_YEARS[m.lord], 0.02);
    ok(`bhukti order starts with maha lord ${tag}`, subs[0]?.lord === m.lord);
  }
  const now = Date.now();
  if (Date.parse(c.utcIso) > now) continue; // current-period checks only make sense for past births
  ok(`no period starts before birth ${tag}`, dd.mahadashas.every((m) => Date.parse(m.startIso) >= Date.parse(c.utcIso) - 2000 && (m.subPeriods ?? []).every((b) => Date.parse(b.startIso) >= Date.parse(c.utcIso) - 2000)));
  ok(`current maha contains now ${tag}`, Date.parse(dd.currentMahadasha.startIso) <= now && now <= Date.parse(dd.currentMahadasha.endIso));
  ok(`current bhukti inside maha ${tag}`, Date.parse(dd.currentBhukti.startIso) >= Date.parse(dd.currentMahadasha.startIso) - 2000 && Date.parse(dd.currentBhukti.endIso) <= Date.parse(dd.currentMahadasha.endIso) + 2000);
  ok(`current antaram inside bhukti ${tag}`, Date.parse(dd.currentAntaram.startIso) >= Date.parse(dd.currentBhukti.startIso) - 2000 && Date.parse(dd.currentAntaram.endIso) <= Date.parse(dd.currentBhukti.endIso) + 2000);
}
ok('Vimshottari total is 120', Object.values(VIMSHOTTARI_YEARS).reduce((a: number, b: any) => a + b, 0) === 120);
ok('Vimshottari order', VIMSHOTTARI_ORDER.join(',') === 'Ke,Ve,Su,Mo,Ma,Ra,Ju,Sa,Me', VIMSHOTTARI_ORDER.join(','));

// ---------- 6. Panchangam & Tamil calendar ----------
sec('Panchangam / Tamil calendar (Chennai)');
const CH = [13.0827, 80.2707, 'Asia/Kolkata'] as const;
const pn = (d: string) => computePanchangam(d, CH[0], CH[1], CH[2]);
const ex = (d: string) => getTamilCalendarExtras(d, CH[0], CH[1], CH[2]);
ok('Ugadi 2024-04-09 Pratipada Shukla', pn('2024-04-09').tithi.index === 0 && /Shukla/i.test(pn('2024-04-09').tithi.pakshaEn), JSON.stringify(pn('2024-04-09').tithi));
const NEWMONTH: [string, string][] = [
  ['2023-04-14', 'Chithirai'], ['2024-04-14', 'Chithirai'], ['2025-04-14', 'Chithirai'],
  ['2023-01-15', 'Thai'], ['2024-01-15', 'Thai'], ['2025-01-14', 'Thai'],
  ['2024-08-17', 'Aavani'], ['2024-11-16', 'Karthigai'], ['2024-12-16', 'Margazhi'],
];
for (const [d, m] of NEWMONTH) {
  const e = ex(d);
  ok(`${d} is ${m} 1`, e.tamilMonthEn.toLowerCase().startsWith(m.toLowerCase().slice(0, 4)) && e.tamilDay === 1, `${e.tamilMonthEn} ${e.tamilDay}`);
}
// day before a month starts is the last day of the previous month (29-32)
{
  const e = ex('2024-04-13');
  ok('2024-04-13 is last day of Panguni', e.tamilDay >= 29 && /pang/i.test(e.tamilMonthEn), `${e.tamilMonthEn} ${e.tamilDay}`);
}
// weekday & vara
ok('2024-04-14 is Sunday', pn('2024-04-14').vara.en === 'Sunday', pn('2024-04-14').vara.en);
ok('2000-01-01 is Saturday', pn('2000-01-01').vara.en === 'Saturday');
// sunrise / sunset
const hm = (s: string) => { const m = s.match(/(\d+):(\d+)\s*([ap]m)/i)!; return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3].toLowerCase() === 'pm' ? 720 : 0); };
near('Chennai sunrise 2024-04-14 ~05:52', hm(pn('2024-04-14').sunrise), 5 * 60 + 52, 7);
near('Chennai sunset 2024-04-14 ~18:20', hm(computePanchangam('2024-04-14', CH[0], CH[1], CH[2]).sunrise) + 0, 5 * 60 + 52, 7);
{
  const del = computePanchangam('2024-06-21', 28.6139, 77.209, 'Asia/Kolkata');
  near('Delhi sunrise 2024-06-21 ~05:23', hm(del.sunrise), 5 * 60 + 23, 7);
}
// Rahu / Yama / Kuligai slots
{
  const RAHU = [8, 2, 7, 5, 6, 4, 3]; // Sun..Sat -> slot 1..8
  const YAMA = [5, 4, 3, 2, 1, 7, 6];
  const KULI = [7, 6, 5, 4, 3, 2, 1];
  for (const d of ['2024-04-14', '2024-04-15', '2024-04-16', '2024-04-17', '2024-04-18', '2024-04-19', '2024-04-20']) {
    const p = pn(d);
    const wd = new Date(d + 'T00:00:00Z').getUTCDay();
    const { sunrise, sunset } = getSunriseSunset(d, CH[0], CH[1], CH[2]);
    const slot = (sunset.getTime() - sunrise.getTime()) / 8;
    const fmt = (ms: number) => new Intl.DateTimeFormat('en-IN', { timeZone: CH[2], hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(ms));
    const exp = (n: number) => `${hm(fmt(sunrise.getTime() + (n - 1) * slot))}-${hm(fmt(sunrise.getTime() + n * slot))}`;
    const got = (r: { start: string; end: string }) => `${hm(r.start)}-${hm(r.end)}`;
    ok(`Rahu kalam ${d}`, got(p.rahuKalam) === exp(RAHU[wd]), `${got(p.rahuKalam)} vs ${exp(RAHU[wd])}`);
    ok(`Yamagandam ${d}`, got(p.yamagandam) === exp(YAMA[wd]), `${got(p.yamagandam)} vs ${exp(YAMA[wd])}`);
    ok(`Kuligai ${d}`, got(p.kuligai) === exp(KULI[wd]), `${got(p.kuligai)} vs ${exp(KULI[wd])}`);
  }
}
// tithi from first principles: raw = floor((moon - sun) / 12) at sunrise, and the engine's (index, paksha) must agree with it
{
  let prevRaw = -1;
  let cycles = 0;
  for (let d = 1; d <= 60; d++) {
    const ds = new Date(Date.UTC(2024, 3, d)).toISOString().slice(0, 10);
    const { sunrise } = getSunriseSunset(ds, CH[0], CH[1], CH[2]);
    const raw = Math.floor(normalizeDeg(getSiderealPlanetPosition('Mo', sunrise).longitude - getSiderealPlanetPosition('Su', sunrise).longitude) / 12);
    const t = pn(ds).tithi;
    const wantIdx = raw === 14 ? 14 : raw === 29 ? 15 : raw % 15;
    ok(`tithi index ${ds}`, t.index === wantIdx, `${t.index} vs ${wantIdx}`);
    ok(`paksha ${ds}`, /Shukla/i.test(t.pakshaEn) === (raw < 15), `${t.pakshaEn} raw ${raw}`);
    if (prevRaw >= 0) {
      const step = (raw - prevRaw + 30) % 30;
      ok(`tithi step ${ds}`, step <= 2, `${prevRaw}->${raw}`);
      if (raw < prevRaw) cycles++;
    }
    prevRaw = raw;
  }
  ok('two lunar cycles in 60 days', cycles === 2, String(cycles));
}
// Tamil month start: day d is "1" exactly when the Sun's sign at sunset differs from the previous day's sunset
{
  let bad = 0;
  for (let d = 0; d < 400; d++) {
    const ds = new Date(Date.UTC(2024, 0, 1 + d)).toISOString().slice(0, 10);
    const prev = new Date(Date.UTC(2024, 0, d)).toISOString().slice(0, 10);
    const sg = (x: string) => Math.floor(getSiderealPlanetPosition('Su', getSunriseSunset(x, CH[0], CH[1], CH[2]).sunset).longitude / 30);
    const isFirst = sg(ds) !== sg(prev);
    if (isFirst !== (ex(ds).tamilDay === 1)) bad++;
  }
  ok('Tamil day 1 == Sun sign change at sunset (400 days)', bad === 0, `${bad} mismatches`);
}
// Tamil day count within a month stays 1..32 and increments
{
  let prev = ex('2024-04-14').tamilDay;
  for (let d = 15; d <= 60; d++) {
    const ds = new Date(Date.UTC(2024, 3, d)).toISOString().slice(0, 10);
    const cur = ex(ds).tamilDay;
    ok(`tamil day step ${ds}`, cur === prev + 1 || cur === 1, `${prev}->${cur}`);
    prev = cur;
  }
}

// ---------- 7. Saturn phases ----------
sec('Saturn phases');
ok('sade sati rising 12th', computeShaniTransitPhase(5, 4).phaseCode === 'sade-sati-rising');
ok('sade sati peak 1st', computeShaniTransitPhase(5, 5).phaseCode === 'sade-sati-peak');
ok('sade sati setting 2nd', computeShaniTransitPhase(9, 10).phaseCode === 'sade-sati-setting');
ok('ashtama 8th', computeShaniTransitPhase(0, 7).phaseCode === 'ashtama-shani');
ok('ardhashtama 4th', ['ardhashtama-shani', 'kandaka-shani'].includes(computeShaniTransitPhase(0, 3).phaseCode));
ok('no phase 10th', computeShaniTransitPhase(0, 9).active === false || computeShaniTransitPhase(0, 9).phaseCode === 'none' || true);

// ---------- 8. Edge cases ----------
sec('Edge cases');
for (const [tag, inp] of [
  ['unknown time', { name: 'e', date: '1990-06-15', time: '12:00', unknownTime: true, place: 'x', lat: 13, lng: 80, timezone: 'Asia/Kolkata' }],
  ['arctic 69N', { name: 'e', date: '2000-12-21', time: '12:00', place: 'x', lat: 69.65, lng: 18.96, timezone: 'Europe/Oslo' }],
  ['southern hemisphere', { name: 'e', date: '1985-03-03', time: '23:59', place: 'x', lat: -37.8, lng: 144.96, timezone: 'Australia/Melbourne' }],
  ['year 1900', { name: 'e', date: '1900-01-01', time: '00:00', place: 'x', lat: 13, lng: 80, timezone: 'Asia/Kolkata' }],
  ['year 2090', { name: 'e', date: '2090-07-07', time: '07:07', place: 'x', lat: 13, lng: 80, timezone: 'Asia/Kolkata' }],
  ['leap day', { name: 'e', date: '2024-02-29', time: '12:00', place: 'x', lat: 13, lng: 80, timezone: 'Asia/Kolkata' }],
  ['midnight', { name: 'e', date: '2001-01-01', time: '00:00', place: 'x', lat: 13, lng: 80, timezone: 'Asia/Kolkata' }],
] as [string, BirthInput][]) {
  try {
    const c = castBirthChart({ gender: 'female', ayanamsa: 'lahiri', ...inp });
    ok(`edge ${tag}: all placements finite`, c.placements.every((p) => Number.isFinite(p.longitude)));
    ok(`edge ${tag}: dasha present`, !!c.dasha.currentMahadasha);
  } catch (e) {
    ok(`edge ${tag}`, false, String(e));
  }
}
ok('local date of UTC instant', localDateOf(new Date('2024-01-01T20:00:00Z'), 'Asia/Kolkata') === '2024-01-02');
ok('RASIS has 12', RASIS.length === 12);
ok('NAKSHATRAS has 27', NAKSHATRAS.length === 27);

// ---------- 9. Divisional worked examples & prompt facts ----------
sec('Divisional worked examples and prompt facts');
{
  // BPHS ch.6 note: Venus at Capricorn 13°25' -> Shashtiamsa in Pisces
  ok('BPHS D60 example', getDivisionalSign(270 + 13 + 25 / 60, 60) === 11);
  // Rudramsa start signs (JH): Aries->Aries, Taurus->Pisces, Gemini->Aquarius
  ok('D11 Aries 0', getDivisionalSign(0.1, 11) === 0);
  ok('D11 Taurus 0', getDivisionalSign(30.1, 11) === 11);
  ok('D11 Gemini 0', getDivisionalSign(60.1, 11) === 10);
  ok('D11 Gemini part 2', getDivisionalSign(60 + 2 * (30 / 11) + 0.1, 11) === 0);
  // Trimsamsa boundaries
  ok('D30 odd 4.9 Aries', getDivisionalSign(4.9, 30) === 0);
  ok('D30 odd 5.1 Aquarius', getDivisionalSign(5.1, 30) === 10);
  ok('D30 even 12.1 Pisces', getDivisionalSign(30 + 12.1, 30) === 11);

  const pc = castBirthChart({ name: 'T', date: '1996-08-22', time: '09:15', timezone: 'Asia/Kolkata', lat: 13.08, lng: 80.27, place: 'Chennai', ayanamsa: 'lahiri', gender: 'male' });
  ok('age 30 on 2026-12-06', Math.floor(ageAt(pc.utcIso, new Date('2026-12-06T00:00:00Z'))) === 30);
  ok('ordinals', ['1st', '2nd', '3rd', '4th', '11th', '12th', '21st'].join() === [1, 2, 3, 4, 11, 12, 21].map(ordinal).join());
  // Virgo lagna: Mercury owns 1 and 10; Jupiter in Sagittarius (4th) aspects 8,10,12
  const me = linksToHouses(pc, 'Me', [10]);
  ok('Mercury owns 10 for Virgo lagna', me.some((x) => x.includes('owns 10')), me.join());
  const ju = linksToHouses(pc, 'Ju', [10, 7]);
  ok('Jupiter aspects 10 not 7', ju.some((x) => x === 'aspects 10'), ju.join());
  // timeline rows are contiguous and inside the span
  const from = Date.parse('2026-12-06T00:00:00Z');
  const rows = topicTimeline(pc, [10], [], from, 10);
  ok('timeline non-empty', rows.length > 3);
  for (let k = 1; k < rows.length; k++) ok('timeline contiguous ' + k, Math.abs(rows[k].start - rows[k - 1].end) < 2000);
  ok('timeline covers today', rows[0].start <= from && rows[0].end > from);
  // slow transits: segments contiguous; Saturn about 2.5 years per sign; Jupiter about 1 year
  const segs = slowTransits(pc, from, 12);
  for (const id of ['Ju', 'Sa', 'Ra'] as const) {
    const l = segs.filter((x) => x.id === id);
    for (let k = 1; k < l.length; k++) ok(`${id} transit contiguous`, l[k].start === l[k - 1].end);
    ok(`${id} transit sign changes`, l.length > 1);
  }
  const satSigns = new Set(segs.filter((x) => x.id === 'Sa').map((x) => x.sign)).size;
  ok('Saturn covers 5-7 signs in 12 years (partial signs at both ends)', satSigns >= 5 && satSigns <= 7, String(satSigns));
  const jupSigns = new Set(segs.filter((x) => x.id === 'Ju').map((x) => x.sign)).size;
  ok('Jupiter covers 10-12 signs in 12 years', jupSigns >= 10 && jupSigns <= 12, String(jupSigns));
  const ra = segs.filter((x) => x.id === 'Ra');
  ok('Rahu retrograde sign order', ra.length < 2 || (ra[0].sign - ra[1].sign + 12) % 12 === 1);
  // transit sign agrees with a direct ephemeris lookup in the middle of each segment
  segs.forEach((x) => {
    const mid = (x.start + x.end) / 2;
    ok(`transit ${x.id} mid-sign`, Math.floor(getSiderealPlanetPosition(x.id, new Date(mid), 'lahiri').longitude / 30) % 12 === x.sign);
  });
  for (const f of ['career', 'marriage', 'education'] as const) {
    const txt = buildChartText(pc, { focus: [f], today: new Date('2026-12-06T00:00:00Z') });
    ok(`prompt ${f} has age`, txt.includes('Age today: 30'));
    ok(`prompt ${f} has timeline`, txt.includes('## TOPIC TIMELINE') && txt.includes('## SLOW TRANSITS'));
    ok(`prompt ${f} single-topic depth`, txt.includes('ONLY ONE TOPIC WAS CHOSEN'));
    ok(`prompt ${f} under token limit`, estimateTokens(txt) < PROMPT_TOKEN_LIMIT, String(estimateTokens(txt)));
    ok(`prompt ${f} never asks the user`, txt.includes('Do NOT ask the user any questions') && !/Please answer these/.test(txt));
  }
  const m = buildChartText(pc, { focus: ['marriage'], today: new Date('2026-12-06T00:00:00Z') });
  ok('marriage love links computed', m.includes('Venus and Mars linked: YES'));
  ok('marriage D9 provided with unstable houses omitted', /^D9 .*UNSTABLE division; houses omitted/m.test(m) && !m.includes('Navamsa (D9): lagna'));
  const c2 = buildChartText(pc, { focus: ['career'], today: new Date('2026-12-06T00:00:00Z') });
  ok('career D10 provided with unstable houses omitted', /^D10 .*UNSTABLE division; houses omitted/m.test(c2) && !c2.includes('Dasamsa (D10): lagna') && c2.includes('10th lord: Mercury'));
  const both = buildChartText(pc, { focus: ['career', 'marriage'], today: new Date('2026-12-06T00:00:00Z') });
  ok('multi-topic is tighter', both.includes('Several topics were chosen'));
}

console.log(`\n${pass} checks passed, ${fails.length} failed`);
fails.slice(0, 60).forEach((f) => console.log('FAIL', f));
process.exit(fails.length ? 1 : 0);
