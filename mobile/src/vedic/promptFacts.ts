/**
 * Pre-computed, checkable facts for the AI prompt. The model is good at judging but bad at counting signs,
 * so every count (age, house links, dasha windows, Jupiter/Saturn transits, love-marriage links, varga houses)
 * is done here and handed over as plain lines.
 */
import { FullChartResult } from './chart';
import { GRAHAS, PlanetId, RASIS } from './constants';
import { getSiderealAscendant, getSiderealPlanetPosition } from './ephemeris';
import { getDignity } from './strengths';

const YEAR_MS = 365.2425 * 86400000;
const PLANETS: PlanetId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];
const sign = (i: number) => RASIS[((i % 12) + 12) % 12].en;
export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const ym = (ms: number) => new Date(ms).toISOString().slice(0, 7);

// ---------------- Age ----------------

export function ageAt(birthIso: string, at: number | Date): number {
  const t = typeof at === 'number' ? at : at.getTime();
  return (t - Date.parse(birthIso)) / YEAR_MS;
}

export function lifeStage(age: number): string {
  if (age < 5) return 'infant / pre-school';
  if (age < 13) return 'school child';
  if (age < 18) return 'teenager in school';
  if (age < 23) return 'college student / starting out';
  if (age < 30) return 'young adult (early career, marriage age)';
  if (age < 45) return 'adult (career and family building)';
  if (age < 60) return 'mature adult (consolidation)';
  return 'senior (retirement years)';
}

/** What to emphasise for this topic at this age, so the reading fits the person's real stage of life. */
export function ageGuidance(focus: string, age: number): string | null {
  const a = Math.floor(age);
  switch (focus) {
    case 'education':
      if (a < 13) return `Age ${a}: speak about school-level aptitude, learning style, the subjects to encourage, and the stream to choose after 10th standard; no career verdicts yet.`;
      if (a < 18) return `Age ${a}: focus on the 11th/12th stream choice, board exams and entrance exams in the next 1–3 years, and the college course that fits.`;
      if (a < 25) return `Age ${a}: focus on the current degree, results, a postgraduate or professional course, competitive exams and study abroad windows.`;
      return `Age ${a}: formal studies are likely over; focus on further qualifications, certifications, research or a late degree, and on the education of their children only if asked.`;
    case 'career':
      if (a < 16) return `Age ${a}: this is a child; describe natural aptitudes and the career fields to prepare for, not jobs, promotions or income.`;
      if (a < 23) return `Age ${a}: focus on the right field and first job, when work will start, and the first 5–10 years of career.`;
      if (a < 45) return `Age ${a}: focus on growth, job change or business windows, promotion and peak years, and risks in the next 10 years.`;
      if (a < 60) return `Age ${a}: focus on the peak, stability, any late change, and how the remaining working years and retirement will go.`;
      return `Age ${a}: likely retired or near it; focus on any continued work, advisory roles and income stability.`;
    case 'marriage':
      if (a < 18) return `Age ${a}: a minor; speak only of the general marriage tendency and the likely age window, nothing about relationships now.`;
      if (a < 40) return `Age ${a}: marriage timing matters most; give the first and second windows by age and year from today.`;
      return `Age ${a}: likely already married or past the usual window; first check their status from the clarifying answers; speak about the marriage itself or a late marriage, not about the usual age.`;
    case 'children':
      if (a < 20) return `Age ${a}: too young; describe the general tendency only.`;
      if (a > 45) return `Age ${a}: speak about existing children and their welfare, not about conceiving.`;
      return null;
    case 'property':
    case 'finance':
    case 'business':
      if (a < 18) return `Age ${a}: a minor; describe the long-range tendency and the age windows when it will start.`;
      return null;
    default:
      return null;
  }
}

// ---------------- Links of a planet to houses ----------------

const aspectSigns = (id: PlanetId, fromSign: number) => GRAHAS[id].drishtiOffsets.map((o) => (fromSign + o - 1) % 12);

/** How a planet is tied to the given houses (from Lagna): ownership, occupation, aspect. */
export function linksToHouses(chart: FullChartResult, id: PlanetId, houses: number[]): string[] {
  const asc = chart.ascendant.index;
  const p = chart.placements.find((x) => x.id === id);
  if (!p) return [];
  const out: string[] = [];
  const owns = houses.filter((h) => RASIS[(asc + h - 1) % 12].lord === id);
  if (owns.length) out.push(`owns ${owns.join(',')}`);
  if (houses.includes(p.house)) out.push(`in ${p.house}`);
  const asp = houses.filter((h) => aspectSigns(id, p.signIndex).includes((asc + h - 1) % 12));
  if (asp.length) out.push(`aspects ${asp.join(',')}`);
  // lord of a topic house sits with this planet
  const withLords = houses.filter((h) => {
    const l = RASIS[(asc + h - 1) % 12].lord as PlanetId;
    if (l === id) return false;
    const lp = chart.placements.find((x) => x.id === l);
    return lp && lp.signIndex === p.signIndex;
  });
  if (withLords.length) out.push(`joins lord of ${withLords.join(',')}`);
  return out;
}

const DUSTHANA = [6, 8, 12];

/** House of the bhukti lord counted from the mahadasha lord (6/8/12 = friction in Tamil practice). */
function relHouse(chart: FullChartResult, a: PlanetId, b: PlanetId): number {
  const pa = chart.placements.find((x) => x.id === a)!;
  const pb = chart.placements.find((x) => x.id === b)!;
  return ((pb.signIndex - pa.signIndex + 12) % 12) + 1;
}

export interface TimelineRow {
  maha: PlanetId;
  bhukti: PlanetId;
  start: number;
  end: number;
  ageFrom: number;
  ageTo: number;
  mahaLinks: string[];
  bhuktiLinks: string[];
  rel: number;
  bhuktiDignity: string;
}

/** Bhukti-level timeline for the topic, from `from` for `years`, with each lord's ties to the topic houses. */
export function topicTimeline(chart: FullChartResult, houses: number[], karakas: PlanetId[], from: number, years: number): TimelineRow[] {
  const to = from + years * YEAR_MS;
  const rows: TimelineRow[] = [];
  for (const m of chart.dasha.mahadashas) {
    if (Date.parse(m.endIso) <= from || Date.parse(m.startIso) >= to) continue;
    for (const b of m.subPeriods ?? []) {
      const s = Date.parse(b.startIso);
      const e = Date.parse(b.endIso);
      if (e <= from || s >= to) continue;
      const mk = linksToHouses(chart, m.lord as PlanetId, houses);
      const bk = linksToHouses(chart, b.lord as PlanetId, houses);
      if (karakas.includes(m.lord as PlanetId)) mk.push('karaka');
      if (karakas.includes(b.lord as PlanetId)) bk.push('karaka');
      const bp = chart.placements.find((x) => x.id === b.lord)!;
      rows.push({
        maha: m.lord as PlanetId,
        bhukti: b.lord as PlanetId,
        start: s,
        end: e,
        ageFrom: ageAt(chart.utcIso, s),
        ageTo: ageAt(chart.utcIso, e),
        mahaLinks: mk,
        bhuktiLinks: bk,
        rel: relHouse(chart, m.lord as PlanetId, b.lord as PlanetId),
        bhuktiDignity: `${bp.dignity}${bp.combust ? ', combust' : ''}${bp.retrograde && bp.id !== 'Ra' && bp.id !== 'Ke' ? ', retro' : ''} in house ${bp.house}`,
      });
    }
  }
  return rows;
}

export function timelineLines(rows: TimelineRow[]): string[] {
  // Grouped by mahadasha so the maha lord's ties are written once.
  const out: string[] = [];
  let cur = '';
  rows.forEach((r) => {
    const key = `${r.maha}${rows.find((x) => x.maha === r.maha)!.start}`;
    if (key !== cur) {
      cur = key;
      const last = [...rows].reverse().find((x) => x.maha === r.maha)!;
      out.push(`${r.maha} mahadasha (ties: ${r.mahaLinks.join('; ') || 'none'}), rows to ${ym(last.end)}:`);
    }
    const fr = DUSTHANA.includes(r.rel) ? `${ordinal(r.rel)} from MD lord: FRICTION` : `${ordinal(r.rel)} from MD lord`;
    out.push(`- ${ym(r.start)}→${ym(r.end)} age ${Math.floor(r.ageFrom)}–${Math.floor(r.ageTo)} · ${r.maha}–${r.bhukti} · ${r.bhukti} ties: ${r.bhuktiLinks.join('; ') || 'none'} · ${fr} · ${r.bhuktiDignity}`);
  });
  return out;
}

// ---------------- Slow transits (Guru / Sani / Rahu peyarchi) ----------------

export interface TransitSeg {
  id: PlanetId;
  sign: number;
  start: number;
  end: number;
}

/** Sign periods of Jupiter, Saturn and Rahu from `from` for `years` (sampled every 3 days, retrograde re-entries kept). */
const transitCache = new Map<string, TransitSeg[]>();

export function slowTransits(chart: FullChartResult, from: number, years: number, ids: PlanetId[] = ['Ju', 'Sa', 'Ra']): TransitSeg[] {
  const ay = chart.input.ayanamsa || 'lahiri';
  // The same day and span give the same answer: the prompt screen rebuilds on every keystroke, so cache it.
  const day = Math.floor(from / 86400000) * 86400000;
  const key = `${ay}|${day}|${years}|${ids.join('')}`;
  const hit = transitCache.get(key);
  if (hit) return hit;
  from = day;
  const step = 3 * 86400000;
  const to = from + years * YEAR_MS;
  const segs: TransitSeg[] = [];
  for (const id of ids) {
    let cur: TransitSeg | null = null;
    for (let t = from; t <= to; t += step) {
      const s = Math.floor(getSiderealPlanetPosition(id, new Date(t), ay).longitude / 30) % 12;
      if (!cur || cur.sign !== s) {
        if (cur) segs.push({ ...cur, end: t });
        cur = { id, sign: s, start: t, end: t };
      }
    }
    if (cur) segs.push({ ...cur, end: to });
  }
  if (transitCache.size > 20) transitCache.clear();
  transitCache.set(key, segs);
  return segs;
}

const fromSign = (natal: number, s: number) => ((s - natal + 12) % 12) + 1;

export function transitLines(chart: FullChartResult, segs: TransitSeg[], ids: PlanetId[] = ['Ju', 'Sa', 'Ra']): string[] {
  const mo = chart.moonSign.index;
  const bavTag = (id: PlanetId, s: number) => {
    if (id !== 'Ju' && id !== 'Sa') return '';
    const b = chart.ashtakavarga.bav[id]?.[s];
    if (b === undefined) return '';
    return b >= 5 ? ` BAV:${b}/8 strong` : b <= 3 ? ` BAV:${b}/8 weak` : ` BAV:${b}/8`;
  };
  const notes: Record<string, (h: number) => string> = {
    Ju: (h) => ([2, 5, 7, 9, 11].includes(h) ? ' Guru balam' : [8, 12].includes(h) ? ' weak' : h === 1 ? ' Janma Guru (mixed)' : ''),
    Sa: (h) =>
      h === 12 ? ' Ezharai start' : h === 1 ? ' Ezharai peak' : h === 2 ? ' Ezharai end' : h === 8 ? ' ASHTAMA SANI' : h === 4 ? ' ARDHASHTAMA SANI' : [3, 6, 11].includes(h) ? ' good' : '',
    Ra: (h) => ([3, 6, 11].includes(h) ? ' good' : [1, 8, 12].includes(h) ? ' hard' : ''),
  };
  const name: Record<string, string> = { Ju: 'Jupiter', Sa: 'Saturn', Ra: 'Rahu' };
  const out: string[] = [];
  ids.forEach((id) => {
    const list = segs.filter((x) => x.id === id && x.end - x.start > 20 * 86400000);
    if (!list.length) return;
    out.push(`- ${name[id]}: ` + list.map((x) => {
      const hm = fromSign(mo, x.sign);
      return `${ym(x.start)}→${ym(x.end)} ${sign(x.sign)} ${hm}${notes[id](hm)}${bavTag(id, x.sign)}`;
    }).join('; '));
  });
  return out;
}

/** Planets occupying the same sign in D1 Rasi and D9 Navamsa (Vargottama). */
export function vargottamaPlanets(chart: FullChartResult): Set<string> {
  const d9 = chart.shodasavarga.find((v) => v.meta.code === 'D9');
  const out = new Set<string>();
  if (!d9) return out;
  chart.placements.forEach((p) => {
    if (d9.positions[p.id] === p.signIndex) out.add(p.id);
  });
  return out;
}

/** Windows where both Jupiter and Saturn touch (occupy or aspect) a house from Lagna: the classical "double transit" trigger. */
export function doubleTransit(chart: FullChartResult, segs: TransitSeg[], house: number): { start: number; end: number }[] {
  const target = (chart.ascendant.index + house - 1) % 12;
  const touches = (id: PlanetId, s: number) => s === target || aspectSigns(id, s).includes(target);
  const ju = segs.filter((x) => x.id === 'Ju' && touches('Ju', x.sign));
  const sa = segs.filter((x) => x.id === 'Sa' && touches('Sa', x.sign));
  const out: { start: number; end: number }[] = [];
  ju.forEach((a) =>
    sa.forEach((b) => {
      const s = Math.max(a.start, b.start);
      const e = Math.min(a.end, b.end);
      if (e - s > 30 * 86400000) out.push({ start: s, end: e });
    })
  );
  out.sort((a, b) => a.start - b.start);
  // merge touching windows
  const merged: { start: number; end: number }[] = [];
  out.forEach((w) => {
    const last = merged[merged.length - 1];
    if (last && w.start <= last.end + 5 * 86400000) last.end = Math.max(last.end, w.end);
    else merged.push({ ...w });
  });
  return merged;
}

// ---------------- Topic-specific computed facts ----------------

const P = (chart: FullChartResult, id: PlanetId) => chart.placements.find((x) => x.id === id)!;
const lordOf = (chart: FullChartResult, h: number) => RASIS[(chart.ascendant.index + h - 1) % 12].lord as PlanetId;
const lordFromMoon = (chart: FullChartResult, h: number) => RASIS[(chart.moonSign.index + h - 1) % 12].lord as PlanetId;
const conj = (chart: FullChartResult, a: PlanetId, b: PlanetId) => P(chart, a).signIndex === P(chart, b).signIndex;
const aspects = (chart: FullChartResult, a: PlanetId, b: PlanetId) => aspectSigns(a, P(chart, a).signIndex).includes(P(chart, b).signIndex);
const mutual = (chart: FullChartResult, a: PlanetId, b: PlanetId) => aspects(chart, a, b) && aspects(chart, b, a);
const exchange = (chart: FullChartResult, a: PlanetId, b: PlanetId) => RASIS[P(chart, a).signIndex].lord === b && RASIS[P(chart, b).signIndex].lord === a;
const inHouseOf = (chart: FullChartResult, a: PlanetId, h: number) => P(chart, a).house === h;
const occupants = (chart: FullChartResult, h: number) => chart.placements.filter((x) => x.id !== 'La' && x.house === h).map((x) => x.id);
const occFromMoon = (chart: FullChartResult, h: number) => chart.placements.filter((x) => x.id !== 'La' && fromSign(chart.moonSign.index, x.signIndex) === h).map((x) => x.id);
const yes = (b: boolean) => (b ? 'YES' : 'no');
const pdesc = (chart: FullChartResult, id: PlanetId) => {
  const p = P(chart, id);
  return `${GRAHAS[id].en} in ${p.signEn}, house ${p.house}, ${p.dignity}${p.combust ? ', combust' : ''}${p.retrograde && id !== 'Ra' && id !== 'Ke' ? ', retrograde' : ''}`;
};

function varga(chart: FullChartResult, code: string) {
  return chart.shodasavarga.find((v) => v.meta.code === code);
}

/** Warning appended to varga-house facts when the varga lagna depends on minutes of birth time. */
function vNote(chart: FullChartResult, code: string): string {
  if (chart.input.unknownTime) return ' [birth time unknown: use planet signs only, not these houses]';
  const m = vargaLagnaMargins(chart)[code] ?? 99;
  return m < 2 ? ` [${code} lagna changes with ±${m.toFixed(1)} min of birth time: trust planet signs, treat these houses as tentative]` : '';
}

/** House (1..12) of a planet in a varga, counted from that varga's lagna. */
const vHouse = (lagna: number, s: number) => ((s - lagna + 12) % 12) + 1;

export function marriageFacts(chart: FullChartResult): string[] {
  const l5 = lordOf(chart, 5);
  const l7 = lordOf(chart, 7);
  const ra = P(chart, 'Ra');
  const ke = P(chart, 'Ke');
  const ma = P(chart, 'Ma');
  const love5_7 = l5 === l7 ? false : conj(chart, l5, l7) || mutual(chart, l5, l7) || exchange(chart, l5, l7) || inHouseOf(chart, l5, 7) || inHouseOf(chart, l7, 5);
  const veMa = conj(chart, 'Ve', 'Ma') || mutual(chart, 'Ve', 'Ma') || exchange(chart, 'Ve', 'Ma');
  const rahu57 = [5, 7].includes(ra.house) || conj(chart, 'Ra', l5) || conj(chart, 'Ra', l7) || conj(chart, 'Ra', 'Ve');
  const l11link = conj(chart, lordOf(chart, 11), l7) || inHouseOf(chart, lordOf(chart, 11), 7) || inHouseOf(chart, l7, 11);
  const ju = P(chart, 'Ju');
  const juOn7 = ju.house === 7 || aspectSigns('Ju', ju.signIndex).includes((chart.ascendant.index + 6) % 12);
  const malefics7 = occupants(chart, 7).filter((x) => ['Sa', 'Ma', 'Ra', 'Ke', 'Su'].includes(x));
  const kalathra = [2, 7, 8].map((h) => `${h}: ${occupants(chart, h).filter((x) => ['Sa', 'Ma', 'Ra', 'Ke', 'Su'].includes(x)).join(',') || '—'}`).join(' · ');
  const naga = [1, 7].includes(ra.house) || [1, 7].includes(ke.house) ? 'Rahu/Ketu on the 1–7 axis' : [2, 8].includes(ra.house) || [2, 8].includes(ke.house) ? 'Rahu/Ketu on the 2–8 axis' : 'not present';
  const d9 = varga(chart, 'D9');
  const out = [
    `- 5th lord ${GRAHAS[l5].en} and 7th lord ${GRAHAS[l7].en} linked (conjunct / mutual aspect / exchange / one in the other's house): ${yes(love5_7)}`,
    `- Venus and Mars linked: ${yes(veMa)}`,
    `- Rahu in 5th or 7th, or with the 5th lord, 7th lord or Venus: ${yes(rahu57)}`,
    `- 11th lord linked with the 7th (wish fulfilment in marriage): ${yes(l11link)}`,
    `- Jupiter in or aspecting the 7th house (family-blessed match): ${yes(juOn7)}`,
    `- 7th lord: ${pdesc(chart, l7)}; Venus: ${pdesc(chart, 'Ve')}`,
    `- Malefics in the 7th: ${malefics7.join(',') || 'none'}; Kalathra dosham check (malefics in 2nd/7th/8th from Lagna): ${kalathra}`,
    `- Rahu–Ketu (Naga/Sarpa) dosham: ${naga}; Mars in house ${ma.house} from Lagna and ${fromSign(chart.moonSign.index, ma.signIndex)} from Moon`,
    `- From Moon: 7th sign ${sign(chart.moonSign.index + 6)}, lord ${GRAHAS[lordFromMoon(chart, 7)].en}, occupants ${occFromMoon(chart, 7).join(',') || 'none'}`,
  ];
  if (d9) {
    const l = d9.lagnaSign;
    const s7 = (l + 6) % 12;
    const l7d9 = RASIS[s7].lord as PlanetId;
    const in7 = Object.entries(d9.positions).filter(([id, s]) => id !== 'La' && s === s7).map(([id]) => id);
    out.push(`- Navamsa (D9): lagna ${sign(l)}; 7th ${sign(s7)} lord ${GRAHAS[l7d9].en} placed in D9 house ${vHouse(l, d9.positions[l7d9])}; occupants of D9 7th: ${in7.join(',') || 'none'}; Venus in D9 ${sign(d9.positions.Ve)} (${getDignity('Ve', d9.positions.Ve)})${vNote(chart, 'D9')}`);
  }
  out.push('- Read these as: several love links YES → love marriage likely; love links plus Jupiter on the 7th → love marriage with family approval; love links all "no" with a strong 7th lord/Jupiter → arranged marriage.');
  return out;
}

export function careerFacts(chart: FullChartResult): string[] {
  const l10 = lordOf(chart, 10);
  const asc = chart.ascendant.index;
  const s10 = (asc + 9) % 12;
  const asp10 = chart.placements.filter((x) => x.id !== 'La' && aspectSigns(x.id as PlanetId, x.signIndex).includes(s10)).map((x) => x.id);
  const m10 = (chart.moonSign.index + 9) % 12;
  const su = P(chart, 'Su');
  const s10Sun = (su.signIndex + 9) % 12;
  const out = [
    `- 10th house ${sign(s10)}; occupants ${occupants(chart, 10).join(',') || 'none'}; aspected by ${asp10.join(',') || 'none'}`,
    `- 10th lord: ${pdesc(chart, l10)}`,
    `- 10th from Moon: ${sign(m10)}, lord ${GRAHAS[RASIS[m10].lord].en}, occupants ${occFromMoon(chart, 10).join(',') || 'none'}`,
    `- 10th from Sun: ${sign(s10Sun)}, lord ${GRAHAS[RASIS[s10Sun].lord].en}`,
    `- 6th lord (service/job): ${pdesc(chart, lordOf(chart, 6))}; 7th lord (business): ${pdesc(chart, lordOf(chart, 7))}; 11th lord (income): ${pdesc(chart, lordOf(chart, 11))}`,
    `- Saturn (karma karaka): ${pdesc(chart, 'Sa')}; Sun (authority, government): ${pdesc(chart, 'Su')}; Mercury (trade, IT, accounts): ${pdesc(chart, 'Me')}`,
  ];
  const d10 = varga(chart, 'D10');
  if (d10) {
    const l = d10.lagnaSign;
    const t = (l + 9) % 12;
    const tl = RASIS[t].lord as PlanetId;
    const in10 = Object.entries(d10.positions).filter(([id, s]) => id !== 'La' && s === t).map(([id]) => id);
    const in1 = Object.entries(d10.positions).filter(([id, s]) => id !== 'La' && s === l).map(([id]) => id);
    const strong = PLANETS.filter((id) => ['Exalted', 'Own sign', 'Moolatrikona'].includes(getDignity(id, d10.positions[id]))).map((id) => `${id} ${getDignity(id, d10.positions[id])}`);
    out.push(
      `- Dasamsa (D10): lagna ${sign(l)} (lord ${GRAHAS[RASIS[l].lord].en} in D10 house ${vHouse(l, d10.positions[RASIS[l].lord])}); 10th ${sign(t)} lord ${GRAHAS[tl].en} in D10 house ${vHouse(l, d10.positions[tl])}; in D10 10th: ${in10.join(',') || 'none'}; in D10 1st: ${in1.join(',') || 'none'}; D1 10th lord ${GRAHAS[l10].en} sits in D10 ${sign(d10.positions[l10])} (${getDignity(l10, d10.positions[l10])})${vNote(chart, 'D10')}`
    );
    out.push(`- Planets dignified in D10: ${strong.join(', ') || 'none'}`);
  }
  out.push('- Sector choice: the planets that are BOTH strong and tied to the 10th (from Lagna, Moon or in D10) decide the field. Rank them and map each to its fields (Su govt/admin, Mo public/care, Ma engineering/defence, Me IT/trade/accounts, Ju teaching/law/finance, Ve arts/design, Sa industry/systems, Ra tech/foreign, Ke research/healing).');
  return out;
}

/** Separate self-employment evidence from the general profession summary. */
export function businessFacts(chart: FullChartResult): string[] {
  const groups: [number, string][] = [
    [3, 'initiative and communication'], [6, 'employment comparison'],
    [7, 'trade and partnerships'], [10, 'profession'], [11, 'gains and networks'],
  ];
  const lines = groups.map(([house, meaning]) =>
    '- ' + ordinal(house) + ' house (' + meaning + '): lord ' + pdesc(chart, lordOf(chart, house))
      + '; occupants ' + (occupants(chart, house).join(', ') || 'none')
  );
  lines.push('- Mercury: ' + pdesc(chart, 'Me') + '; Saturn: ' + pdesc(chart, 'Sa') + '; Rahu: ' + pdesc(chart, 'Ra'));
  const d10 = varga(chart, 'D10');
  if (d10) {
    const roles = [6, 7, 10].map((house) => {
      const houseSign = (d10.lagnaSign + house - 1) % 12;
      const lord = RASIS[houseSign].lord as PlanetId;
      return ordinal(house) + ' lord ' + lord + ' in ' + ordinal(vHouse(d10.lagnaSign, d10.positions[lord]));
    });
    lines.push('- D10 service, trade and career comparison: ' + roles.join('; ') + vNote(chart, 'D10'));
  }
  return lines;
}

export function educationFacts(chart: FullChartResult): string[] {
  const out = [2, 4, 5, 9].map((h) => `- ${ordinal(h)} lord: ${pdesc(chart, lordOf(chart, h))}; occupants of ${ordinal(h)}: ${occupants(chart, h).join(',') || 'none'}`);
  out.push(`- Mercury (intellect): ${pdesc(chart, 'Me')}; Jupiter (higher knowledge): ${pdesc(chart, 'Ju')}`);
  const d24 = varga(chart, 'D24');
  if (d24) {
    const l = d24.lagnaSign;
    const four = (l + 3) % 12;
    const five = (l + 4) % 12;
    out.push(
      `- Siddhamsa (D24): lagna ${sign(l)} (lord ${GRAHAS[RASIS[l].lord].en} in D24 house ${vHouse(l, d24.positions[RASIS[l].lord])}); 4th ${sign(four)} lord ${GRAHAS[RASIS[four].lord].en} in D24 house ${vHouse(l, d24.positions[RASIS[four].lord])}; 5th ${sign(five)} lord ${GRAHAS[RASIS[five].lord].en} in D24 house ${vHouse(l, d24.positions[RASIS[five].lord])}; Mercury D24 ${sign(d24.positions.Me)} (${getDignity('Me', d24.positions.Me)}); Jupiter D24 ${sign(d24.positions.Ju)} (${getDignity('Ju', d24.positions.Ju)})${vNote(chart, 'D24')}`
    );
  }
  return out;
}

export function childrenFacts(chart: FullChartResult): string[] {
  const out = [`- 5th house ${sign(chart.ascendant.index + 4)}; occupants ${occupants(chart, 5).join(',') || 'none'}; 5th lord: ${pdesc(chart, lordOf(chart, 5))}`, `- Jupiter (putra karaka): ${pdesc(chart, 'Ju')}`, `- 5th from Moon: ${sign(chart.moonSign.index + 4)}, occupants ${occFromMoon(chart, 5).join(',') || 'none'}`];
  const d7 = varga(chart, 'D7');
  if (d7) {
    const l = d7.lagnaSign;
    const f = (l + 4) % 12;
    out.push(`- Saptamsa (D7): lagna ${sign(l)}; 5th ${sign(f)} lord ${GRAHAS[RASIS[f].lord].en} in D7 house ${vHouse(l, d7.positions[RASIS[f].lord])}; Jupiter in D7 ${sign(d7.positions.Ju)} (${getDignity('Ju', d7.positions.Ju)})${vNote(chart, 'D7')}`);
  }
  return out;
}

export function financeFacts(chart: FullChartResult): string[] {
  const l = [2, 5, 9, 11].map((h) => lordOf(chart, h));
  const pairs: string[] = [];
  for (let i = 0; i < l.length; i++)
    for (let j = i + 1; j < l.length; j++) if (l[i] !== l[j] && (conj(chart, l[i], l[j]) || exchange(chart, l[i], l[j]) || mutual(chart, l[i], l[j]))) pairs.push(`${[2, 5, 9, 11][i]}–${[2, 5, 9, 11][j]}`);
  const out = [
    `- 2nd lord: ${pdesc(chart, lordOf(chart, 2))}; 11th lord: ${pdesc(chart, lordOf(chart, 11))}`,
    `- 6th lord (debt): ${pdesc(chart, lordOf(chart, 6))}; 8th lord (sudden events): ${pdesc(chart, lordOf(chart, 8))}; 12th lord (expense): ${pdesc(chart, lordOf(chart, 12))}`,
    `- Dhana yoga links among 2nd/5th/9th/11th lords (conjunct, exchange or mutual aspect): ${pairs.join(', ') || 'none'}`,
  ];
  const d2 = varga(chart, 'D2');
  if (d2) {
    const sun = PLANETS.filter((id) => d2.positions[id] === 4);
    const moon = PLANETS.filter((id) => d2.positions[id] === 3);
    out.push(`- Hora (D2): in Sun's hora (self-earned, effort) ${sun.join(',') || 'none'}; in Moon's hora (steady, inherited, accumulated) ${moon.join(',') || 'none'}`);
  }
  return out;
}

export function generalFacts(chart: FullChartResult): string[] {
  const l1 = lordOf(chart, 1);
  const l9 = lordOf(chart, 9);
  const l10 = lordOf(chart, 10);
  const presentYogas = chart.yogas.filter((y) => y.present).map((y) => y.nameEn);
  const d9 = varga(chart, 'D9');
  const out = [
    `- Lagna lord: ${pdesc(chart, l1)}; Moon: ${pdesc(chart, 'Mo')}; Sun: ${pdesc(chart, 'Su')}`,
    `- 9th lord (bhagya): ${pdesc(chart, l9)}; 10th lord (karma): ${pdesc(chart, l10)}`,
    `- Strongest planet: ${chart.strongest.en} (score ${chart.strongest.score}); Weakest: ${chart.weakest.en} (score ${chart.weakest.score})`,
    `- Active yogas/doshas: ${presentYogas.join(', ') || 'none'}`,
  ];
  if (d9) {
    out.push(`- Navamsa (D9): lagna ${sign(d9.lagnaSign)}; Lagna lord ${GRAHAS[l1].en} in D9 ${sign(d9.positions[l1])} (${getDignity(l1, d9.positions[l1])})${vNote(chart, 'D9')}`);
  }
  return out;
}

export function familyFacts(chart: FullChartResult): string[] {
  const l3 = lordOf(chart, 3);
  const l4 = lordOf(chart, 4);
  const l9 = lordOf(chart, 9);
  const out = [
    `- Father (9th & Sun): 9th lord ${pdesc(chart, l9)}; occupants of 9th: ${occupants(chart, 9).join(',') || 'none'}; Sun: ${pdesc(chart, 'Su')}`,
    `- Mother (4th & Moon): 4th lord ${pdesc(chart, l4)}; occupants of 4th: ${occupants(chart, 4).join(',') || 'none'}; Moon: ${pdesc(chart, 'Mo')}`,
    `- Siblings (3rd & Mars): 3rd lord ${pdesc(chart, l3)}; occupants of 3rd: ${occupants(chart, 3).join(',') || 'none'}; Mars: ${pdesc(chart, 'Ma')}`,
  ];
  const d12 = varga(chart, 'D12');
  if (d12) {
    out.push(`- Dwadasamsa (D12 parents): lagna ${sign(d12.lagnaSign)}; Sun in D12 ${sign(d12.positions.Su)} (${getDignity('Su', d12.positions.Su)}); Moon in D12 ${sign(d12.positions.Mo)} (${getDignity('Mo', d12.positions.Mo)})${vNote(chart, 'D12')}`);
  }
  const d3 = varga(chart, 'D3');
  if (d3) {
    out.push(`- Drekkana (D3 siblings): lagna ${sign(d3.lagnaSign)}; Mars in D3 ${sign(d3.positions.Ma)} (${getDignity('Ma', d3.positions.Ma)})${vNote(chart, 'D3')}`);
  }
  return out;
}

export function healthFacts(chart: FullChartResult): string[] {
  const l1 = lordOf(chart, 1);
  const l6 = lordOf(chart, 6);
  const l8 = lordOf(chart, 8);
  const afflicted = PLANETS.filter((id) => {
    const p = P(chart, id);
    return p.combust || p.dignity === 'Debilitated' || [6, 8, 12].includes(p.house);
  }).map((id) => `${id} (${P(chart, id).dignity}${P(chart, id).combust ? ', combust' : ''}, h${P(chart, id).house})`);
  const out = [
    `- Lagna lord (vitality): ${pdesc(chart, l1)}; Moon (mind): ${pdesc(chart, 'Mo')}; Sun (heart/bones): ${pdesc(chart, 'Su')}`,
    `- 6th lord (illness): ${pdesc(chart, l6)}; occupants of 6th: ${occupants(chart, 6).join(',') || 'none'}`,
    `- 8th lord (chronic): ${pdesc(chart, l8)}; occupants of 8th: ${occupants(chart, 8).join(',') || 'none'}; occupants of 12th: ${occupants(chart, 12).join(',') || 'none'}`,
    `- Planets in dusthana / debilitated / combust: ${afflicted.join('; ') || 'none'}`,
  ];
  const d6 = varga(chart, 'D6');
  const d30 = varga(chart, 'D30');
  if (d6) out.push(`- Shashthamsa (D6 disease): lagna ${sign(d6.lagnaSign)}; 6th lord ${GRAHAS[l6].en} in D6 ${sign(d6.positions[l6])}${vNote(chart, 'D6')}`);
  if (d30) out.push(`- Trimsamsa (D30): lagna ${sign(d30.lagnaSign)}; Saturn in D30 ${sign(d30.positions.Sa)}, Mars in D30 ${sign(d30.positions.Ma)}${vNote(chart, 'D30')}`);
  return out;
}

export function propertyFacts(chart: FullChartResult): string[] {
  const l4 = lordOf(chart, 4);
  const l11 = lordOf(chart, 11);
  const out = [
    `- 4th house (home/land): ${sign(chart.ascendant.index + 3)}, occupants ${occupants(chart, 4).join(',') || 'none'}; 4th lord: ${pdesc(chart, l4)}`,
    `- Mars (land): ${pdesc(chart, 'Ma')}; Venus (vehicles/comfort): ${pdesc(chart, 'Ve')}; 11th lord (gains): ${pdesc(chart, l11)}`,
    `- 12th house occupants (loss/foreign): ${occupants(chart, 12).join(',') || 'none'}`,
  ];
  const d4 = varga(chart, 'D4');
  const d16 = varga(chart, 'D16');
  if (d4) out.push(`- Chaturthamsa (D4 property): lagna ${sign(d4.lagnaSign)}; 4th lord ${GRAHAS[l4].en} in D4 ${sign(d4.positions[l4])} (${getDignity(l4, d4.positions[l4])})${vNote(chart, 'D4')}`);
  if (d16) out.push(`- Shodashamsa (D16 vehicles): lagna ${sign(d16.lagnaSign)}; Venus in D16 ${sign(d16.positions.Ve)} (${getDignity('Ve', d16.positions.Ve)})${vNote(chart, 'D16')}`);
  return out;
}

export function foreignFacts(chart: FullChartResult): string[] {
  const l9 = lordOf(chart, 9);
  const l12 = lordOf(chart, 12);
  const l4 = lordOf(chart, 4);
  const ra = P(chart, 'Ra');
  const out = [
    `- 12th lord (foreign settlement): ${pdesc(chart, l12)}; occupants of 12th: ${occupants(chart, 12).join(',') || 'none'}`,
    `- 9th lord (long travel): ${pdesc(chart, l9)}; occupants of 9th: ${occupants(chart, 9).join(',') || 'none'}`,
    `- 4th lord (homeland anchor): ${pdesc(chart, l4)}; Rahu: ${pdesc(chart, 'Ra')}`,
    `- Movable/foreign signs in 4th/9th/12th: Rahu in h${ra.house}, Moon in h${P(chart, 'Mo').house}`,
  ];
  const d4 = varga(chart, 'D4');
  if (d4) out.push(`- Chaturthamsa (D4 residence): lagna ${sign(d4.lagnaSign)}; 12th lord ${GRAHAS[l12].en} in D4 ${sign(d4.positions[l12])}${vNote(chart, 'D4')}`);
  return out;
}

export function legalFacts(chart: FullChartResult): string[] {
  const l6 = lordOf(chart, 6);
  const l8 = lordOf(chart, 8);
  const l12 = lordOf(chart, 12);
  const out = [
    `- 6th lord (litigation/enemies): ${pdesc(chart, l6)}; occupants of 6th: ${occupants(chart, 6).join(',') || 'none'}`,
    `- 8th lord (sudden crises): ${pdesc(chart, l8)}; occupants of 8th: ${occupants(chart, 8).join(',') || 'none'}`,
    `- 12th lord (losses/penalties): ${pdesc(chart, l12)}; Mars: ${pdesc(chart, 'Ma')}; Saturn: ${pdesc(chart, 'Sa')}`,
  ];
  const d6 = varga(chart, 'D6');
  if (d6) out.push(`- Shashthamsa (D6): lagna ${sign(d6.lagnaSign)}; 6th lord ${GRAHAS[l6].en} in D6 ${sign(d6.positions[l6])}${vNote(chart, 'D6')}`);
  return out;
}

export function spiritualFacts(chart: FullChartResult): string[] {
  const l5 = lordOf(chart, 5);
  const l9 = lordOf(chart, 9);
  const l12 = lordOf(chart, 12);
  const out = [
    `- 9th lord (dharma/guru): ${pdesc(chart, l9)}; 12th lord (moksha): ${pdesc(chart, l12)}; 5th lord (mantra/bhakti): ${pdesc(chart, l5)}`,
    `- Jupiter: ${pdesc(chart, 'Ju')}; Ketu: ${pdesc(chart, 'Ke')}; Moon: ${pdesc(chart, 'Mo')}`,
  ];
  const d20 = varga(chart, 'D20');
  if (d20) out.push(`- Vimsamsa (D20 spiritual): lagna ${sign(d20.lagnaSign)}; Jupiter in D20 ${sign(d20.positions.Ju)} (${getDignity('Ju', d20.positions.Ju)}); Ketu in D20 ${sign(d20.positions.Ke)}${vNote(chart, 'D20')}`);
  return out;
}

export function timingFacts(chart: FullChartResult): string[] {
  const l1 = lordOf(chart, 1);
  const l10 = lordOf(chart, 10);
  const l11 = lordOf(chart, 11);
  return [
    `- Lagna lord: ${pdesc(chart, l1)}; 10th lord: ${pdesc(chart, l10)}; 11th lord: ${pdesc(chart, l11)}`,
    `- Active Saturn phase from Moon: ${chart.shaniPhase.active ? chart.shaniPhase.titleEn : 'none'}`,
    `- Current Dasha: ${chart.dasha.currentMahadasha.lordEn} MD → ${chart.dasha.currentBhukti.lordEn} Bhukti → ${chart.dasha.currentAntaram.lordEn} Antaram`,
  ];
}

export function topicFacts(chart: FullChartResult, focus: string): string[] {
  switch (focus) {
    case 'general':
      return generalFacts(chart);
    case 'marriage':
      return marriageFacts(chart);
    case 'career':
      return careerFacts(chart);
    case 'business':
      return businessFacts(chart);
    case 'education':
      return educationFacts(chart);
    case 'children':
      return childrenFacts(chart);
    case 'finance':
      return financeFacts(chart);
    case 'family':
      return familyFacts(chart);
    case 'health':
      return healthFacts(chart);
    case 'property':
      return propertyFacts(chart);
    case 'foreign':
      return foreignFacts(chart);
    case 'legal':
      return legalFacts(chart);
    case 'spiritual':
      return spiritualFacts(chart);
    case 'timing':
      return timingFacts(chart);
    default:
      return [];
  }
}

// ---------------- Divisional charts in depth ----------------

const VARGA_HOUSES: Record<string, number[]> = {
  D2: [1], D3: [1, 3, 11], D4: [1, 4], D5: [1, 5], D6: [1, 6], D7: [1, 5], D8: [1, 8], D9: [1, 7], D10: [1, 10], D11: [1, 11], D12: [1, 4, 9],
  D16: [1, 4], D20: [1, 5, 9], D24: [1, 4, 5, 9], D27: [1], D30: [1, 6, 8], D40: [1, 4], D45: [1, 9], D60: [1],
};

/** Minutes of birth-time error that would change the varga lagna (how far the lagna is from a boundary). */
export function vargaLagnaMargins(chart: FullChartResult): Record<string, number> {
  const inp = chart.input;
  const ay = inp.ayanamsa || 'lahiri';
  const t = Date.parse(chart.utcIso);
  const a1 = getSiderealAscendant(new Date(t - 120000), inp.lat, inp.lng, ay);
  const a2 = getSiderealAscendant(new Date(t + 120000), inp.lat, inp.lng, ay);
  let speed = (a2 - a1 + 360) % 360; // degrees per 4 minutes
  speed = speed / 4 || 0.25;
  const deg = chart.lagna.degInSign;
  const out: Record<string, number> = {};
  chart.shodasavarga.forEach((v) => {
    const n = v.meta.division;
    let dist: number;
    if (n === 30) {
      const b = chart.lagna.signIndex % 2 === 0 ? [0, 5, 10, 18, 25, 30] : [0, 5, 12, 20, 25, 30];
      dist = Math.min(...b.map((x) => Math.abs(deg - x)));
    } else {
      const part = 30 / n;
      const r = deg % part;
      dist = Math.min(r, part - r);
    }
    out[v.meta.code] = dist / speed;
  });
  return out;
}

export function vargaLines(chart: FullChartResult, codes: string[]): string[] {
  const margins = vargaLagnaMargins(chart);
  const out: string[] = [];
  chart.shodasavarga
    .filter((v) => codes.includes(v.meta.code))
    .forEach((v) => {
      const l = v.lagnaSign;
      const m = margins[v.meta.code];
      const rel = chart.input.unknownTime ? 'UNRELIABLE: time unknown' : m < 2 ? `UNSTABLE: changes with ±${m.toFixed(1)} min` : m < 10 ? `stable ±${Math.round(m)} min` : 'stable';
      const pl = PLANETS.map((id) => {
        const s = v.positions[id];
        const dg = id === 'Ra' || id === 'Ke' ? '' : v.meta.code === 'D1' ? P(chart, id).dignity : getDignity(id, s);
        const vg = v.meta.code !== 'D1' && s === P(chart, id).signIndex ? (v.meta.code === 'D9' ? ' vargottama' : ' =D1') : '';
        const mark = ['Exalted', 'Own sign', 'Moolatrikona'].includes(dg) ? ` ${dg}` : dg === 'Debilitated' ? ' Debilitated' : '';
        return `${id} ${sign(s)} h${vHouse(l, s)}${mark}${vg}`;
      }).join(', ');
      const hs = (VARGA_HOUSES[v.meta.code] ?? [1])
        .map((h) => {
          const s = (l + h - 1) % 12;
          const lord = RASIS[s].lord as PlanetId;
          return `${ordinal(h)} ${sign(s)}, lord ${lord} h${vHouse(l, v.positions[lord])}`;
        })
        .join('; ');
      out.push(`${v.meta.code} ${v.meta.en}: lagna ${sign(l)} [${rel}]; ${hs}. ${pl}`);
    });
  return out;
}
