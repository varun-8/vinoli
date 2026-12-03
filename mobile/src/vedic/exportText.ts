import { computeLiveTransits, FullChartResult } from './chart';
import { NAKSHATRAS, RASIS } from './constants';
import { computePanchangam, getTamilCalendarExtras } from './panchangam';
import { evaluateSevvaiDosha } from './porutham';
import { getRecommendedTemples } from './remedies';

export type AiFocus =
  | 'general'
  | 'career'
  | 'business'
  | 'finance'
  | 'marriage'
  | 'children'
  | 'family'
  | 'health'
  | 'education'
  | 'property'
  | 'foreign'
  | 'legal'
  | 'spiritual'
  | 'timing';

/** What the AI must examine and answer for one life area. Everything named here exists in the exported data. */
export interface TopicSpec {
  title: string;
  /** Houses (from Lagna) whose sign, lord, occupants and aspects must be read. */
  houses: number[];
  /** Planets / karakas that matter for this area. */
  planets: string[];
  /** Divisional charts that must be consulted (codes exist in the DIVISIONAL CHARTS section). */
  vargas: string[];
  /** Concrete questions that must each get a direct answer. */
  ask: string[];
  /** The verdict scale used for this area. */
  verdict: string;
}

export const TOPIC_SPECS: Record<AiFocus, TopicSpec> = {
  general: {
    title: 'Overall life reading',
    houses: [1, 5, 9, 10],
    planets: ['Lagna lord', 'Moon', 'Atmakaraka', 'current Mahadasha lord'],
    vargas: ['D1', 'D9'],
    ask: [
      'What are my 3 biggest strengths and 3 biggest weaknesses in life?',
      'What flaws and recurring problems will I face in life? State them plainly.',
      'What will this present phase of my life bring, good and bad, and until which year does it last?',
      'Which years or decades of my life will be the best and which the hardest?',
    ],
    verdict: 'Strong / Mixed / Difficult',
  },
  career: {
    title: 'Career and profession',
    houses: [10, 6, 2, 11],
    planets: ['10th lord', 'Sun', 'Saturn', 'Amatyakaraka'],
    vargas: ['D1', 'D10'],
    ask: [
      'Which fields suit this chart and which should be avoided?',
      'Is the career stable or marked by sudden changes, setbacks, job loss, or obstruction from superiors? When?',
      'Will the native reach a position of authority, or stay in a supporting role?',
      'In which years of the next 5 will my career grow, and in which will it stall or suffer loss?',
    ],
    verdict: 'Rising / Steady / Struggling / Unstable',
  },
  business: {
    title: 'Business versus job',
    houses: [7, 10, 11, 3],
    planets: ['Mercury', 'Saturn', 'Rahu', '7th lord', '10th lord'],
    vargas: ['D1', 'D10'],
    ask: [
      'Is self-employment or partnership supported, or is a salaried job safer for this chart? Answer directly.',
      'What is the realistic risk of loss, cheating by partners, or failure? Which periods are dangerous to invest or start?',
      'Which business types suit the chart and which do not?',
      'When is the best window to start or expand, and when must the native avoid it?',
    ],
    verdict: 'Business favoured / Job favoured / Neither strongly',
  },
  finance: {
    title: 'Wealth, income, savings and debt',
    houses: [2, 11, 5, 9, 6, 8, 12],
    planets: ['2nd lord', '11th lord', 'Jupiter', 'Venus', 'Saturn'],
    vargas: ['D1', 'D9'],
    ask: [
      'Will the native be wealthy, comfortable, or financially strained over life? Give the honest level.',
      'What are my real chances of building wealth, and what holds them back?',
      'Is there a tendency to debt, sudden loss, fraud, or overspending? In which years?',
      'Which periods favour saving or investing and which must be avoided?',
    ],
    verdict: 'Wealthy / Comfortable / Average / Strained',
  },
  marriage: {
    title: 'Marriage and relationships',
    houses: [7, 2, 8, 12, 5],
    planets: ['7th lord', 'Venus', 'Jupiter (for a female native)', 'Mars (Sevvai dosham)', 'Darakaraka'],
    vargas: ['D1', 'D9'],
    ask: [
      'Is marriage easy, delayed, or obstructed? Give the likely age or year window for marriage and say whether a late marriage is likely.',
      'Is there any serious obstacle to marriage (Sevvai dosham or similar)? How serious is it and does it have relief? Explain only the effect on my married life.',
      'What is the spouse like (nature, background, direction)? Only state what the chart supports.',
      'Is there a real risk of separation, a second marriage, or a troubled married life? Say so frankly, with the periods.',
    ],
    verdict: 'Harmonious / Mixed / Delayed / Troubled',
  },
  children: {
    title: 'Children and progeny',
    houses: [5, 9, 2, 11],
    planets: ['5th lord', 'Jupiter', 'Putrakaraka'],
    vargas: ['D1', 'D7'],
    ask: [
      'Is the chart supportive of children, or are delay, difficulty, or denial indicated? Say which, plainly.',
      'Which years are the most favourable for having a child?',
      'How serious are the obstacles to having children, and what is the relief?',
      'Any indication about the number or nature of children? Only if the chart supports it.',
    ],
    verdict: 'Supportive / Delayed / Difficult / Denied-tendency',
  },
  family: {
    title: 'Family, parents and siblings',
    houses: [4, 9, 3, 2, 8],
    planets: ['Sun (father)', 'Moon (mother)', '4th lord', '9th lord', 'Mars (siblings)'],
    vargas: ['D1', 'D12'],
    ask: [
      'How is the relationship with father and mother? Any separation, illness, loss or strain, and in which periods?',
      'How are siblings indicated (support, rivalry, distance)?',
      'Is there inheritance, family property, or family dispute indicated?',
      'What periods bring tension or loss in the family?',
    ],
    verdict: 'Supportive / Mixed / Strained',
  },
  health: {
    title: 'Health and vitality',
    houses: [1, 6, 8, 12],
    planets: ['Lagna lord', 'Moon', 'Sun', 'Saturn', 'Mars', 'any combust or debilitated planet'],
    vargas: ['D1', 'D30'],
    ask: [
      'Which body systems or conditions does the chart make vulnerable? Name the planets/houses responsible.',
      'Is the constitution strong or weak overall? Are chronic or recurring problems indicated?',
      'Which years are the riskiest for health or accidents?',
      'What practical preventive steps follow from the chart? (Not a diagnosis; add a medical disclaimer and tell the native to see a doctor for symptoms.)',
    ],
    verdict: 'Robust / Average / Delicate / High-risk periods',
  },
  education: {
    title: 'Education and intellect',
    houses: [4, 5, 9, 2],
    planets: ['Mercury', 'Jupiter', '5th lord', '4th lord'],
    vargas: ['D1', 'D24'],
    ask: [
      'Which subjects or streams suit this chart?',
      'Are there breaks, failures, or obstacles in studies, and when?',
      'Is higher education or a professional degree supported?',
      'Which periods are good or bad for exams?',
    ],
    verdict: 'Excellent / Good / Average / Obstructed',
  },
  property: {
    title: 'Property, home and vehicles',
    houses: [4, 11, 2, 12],
    planets: ['4th lord', 'Mars', 'Saturn', 'Venus (vehicles)'],
    vargas: ['D1', 'D4'],
    ask: [
      'Will the native own a house, land or vehicle? Be direct about delays or denial.',
      'Is there a risk of property disputes, loss, or cheating?',
      'Which years favour buying, building or selling?',
      'Is the native likely to live in the birthplace or move away from it?',
    ],
    verdict: 'Property well supported / Mixed / Difficult',
  },
  foreign: {
    title: 'Foreign travel and settlement',
    houses: [3, 9, 12, 4, 7],
    planets: ['Rahu', '12th lord', '9th lord', 'Saturn'],
    vargas: ['D1', 'D9'],
    ask: [
      'Is foreign travel, work or permanent settlement indicated? Say which, if any.',
      'In which years, and in which broad direction?',
      'Will it bring gain, or loss and loneliness?',
      'Is the native better off staying in India according to the chart?',
    ],
    verdict: 'Settlement likely / Travel only / Not indicated',
  },
  legal: {
    title: 'Enemies, disputes, legal matters, accidents and debts',
    houses: [6, 8, 12, 3],
    planets: ['6th lord', 'Mars', 'Saturn', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D30'],
    ask: [
      'Is the native prone to litigation, cheating, betrayal, hidden enemies, or accidents? Be specific about the type.',
      'Would the native win or lose in a dispute, according to the chart?',
      'Which periods are dangerous (disputes, arrests, theft, accidents, fire, vehicles)?',
      'What protective steps follow from the chart?',
    ],
    verdict: 'Protected / Moderate risk / High risk',
  },
  spiritual: {
    title: 'Spiritual path and life purpose',
    houses: [9, 12, 5, 8],
    planets: ['Jupiter', 'Ketu', 'Atmakaraka', 'Moon'],
    vargas: ['D1', 'D9', 'D20'],
    ask: [
      'What is the spiritual temperament and the likely path (bhakti, gnana, service)?',
      'Which deity or kind of worship suits the chart in the Tamil tradition?',
      'Which periods favour inner growth, pilgrimage or withdrawal?',
      'What karmic lessons does the chart point to?',
    ],
    verdict: 'Strong inclination / Moderate / Worldly emphasis',
  },
  timing: {
    title: 'Five-year forecast',
    houses: [1, 7, 10, 11, 6, 8, 12],
    planets: ['Mahadasha lord', 'Bhukti lord', 'Saturn', 'Jupiter', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D9'],
    ask: [
      'Year by year for the next 5 years: what are the main events and themes in my life?',
      'Name the best and the worst months or periods, with reasons.',
      'List the major turning points and the date ranges when they fall.',
      'What should the native do and avoid in each year?',
    ],
    verdict: 'Per year: Good / Mixed / Hard',
  },
};

/** Optional sections that a topic cannot be answered without (they are switched on automatically). */
export const TOPIC_NEEDS: Partial<Record<AiFocus, (keyof AiSections)[]>> = {
  general: ['karakas'],
  career: ['karakas', 'dashaTimeline'],
  marriage: ['karakas', 'doshas', 'dashaTimeline'],
  children: ['karakas', 'dashaTimeline'],
  health: ['doshas'],
  legal: ['doshas'],
  spiritual: ['karakas'],
  timing: ['transits', 'doshas', 'dashaTimeline'],
};

/** Single-paragraph form of each topic's prompt (kept for callers that want one string per topic). */
export function topicPrompt(id: AiFocus): string {
  const s = TOPIC_SPECS[id];
  return [
    `${s.title.toUpperCase()}`,
    `Examine: houses ${s.houses.join(', ')} (sign, lord, occupants, aspects, lord's placement and dignity); ${s.planets.join(', ')}; charts ${s.vargas.join(', ')}.`,
    'Answer each of these directly:',
    ...s.ask.map((q, i) => `  ${i + 1}. ${q}`),
    `Finish with a one-line verdict (${s.verdict}) and a confidence level (strong / moderate / weak) with the single most important chart reason.`,
  ].join('\n');
}

export const AI_FOCUS_QUESTIONS: Record<AiFocus, string> = Object.fromEntries(
  (Object.keys(TOPIC_SPECS) as AiFocus[]).map((k) => [k, topicPrompt(k)])
) as Record<AiFocus, string>;

const pad2 = (n: number) => String(n).padStart(2, '0');
const sign = (i: number) => RASIS[i].en;

function degStr(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Math.floor(((deg - d) * 60 - m) * 60);
  return `${pad2(d)}°${pad2(m)}'${pad2(s)}"`;
}

function fmtDate(iso: string): string {
  return iso.slice(0, 10);
}

/** Optional sections of the AI prompt (all on by default except where noted). */
export interface AiSections {
  birthPanchangam: boolean;
  houseLords: boolean;
  karakas: boolean;
  doshas: boolean;
  transits: boolean;
  today: boolean;
  remedies: boolean;
  vargas: boolean;
  ashtakavarga: boolean;
  dashaTimeline: boolean;
}

/** Lean by default: each topic already pulls in what it needs (see TOPIC_NEEDS); everything else is opt-in. */
export const DEFAULT_AI_SECTIONS: AiSections = {
  birthPanchangam: false,
  houseLords: false,
  karakas: false,
  doshas: false,
  transits: false,
  today: false,
  remedies: false,
  vargas: false,
  ashtakavarga: false,
  dashaTimeline: false,
};

export interface AiPlace {
  lat: number;
  lng: number;
  timezone: string;
  label?: string;
}

export type AiReplyLang = 'ta' | 'en' | 'both';

export interface ExportOptions {
  /** One or more life areas to ask about. */
  focus?: AiFocus | AiFocus[];
  /** Language the AI should answer in (default Tamil). */
  reply?: AiReplyLang;
  sections?: Partial<AiSections>;
  /** Where the person lives now (for today's panchangam). Falls back to the birth place. */
  here?: AiPlace;
  /** Free-text question appended to the task. */
  question?: string;
  /** Marriage partner chart (adds a compatibility section). */
  partner?: FullChartResult;
  includeVargas?: boolean; // all 20 divisional charts (otherwise D1, D9, D10 only)
  includeDashaTimeline?: boolean;
  /** Overrides "today" in the output (for tests). */
  today?: Date;
}

/**
 * Focused, AI-friendly text for one or more life areas. Only the data the chosen topic needs is included
 * (relevant houses, their lords, the divisional charts the topic uses, the running dasha); extras are opt-in.
 * All values are computed by the app's engine (sidereal zodiac, whole-sign houses).
 */
export function buildChartText(chart: FullChartResult, opts: ExportOptions = {}): string {
  const focusList: AiFocus[] = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  const focuses: AiFocus[] = focusList.length ? focusList : ['general'];
  const sec: AiSections = { ...DEFAULT_AI_SECTIONS, ...opts.sections };
  // Anything a chosen topic tells the AI to read must actually be in the text.
  const needs = new Set<string>(['D1']);
  const houseSet = new Set<number>();
  focuses.forEach((f) => {
    TOPIC_SPECS[f].vargas.forEach((v) => needs.add(v));
    TOPIC_SPECS[f].houses.forEach((n) => houseSet.add(n));
    (TOPIC_NEEDS[f] ?? []).forEach((k) => (sec[k] = true));
  });
  const today = opts.today ?? new Date();
  const inp = chart.input;
  const reply = opts.reply ?? 'ta';
  const L: string[] = [];
  const h = (title: string) => {
    L.push('', `## ${title}`);
  };

  const lagna = chart.lagna;
  const planets = chart.placements.filter((p) => p.id !== 'La');
  const byHouse: Record<number, string[]> = {};
  for (let i = 1; i <= 12; i++) byHouse[i] = [];
  planets.forEach((p) => byHouse[p.house].push(p.id));

  // ---------- Which planets does this topic actually need? ----------
  const KARAKA_IDX: Record<string, number> = { Atmakaraka: 0, Amatyakaraka: 1, Bhratrikaraka: 2, Matrikaraka: 3, Putrakaraka: 4, Gnatikaraka: 5, Darakaraka: 6 };
  const charaSorted = [...planets.filter((p) => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'].includes(p.id))].sort((a, b) => b.degInSign - a.degInSign);
  const houseLord = (n: number) => RASIS[(chart.ascendant.index + n - 1) % 12].lord;
  const PLANET_WORDS: [RegExp, string][] = [[/Sun/, 'Su'], [/Moon/, 'Mo'], [/Mars/, 'Ma'], [/Mercury/, 'Me'], [/Jupiter/, 'Ju'], [/Venus/, 'Ve'], [/Saturn/, 'Sa'], [/Rahu/, 'Ra'], [/Ketu/, 'Ke']];
  const rel = new Set<string>(['Mo']); // the Moon anchors dasha and gochara
  const karakaNames = new Set<string>();
  const dashaLords = [chart.dasha.currentMahadasha.lordEn, chart.dasha.currentBhukti.lordEn, chart.dasha.currentAntaram.lordEn];
  focuses.forEach((f) => {
    const spec = TOPIC_SPECS[f];
    spec.houses.forEach((n) => {
      rel.add(houseLord(n));
      byHouse[n].forEach((id) => rel.add(id));
    });
    spec.planets.forEach((w) => {
      PLANET_WORDS.forEach(([re, id]) => re.test(w) && rel.add(id));
      if (/Lagna lord/i.test(w)) rel.add(houseLord(1));
      const m = w.match(/(\d+)(?:st|nd|rd|th) lord/);
      if (m) rel.add(houseLord(Number(m[1])));
      Object.keys(KARAKA_IDX).forEach((k) => {
        if (w.includes(k)) {
          karakaNames.add(k);
          const kp = charaSorted[KARAKA_IDX[k]];
          if (kp) rel.add(kp.id);
        }
      });
      if (/Mahadasha lord|Bhukti lord|dasha lord/i.test(w)) planets.forEach((p) => dashaLords.includes(p.en) && rel.add(p.id));
      if (/combust or debilitated/.test(w)) planets.forEach((p) => (p.combust || p.dignity === 'Debilitated') && rel.add(p.id));
    });
  });
  // the running dasha lords always matter for timing
  planets.forEach((p) => dashaLords.includes(p.en) && rel.add(p.id));

  // ---------- Instructions (short on purpose) ----------
  const titles = focuses.map((f) => TOPIC_SPECS[f].title).join(' + ');
  L.push(
    `# VEDIC CHART READING — ${titles.toUpperCase()}`,
    '',
    'You are an expert Tamil-tradition Jyotish (Parashari) astrologer speaking to an ordinary person. The chart below was computed by an ephemeris: ' +
      `sidereal, ${(inp.ayanamsa || 'lahiri').toUpperCase()} ayanamsa, whole-sign houses from Lagna, mean nodes, Vimshottari dasha. ` +
      'Use only this data; do not recompute positions. (For your reading only.) Abbreviations: La Lagna, Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu.',
    '',
    'HOW TO ANSWER',
    '- Use the chart data below only as your private working. Do NOT mention planets, houses, signs, nakshatras, dashas, bhuktis, yogas, transits or any technical astrology term, and do NOT explain how or why you reached a prediction. The reader wants only what will happen in their life.',
    '- Write in plain, simple language about the life of the person asking: what to expect, what to be careful about, and when (give years or ages, not astrological periods).',
    '- Be truthful and frank. No flattery, filler or false comfort; state hardships plainly with how serious they are. Do not invent good or bad news that the chart does not show. If the chart does not give a clear answer to something, say "not clear" instead of guessing.',
    '- Use likely / possible / unlikely rather than certainty.',
    '- Format: first line a one-line verdict for this topic with a confidence level (high / medium / low); then short sections: What to expect, What to be careful about, Good periods, Difficult periods, What to do (1 to 3 practical steps, and one simple remedy if it is serious). Keep it short.',
    ...(inp.unknownTime ? ['- Birth time is UNKNOWN (06:00 assumed): Lagna and house-based claims are unreliable; say so.'] : []),
    reply === 'ta'
      ? '- Answer fully in simple, natural Tamil (தமிழ்).'
      : reply === 'both'
        ? '- Answer each point in Tamil (தமிழ்) first, then one short English line.'
        : '- Answer in simple English.'
  );

  // ---------- Task ----------
  h('ANSWER THESE (in plain language)');
  focuses.forEach((f, i) => {
    const s = TOPIC_SPECS[f];
    if (focuses.length > 1) L.push(`### ${i + 1}. ${s.title}`);
    s.ask.forEach((q, j) => L.push(`${j + 1}. ${q}`));
    L.push(`Verdict scale: ${s.verdict}.`);
  });
  if (opts.question?.trim()) L.push('', `Also answer this specific question: ${opts.question.trim()}`);

  // ---------- Native ----------
  h('NATIVE');
  L.push(
    `- ${inp.name}, ${inp.gender ?? 'gender not specified'}, born ${inp.date} ${inp.unknownTime ? '(time unknown)' : inp.time} (${inp.timezone}), ${inp.place}`,
    `- Lagna ${chart.ascendant.en} ${degStr(lagna.degInSign)} · Moon sign ${chart.moonSign.en} · Nakshatra ${chart.nakshatra.en} pada ${chart.nakshatra.pada} (lord ${chart.nakshatra.lord})`,
    `- Today: ${today.toISOString().slice(0, 10)}`
  );

  // ---------- Planets ----------
  h('RELEVANT PLANETS (D1 / Rasi)');
  L.push('Planet | Sign | Degree | Nakshatra (pada) | House | Dignity | Flags | Aspects houses');
  L.push('--- | --- | --- | --- | --- | --- | --- | ---');
  for (const p of chart.placements.filter((x) => x.id === 'La' || rel.has(x.id))) {
    const flags: string[] = [];
    if (p.retrograde && p.id !== 'Ra' && p.id !== 'Ke') flags.push('Retrograde');
    if (p.combust) flags.push('Combust');
    L.push(
      [
        p.en,
        p.signEn,
        degStr(p.degInSign),
        `${NAKSHATRAS[p.nakshatraIndex].en} (${p.pada})`,
        p.id === 'La' ? '1' : String(p.house),
        p.id === 'La' ? '—' : p.dignity,
        flags.join(', ') || '—',
        p.id === 'La' || !p.drishtiHouses.length ? '—' : p.drishtiHouses.join(','),
      ].join(' | ')
    );
  }

  // ---------- Houses (only those the topic reads, unless "all houses" is on) ----------
  const houseList = sec.houseLords ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [...houseSet].sort((a, b) => a - b);
  h(sec.houseLords ? 'HOUSES (all 12)' : 'HOUSES RELEVANT TO THE QUESTIONS');
  L.push('House | Sign | Lord | Lord placed in | Lord dignity | Planets in house');
  L.push('--- | --- | --- | --- | --- | ---');
  for (const i of houseList) {
    const si = (chart.ascendant.index + i - 1) % 12;
    const lordId = RASIS[si].lord;
    const lp = planets.find((p) => p.id === lordId);
    L.push(`${i} | ${sign(si)} | ${lordId} | ${lp ? `house ${lp.house} (${lp.signEn})` : '—'} | ${lp ? lp.dignity : '—'} | ${byHouse[i].join(', ') || '—'}`);
  }

  // ---------- Dasha ----------
  h('VIMSHOTTARI DASHA');
  const d = chart.dasha;
  L.push(
    `- Mahadasha ${d.currentMahadasha.lordEn}: ${fmtDate(d.currentMahadasha.startIso)} → ${fmtDate(d.currentMahadasha.endIso)}`,
    `- Bhukti ${d.currentBhukti.lordEn}: ${fmtDate(d.currentBhukti.startIso)} → ${fmtDate(d.currentBhukti.endIso)}`,
    `- Antaram ${d.currentAntaram.lordEn}: ${fmtDate(d.currentAntaram.startIso)} → ${fmtDate(d.currentAntaram.endIso)}`
  );
  if (sec.dashaTimeline) {
    L.push('- Mahadashas: ' + d.mahadashas.slice(0, 10).map((m) => `${m.lordEn} ${fmtDate(m.startIso).slice(0, 7)}→${fmtDate(m.endIso).slice(0, 7)}`).join('; '));
    const sub = d.currentMahadasha.subPeriods ?? [];
    if (sub.length) L.push(`- Bhuktis in ${d.currentMahadasha.lordEn} Mahadasha: ` + sub.map((b) => `${b.lordEn} ${fmtDate(b.startIso).slice(0, 7)}→${fmtDate(b.endIso).slice(0, 7)}`).join('; '));
  }

  // ---------- Yogas ----------
  const present = chart.yogas.filter((y) => y.present && y.planets.some((id) => rel.has(id))).slice(0, 6);
  if (present.length) {
    h('YOGAS / DOSHAS INVOLVING THESE PLANETS');
    present.forEach((y) => L.push(`- ${y.nameEn} [${y.category}${y.severity && y.severity !== 'none' ? `, ${y.severity}` : ''}] — ${y.planets.join(', ')}`));
  }

  // ---------- Optional / topic-required extras ----------
  if (sec.karakas && karakaNames.size) {
    h('JAIMINI KARAKAS NEEDED');
    L.push([...karakaNames].map((k) => `${k} ${charaSorted[KARAKA_IDX[k]]?.en ?? '—'}`).join(', '));
  }

  if (sec.doshas) {
    h('DOSHA CHECKS');
    try {
      L.push(`- Sevvai dosham: ${evaluateSevvaiDosha(chart).noteEn}`);
    } catch {
      /* ignore */
    }
    L.push(`- Saturn phase: ${chart.shaniPhase.titleEn} (Saturn in house ${chart.shaniPhase.houseFromMoon} from Moon)`);
    const kaal = chart.yogas.find((y) => /kala|kaal/i.test(y.id) || /sarpa|kaal/i.test(y.nameEn));
    if (kaal) L.push(`- ${kaal.nameEn}: ${kaal.present ? 'present' : 'not present'}`);
  }

  if (sec.transits) {
    try {
      const tr = computeLiveTransits(chart.moonSign.index, chart.ascendant.index, today, inp.ayanamsa || 'lahiri');
      h(`GOCHARA — TRANSITS ON ${today.toISOString().slice(0, 10)}`);
      L.push('Planet | Sign | From natal Moon | From Lagna | Retro');
      L.push('--- | --- | --- | --- | ---');
      tr.filter((x) => sec.transits && (rel.has(x.id as string) || ['Sa', 'Ju', 'Ra', 'Ke'].includes(x.id as string))).forEach((x) => L.push(`${x.en} | ${x.signEn} | ${x.houseFromMoon} | ${x.houseFromLagna} | ${x.retrograde ? 'R' : '—'}`));
    } catch {
      /* ignore */
    }
  }

  if (sec.birthPanchangam) {
    try {
      const pn = computePanchangam(inp.date, inp.lat, inp.lng, inp.timezone);
      const ex = getTamilCalendarExtras(inp.date, inp.lat, inp.lng, inp.timezone);
      h('BIRTH PANCHANGAM (at sunrise)');
      L.push(`${pn.vara.en} · Tithi ${pn.tithi.en} (${pn.tithi.pakshaEn}) · Yoga ${pn.yoga.en} · Karana ${pn.karana.en} · ${ex.tamilMonthEn} ${ex.tamilDay}, ${ex.tamilYearEn}`);
    } catch {
      /* skip */
    }
  }

  if (sec.today) {
    try {
      const here = opts.here ?? { lat: inp.lat, lng: inp.lng, timezone: inp.timezone };
      const ds = today.toISOString().slice(0, 10);
      const pn = computePanchangam(ds, here.lat, here.lng, here.timezone);
      h(`TODAY'S PANCHANGAM (${ds})`);
      L.push(`${pn.vara.en} · Tithi ${pn.tithi.en} · Nakshatra ${pn.nakshatra.en} · Rahu Kalam ${pn.rahuKalam.start}–${pn.rahuKalam.end} · Yamagandam ${pn.yamagandam.start}–${pn.yamagandam.end}`);
    } catch {
      /* ignore */
    }
  }

  if (sec.remedies) {
    const temples = getRecommendedTemples(chart);
    if (temples.length) {
      h('REMEDIAL TEMPLES (app suggestions)');
      temples.forEach((x) => L.push(`- ${x.planet}: ${x.templeEn} (${x.locationEn})`));
    }
  }

  if (opts.partner) {
    const pc = opts.partner;
    h('MARRIAGE PARTNER');
    L.push(
      `- ${pc.input.name}, born ${pc.input.date} ${pc.input.time}; Lagna ${pc.ascendant.en}, Moon ${pc.moonSign.en}, nakshatra ${pc.nakshatra.en} pada ${pc.nakshatra.pada}; dasha ${pc.dasha.currentMahadasha.lordEn}/${pc.dasha.currentBhukti.lordEn}`,
      'Also give: the 10 porutham view (Rajju and Vedhai are mandatory), Sevvai dosham balance, 7th house / Navamsa synergy, dasha compatibility.'
    );
  }

  // ---------- Divisional charts (only those the topic uses, unless "all" is on) ----------
  const vargas = sec.vargas ? chart.shodasavarga : chart.shodasavarga.filter((v) => needs.has(v.meta.code));
  h(sec.vargas ? 'DIVISIONAL CHARTS (all)' : 'DIVISIONAL CHARTS USED');
  vargas.forEach((v) => {
    const pos = Object.entries(v.positions)
      .filter(([id]) => id !== 'La' && (sec.vargas || rel.has(id)))
      .map(([id, s]) => `${id} ${sign(s as number)}`)
      .join(', ');
    L.push(`${v.meta.code} (${v.meta.domainEn}): Lagna ${sign(v.lagnaSign)}; ${pos}`);
  });

  if (sec.ashtakavarga) {
    h('SARVASHTAKAVARGA (bindus per sign)');
    L.push(chart.ashtakavarga.sav.map((b, i) => `${sign(i)} ${b}`).join(', '));
  }

  return L.join('\n');
}
