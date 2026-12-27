import { readingBirthTimeStatus } from './birthTimeSensitivity';
import { computeLiveTransits, FullChartResult } from './chart';
import { NAKSHATRAS, PlanetId, RASIS } from './constants';
import { addDaysStr, getSiderealPlanetPosition, localDateOf, localDateTimeToUtc } from './ephemeris';
import { computePanchangam, getTamilCalendarExtras } from './panchangam';
import { vimshottariAt } from './dasha';
import { computeShaniTransitPhase, evaluateGocharaVedha } from './findings';
import { computeTenPorutham, evaluateDashaSandhi, evaluateSevvaiDosha } from './porutham';
import { getRecommendedTemples } from './remedies';
import { ageAt, ageGuidance, doubleTransit, lifeStage, slowTransits, stableVargaLagnas, timelineLines, topicFacts, topicTimeline, transitLines, vargaLines, vargottamaPlanets } from './promptFacts';

/** Houses whose lords drive the topic's timing, its natural karakas, and the houses checked for Jupiter+Saturn double transit. */
const TOPIC_KEYS: Record<AiFocus, { houses: number[]; karakas: PlanetId[]; dt: number[] }> = {
  general: { houses: [1, 9, 10], karakas: [], dt: [1, 10] },
  career: { houses: [10, 6, 11, 2, 7], karakas: ['Sa', 'Su', 'Me'], dt: [10] },
  business: { houses: [7, 10, 11, 3], karakas: ['Me'], dt: [10, 7] },
  finance: { houses: [2, 11, 5, 9], karakas: ['Ju'], dt: [2, 11] },
  marriage: { houses: [7, 2, 5, 11], karakas: ['Ve'], dt: [7] },
  children: { houses: [5, 9], karakas: ['Ju'], dt: [] },
  family: { houses: [4, 9, 3], karakas: ['Su', 'Mo'], dt: [4, 9] },
  health: { houses: [], karakas: [], dt: [] },
  education: { houses: [4, 5, 2, 9], karakas: ['Me', 'Ju'], dt: [4, 5] },
  property: { houses: [4, 11], karakas: ['Ma', 'Ve'], dt: [4] },
  foreign: { houses: [12, 9, 3, 7], karakas: ['Ra'], dt: [12, 9] },
  legal: { houses: [6, 8, 12], karakas: ['Ma', 'Sa'], dt: [] },
  spiritual: { houses: [9, 12, 5], karakas: ['Ju', 'Ke'], dt: [9] },
  timing: { houses: [1, 10, 7, 11], karakas: [], dt: [10, 7] },
};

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
/** Select a small topic-specific fact pack when a user starts with a free-text question. */
export function classifyReadingTopics(question: string): AiFocus[] {
  const signals: [AiFocus, RegExp][] = [
    ['career', /\b(?:job|career|promotion|interview|work)\b|வேலை|தொழில் வளர்ச்சி|பதவி உயர்வு/iu],
    ['business', /\b(?:business|startup|freelanc\w*|entrepreneur\w*)\b|சொந்த(?:த்)?\s*தொழில்|வியாபாரம்/iu],
    ['finance', /\b(?:money|finance|income|salary|savings|debt)\b|பணம்|வருமானம்|சம்பளம்|கடன்/iu],
    ['marriage', /\b(?:marriage|married|spouse|relationship|wedding)\b|திருமணம்|திருமண|கல்யாணம்|துணை/iu],
    ['children', /\b(?:child|children|parenthood)\b|குழந்தை|பிள்ளை/iu],
    ['family', /\b(?:family|parents|siblings)\b|குடும்பம்|பெற்றோர்/iu],
    ['health', /\b(?:health|wellbeing|well-being)\b|உடல்நலம்|ஆரோக்கியம்/iu],
    ['education', /\b(?:education|degree|studies|exam|college)\b|படிப்பு|கல்வி|தேர்வு/iu],
    ['property', /\b(?:property|home ownership|buy a house)\b|சொத்து|வீடு வாங்க/iu],
    ['foreign', /\b(?:abroad|foreign|immigration|visa|overseas)\b|வெளிநாட்|வெளிநாடு|விசா/iu],
    ['legal', /\b(?:court|lawsuit|legal)\b|வழக்கு|நீதிமன்றம்/iu],
    ['spiritual', /\b(?:spiritual|temple|remedy|remedies)\b|ஆன்மீகம்|பரிகாரம்/iu],
  ];
  const pureCareer = /(?:^|[^\p{L}\p{M}])தொழில்(?:$|[^\p{L}\p{M}])/u.test(question.replace(/சொந்த(?:த்)?\s*தொழில்/gu, ''));
  const result = signals.filter(([topic, pattern]) => pattern.test(question) || (topic === 'career' && pureCareer)).map(([topic]) => topic).slice(0, 3);
  if (result.length === 0 && /\b(?:timing|muhurtham|auspicious date)\b|முகூர்த்தம்|சுப தினம்/iu.test(question)) return ['timing'];
  return result;
}
export function inferReadingTopics(question: string): AiFocus[] {
  const result = classifyReadingTopics(question);
  return result.length ? result : /\bwhen\b|எப்போ|எப்போது/iu.test(question) ? ['timing'] : ['general'];
}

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
  /** Classical indications the AI must apply for this area (what to read, and how). */
  rules?: string[];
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
      'State the overall traditional outlook, including the strongest supported difficulty.',
      'Describe supported strengths and recurring obstacles in everyday terms.',
      'Describe any supported near-term themes and practical next steps. Use only supplied timing windows.',
    ],
    verdict: 'Strong / Mixed / Difficult',
  },
  career: {
    title: 'Career and profession',
    houses: [10, 6, 2, 11, 7],
    planets: ['10th lord', 'Sun', 'Saturn', 'Amatyakaraka'],
    vargas: ['D1', 'D10', 'D9'],
    ask: [
      'State the career outlook and the most important difficulty, such as slower progress or unstable work, if supported.',
      'Describe supported work environments and skills. Avoid forced rankings, guaranteed promotions, income estimates or job-loss forecasts.',
      'Give a practical next step. Use only a matching supplied window for any broad timing.',
    ],
    rules: [
      'Consider the 10th house, its lord and occupants. The 6th relates to service, 7th to business, 11th to gains, and 2nd to earnings. Use stable D10 evidence as confirmation when available.',
      'Fields (only for planets strong and tied to the 10th, its lord, the Amatyakaraka or D10 10th): Su govt, administration, medicine, leadership; Mo public dealing, food, hospitality, nursing; Ma engineering, police, defence, surgery, construction, real estate; Me IT, software, accounts, trade, writing, analysis; Ju teaching, law, finance, banking, advice; Ve arts, media, design, fashion, luxury, vehicles; Sa industry, labour, oil, mining, agriculture, systems, long service; Ra technology, foreign firms, research, aviation; Ke research, healing, technical specialities.',
      'Business vs job: strong 7th and 11th with Me, Ra or Sa leans business; strong 6th and 10th with Sa or Su leans job. Say which is stronger.',
    ],
    verdict: 'Rising / Steady / Struggling / Unstable',
  },
  business: {
    title: 'Business versus job',
    houses: [7, 10, 11, 3],
    planets: ['Mercury', 'Saturn', 'Rahu', '7th lord', '10th lord'],
    vargas: ['D1', 'D10', 'D9'],
    ask: [
      'Business or salaried job: which is better for me, and why.',
      'Top 3 kinds of business for me and the ones to avoid.',
      'Describe supported trade-offs between working alone and with partners. Do not infer dishonesty or promise business success.',
      'State practical limits and areas to watch, without projecting income, loss or investment outcomes.',
      'If relevant, use supported broad timing without advising when to invest.',
      'What to do and avoid before and during business.',
    ],
    rules: [
      '7th and 10th with their lords show business, 11th profit, 3rd initiative; Me = trade, Sa = steady scale, Ra = foreign or tech, Ma = land, machinery, construction. Dasha of the 7th, 10th or 11th lord supports starting; 6th, 8th or 12th lord weakens.',
    ],
    verdict: 'Business favoured / Job favoured / Neither strongly',
  },
  finance: {
    title: 'Wealth, income, savings and debt',
    houses: [2, 11, 5, 9, 6, 8, 12],
    planets: ['2nd lord', '11th lord', 'Jupiter', 'Venus', 'Saturn'],
    vargas: ['D1', 'D2', 'D9', 'D4'],
    ask: [
      'My money life overall (wealthy, comfortable, average or strained) and income stability.',
      'Main income sources and which will dominate.',
      'Discuss opportunities and financial pressures without telling the person when to invest or borrow.',
      'How I can best save and build wealth, and what to avoid.',
      'Say plainly if the traditional reading suggests inconsistent earnings or a need for caution. Do not predict fraud, sums or loss events.',
      'Give practical, general steps without a promised rise in wealth.',
    ],
    rules: [
      '2nd (savings) and 11th (gains) with their lords are the core; 5th and 9th luck; 6th debt; 8th sudden gain or loss; 12th expenses. Dhana yoga = links among 2nd, 5th, 9th, 11th lords. Sa slow and steady, Ra sudden and speculative.',
    ],
    verdict: 'Wealthy / Comfortable / Average / Strained',
  },
  marriage: {
    title: 'Marriage and relationships',
    houses: [7, 2, 8, 12, 5],
    planets: ['7th lord', 'Venus', 'Jupiter (for a female native)', 'Mars (Sevvai dosham)', 'Darakaraka'],
    vargas: ['D1', 'D9', 'D7'],
    ask: [
      'Love or arranged marriage (or love approved by family): which is likely, and why.',
      'State clearly if the traditional indications are supportive, mixed or suggest delays. Use only supplied windows for broad timing.',
      'Any serious obstacle (Sevvai dosham, Rahu–Ketu, Saturn, weak Venus or 7th), how serious, and whether it is cancelled.',
      'Describe supported relationship strengths or tension in everyday terms. Do not predict a spouse’s identity, background, separation or remarriage.',
      'If a pair was checked, say plainly whether the strict rules flag a concern. Keep exceptions separate from the strict result.',
    ],
    rules: [
      'Traditional relationship indicators include links between the 5th and 7th lords or Venus and Mars. Treat them as tendencies and never infer family approval or a certain marriage type.',
      'Timing: dasha–bhukti of the 7th lord, Venus, Darakaraka, 2nd lord or 7th-house planets, with Jupiter transit on the 7th. Saturn, Rahu or the 8th lord on the 7th delays.',
      'Spouse: 7th sign, lord and occupants, D9 7th and Darakaraka. For a woman Jupiter is the husband karaka; for a man Venus is the wife karaka.',
    ],
    verdict: 'Harmonious / Mixed / Delayed / Troubled',
  },
  children: {
    title: 'Children and progeny',
    houses: [5, 9, 2, 11],
    planets: ['5th lord', 'Jupiter', 'Putrakaraka'],
    vargas: ['D1', 'D7', 'D9'],
    ask: [
      'State any supported family or parenting strengths and difficulties without assuming the person has children.',
      'Say plainly that this cannot determine fertility, pregnancy, birth dates, number of children or a child’s future.',
    ],
    rules: [
      'Use the 5th house, its lord, Jupiter and reliable D7 evidence to discuss parenting themes only.',
    ],
    verdict: 'Supportive / Mixed / Challenging / Unclear',
  },
  family: {
    title: 'Family, parents and siblings',
    houses: [4, 9, 3, 2, 8],
    planets: ['Sun (father)', 'Moon (mother)', '4th lord', '9th lord', 'Mars (siblings)'],
    vargas: ['D1', 'D12', 'D3', 'D4'],
    ask: [
      'Father: relationship, support, and communication during strain.',
      'Mother: relationship, support, and communication during strain.',
      'Siblings: support, rivalry or distance.',
      'Family property, inheritance or disputes.',
      'Will family be a strength or a burden, and how to keep harmony.',
    ],
    rules: ['Sun and 9th = father; Moon and 4th = mother; Mars and 3rd = siblings; 2nd = family wealth; D12 confirms parents, D3 siblings.'],
    verdict: 'Supportive / Mixed / Strained',
  },
  health: {
    title: 'Health and vitality',
    houses: [],
    planets: [],
    vargas: [],
    ask: [
      'Explain what practical habits can support my general wellbeing.',
      'Focus on sleep, regular meals, movement and managing everyday stress.',
      'If symptoms are described, suggest speaking with a qualified clinician.',
    ],
    rules: ['No chart-based medical advice. Do not predict health status, illness, accidents, fertility, surgery, or a risk period.'],
    verdict: 'One practical next step',
  },
  education: {
    title: 'Education and intellect',
    houses: [4, 5, 9, 2],
    planets: ['Mercury', 'Jupiter', '5th lord', '4th lord'],
    vargas: ['D1', 'D24', 'D9', 'D4'],
    ask: [
      'Describe supported learning strengths, likely sticking points and suitable areas to explore.',
      'Give useful study steps. Do not promise exam results, admission or a particular qualification outcome.',
    ],
    rules: [
      '4th basic education, 5th intelligence, 9th higher and foreign study, 2nd learning; Me and Ju are karakas; D24 confirms. Subjects: Me maths, commerce, IT; Ju law, teaching, finance; Ma engineering; Mo nursing; Ve arts, design; Sa technical, research.',
    ],
    verdict: 'Excellent / Good / Average / Obstructed',
  },
  property: {
    title: 'Property, home and vehicles',
    houses: [4, 11, 2, 12],
    planets: ['4th lord', 'Mars', 'Saturn', 'Venus (vehicles)'],
    vargas: ['D1', 'D4', 'D16'],
    ask: [
      'State whether property planning looks supported, mixed or slower in the traditional reading.',
      'Use only supplied broad windows, without recommending a transaction date or promising ownership.',
      'Describe supported practical difficulties without assuming a dispute, loss or wrongdoing.',
      'Living in my birthplace or settling elsewhere.',
    ],
    rules: ['4th and its lord = home and land; Ma land; Ve vehicles; Sa old or inherited property; 11th gain; 12th loss; D4 and D16 confirm. Dasha of the 4th lord, Ma or 11th lord supports buying.'],
    verdict: 'Property well supported / Mixed / Difficult',
  },
  foreign: {
    title: 'Foreign travel and settlement',
    houses: [3, 9, 12, 4, 7],
    planets: ['Rahu', '12th lord', '9th lord', 'Saturn'],
    vargas: ['D1', 'D9', 'D4', 'D12'],
    ask: [
      'Foreign travel, work, study or settlement: which is indicated.',
      'Use only matching approved timing windows. Do not guess a country, visa outcome or direction.',
      'Will it bring gain and status, or loneliness and difficulty.',
      'Better to stay in India or go abroad.',
    ],
    rules: ['12th, 9th, 3rd and 7th with Rahu and Saturn show foreign links; a strong 4th ties to home. Dasha of the 12th lord, 9th lord, Rahu or Saturn gives the window.'],
    verdict: 'Settlement likely / Travel only / Not indicated',
  },
  legal: {
    title: 'Disputes and conflict',
    houses: [6, 8, 12, 3],
    planets: ['6th lord', 'Mars', 'Saturn', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D6', 'D8', 'D30'],
    ask: [
      'Describe any supported tendency toward friction or drawn-out disagreements in plain language.',
      'Avoid claims about hidden enemies, fraud, accidents, a court outcome or personal risk periods. Suggest practical conflict management.',
    ],
    verdict: 'Protected / Moderate risk / High risk',
  },
  spiritual: {
    title: 'Spiritual path and life purpose',
    houses: [9, 12, 5, 8],
    planets: ['Jupiter', 'Ketu', 'Atmakaraka', 'Moon'],
    vargas: ['D1', 'D9', 'D20', 'D60'],
    ask: [
      'My spiritual temperament and path (devotion, knowledge, service, meditation).',
      'Which deity or worship suits me in the Tamil tradition, and why.',
      'Years that favour inner growth or pilgrimage.',
      'The life lessons I am here to learn.',
    ],
    verdict: 'Strong inclination / Moderate / Worldly emphasis',
  },
  timing: {
    title: 'Upcoming periods',
    houses: [1, 7, 10, 11, 6, 8, 12],
    planets: ['Mahadasha lord', 'Bhukti lord', 'Saturn', 'Jupiter', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D9', 'D10'],
    ask: [
      'Give a direct view of any supported upcoming opportunities and difficulties.',
      'Only use supplied windows and keep the life implication conditional. Say timing is unclear if there is no relevant window.',
    ],
    verdict: 'Supportive / Mixed / Challenging / Unclear',
  },
};

/** Optional sections that a topic cannot be answered without (they are switched on automatically). */
export const TOPIC_NEEDS: Partial<Record<AiFocus, (keyof AiSections)[]>> = {
  general: ['karakas', 'dashaTimeline'],
  career: ['karakas', 'dashaTimeline'],
  business: ['dashaTimeline'],
  finance: ['karakas', 'dashaTimeline'],
  marriage: ['karakas', 'doshas', 'dashaTimeline', 'remedies'],
  children: ['karakas', 'doshas', 'dashaTimeline', 'remedies'],
  family: ['dashaTimeline'],
  health: [],
  education: ['dashaTimeline'],
  property: ['dashaTimeline'],
  foreign: ['dashaTimeline'],
  legal: ['doshas', 'dashaTimeline', 'remedies'],
  spiritual: ['karakas', 'remedies'],
  timing: ['transits', 'doshas', 'dashaTimeline'],
};

/** Optional sections that the chosen topics need; the screen ticks and locks these automatically. */
export function requiredSections(focus: AiFocus[]): Set<keyof AiSections> {
  const out = new Set<keyof AiSections>();
  focus.forEach((f) => (TOPIC_NEEDS[f] ?? []).forEach((k) => out.add(k)));
  return out;
}

/** Single-paragraph form of each topic's prompt (kept for callers that want one string per topic). */
export function topicPrompt(id: AiFocus): string {
  const s = TOPIC_SPECS[id];
  return [
    `${s.title.toUpperCase()}`,
    `Examine: houses ${s.houses.join(', ')} (sign, lord, occupants, aspects, lord's placement and dignity); ${s.planets.join(', ')}; charts ${s.vargas.join(', ')}.`,
    'Answer each of these directly:',
    ...s.ask.map((q, i) => `  ${i + 1}. ${q}`),
    ...(s.rules?.length ? ['Apply these indications:', ...s.rules.map((r) => `  - ${r}`)] : []),
    `Finish with a short takeaway (${s.verdict}). When evidence is mixed, say so plainly. Keep chart reasoning private.`,
  ].join('\n');
}

export const AI_FOCUS_QUESTIONS: Record<AiFocus, string> = Object.fromEntries(
  (Object.keys(TOPIC_SPECS) as AiFocus[]).map((k) => [k, topicPrompt(k)])
) as Record<AiFocus, string>;

const sign = (i: number) => RASIS[i].en;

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

/** Hard ceiling for one copied prompt (the AI's reply has the rest of the context). */
export const PROMPT_TOKEN_LIMIT = 4000;
/** What the builder aims for, leaving a margin under the ceiling for estimate error. */
const PROMPT_TOKEN_TARGET = 3600;

/**
 * Conservative token estimate for mixed English and chart data (no tokenizer ships with the app).
 * Words cost about one token per 6 letters, digits one per 3, and every symbol one; non-Latin text
 * (Tamil, arrows, emoji) is counted at 2 per character. It overestimates real counts slightly on purpose.
 */
export function estimateTokens(text: string): number {
  let n = 0;
  for (const m of text.matchAll(/[A-Za-z]+|\d+|\s+|[\x21-\x7e]|[^\x00-\x7f]/g)) {
    const t = m[0];
    if (/^[A-Za-z]/.test(t)) n += Math.ceil(t.length / 6);
    else if (/^\d/.test(t)) n += Math.ceil(t.length / 3);
    else if (/^\s/.test(t)) n += t.includes('\n') ? 1 : 0;
    else if (t.charCodeAt(0) < 128) n += 1;
    else n += 2;
  }
  return n;
}

/**
 * Focused, AI-friendly text for one or more life areas. Only the data the chosen topics need is included;
 * extras are opt-in. The text is kept under PROMPT_TOKEN_LIMIT: if a full build is too long it is rebuilt
 * at the next trim level (shorter horizon, fewer optional extras, tighter topic notes) until it fits.
 * All values are computed by the app's engine (sidereal zodiac, whole-sign houses).
 */
export function buildChartText(chart: FullChartResult, opts: ExportOptions = {}): string {
  const selected = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  if (selected.length && selected.every(focus => focus === 'health')) return wellnessPrompt(opts);
  const birthTime = readingBirthTimeStatus(chart);
  if (birthTime !== 'stable') return limitedBirthTimePrompt(chart, opts, birthTime === 'sensitive' ? 5 : undefined);
  let txt = '';
  for (let level = 0; level <= 6; level++) {
    txt = buildAt(chart, opts, level);
    if (estimateTokens(txt) <= PROMPT_TOKEN_TARGET) break;
  }
  return txt;
}

/**
 * Complete evidence per topic. Do not use the combined, best-effort export for user selections:
 * its global token trimming can remove computed sections and vargas from individual topics.
 */
export function buildTopicReadingPackets(
  chart: FullChartResult,
  opts: ExportOptions = {},
): { focus: AiFocus; text: string }[] {
  const requested = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  const focuses = requested.length ? [...new Set(requested)] : ['general' as const];
  const today = opts.today ?? new Date();
  return focuses.map((focus) => ({
    focus,
    text: buildChartText(chart, { ...opts, today, focus, partner: focus === 'marriage' ? opts.partner : undefined }),
  }));
}

function wellnessPrompt(opts: ExportOptions): string {
  return [
    '# WELLNESS GUIDANCE ONLY',
    'Do NOT ask the user any questions. Answer directly. Astrology cannot assess medical risk or tell when someone will become ill.',
    ...TOPIC_SPECS.health.ask,
    ...TOPIC_SPECS.health.rules!,
    opts.question?.trim() ? 'Question: ' + JSON.stringify(opts.question.trim().slice(0, 400)) : '',
    opts.reply === 'en' ? 'Use plain English.' : opts.reply === 'both' ? 'Use simple Tamil, then a short English translation.' : 'எளிய தமிழில் நேரடியாகச் சொல்லுங்கள்.',
  ].filter(Boolean).join('\n');
}

/** Never export time-dependent data when the birth time is unknown or key placements are sensitive to it. */
function limitedBirthTimePrompt(chart: FullChartResult, opts: ExportOptions, sensitivityMinutes?: number): string {
  const { date, timezone, ayanamsa } = chart.input;
  const birth = Date.parse(chart.utcIso);
  const range = (sensitivityMinutes ?? 0) * 60_000;
  const start = sensitivityMinutes ? birth - range : localDateTimeToUtc(date, '00:00', timezone).getTime();
  const end = sensitivityMinutes ? birth + range : localDateTimeToUtc(addDaysStr(date, 1), '00:00', timezone).getTime() - 1;
  const samples = [start, (start + end) / 2, end].map((at) =>
    getSiderealPlanetPosition('Mo', new Date(at), ayanamsa ?? 'lahiri').longitude
  );
  const stable = (size: number) => {
    const indices = samples.map((longitude) => Math.floor(longitude / size));
    return indices.every((index) => index === indices[0]) ? indices[0] : null;
  };
  const sign = stable(30);
  const star = stable(360 / 27);
  const requested = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  const topics = [...new Set(requested)].map((focus) => TOPIC_SPECS[focus].title).join(', ') || 'General';
  return [
    sensitivityMinutes ? '# VEDIC READING — BIRTH TIME SENSITIVE' : '# VEDIC READING — BIRTH TIME UNKNOWN',
    sensitivityMinutes
      ? 'A variation of five minutes changes a key placement. State the limited confidence up front. Use only the optional stable facts below.'
      : 'This is a limited traditional interpretation, not a reliable forecast. Use only the optional stable facts below; an assumed time is not evidence.',
    'Do NOT ask the user any questions. Do not infer personal circumstances or mention placements, degrees, chart names, houses, stars, or calculation steps in your answer.',
    'The limited facts cannot support a topic-specific prediction. Do not give event dates or time windows. Do not fill missing evidence with praise, reassurance, or invented warnings.',
    'ANSWER FORMAT: State the limitation once in one short sentence. Only add a second sentence if the question asks about timing. Skip headings, evidence and unrelated advice.',
    'Requested topics: ' + topics,
    'Stable Moon sign in tested interval: ' + (sign === null ? 'uncertain' : RASIS[sign].en),
    'Stable birth star in tested interval: ' + (star === null ? 'uncertain' : NAKSHATRAS[star].en),
    opts.question?.trim() ? 'Question to answer (not a source of chart facts): ' + JSON.stringify(opts.question.trim().slice(0, 400)) : '',
    opts.reply === 'en' ? 'Reply in simple English.' : opts.reply === 'both' ? 'Give simple Tamil first, followed by a brief English translation.' : 'Reply in simple, natural Tamil with Tamil headings.',
  ].filter(Boolean).join('\n');
}

function buildAt(chart: FullChartResult, opts: ExportOptions, level: number): string {
  const focusList: AiFocus[] = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  const focuses: AiFocus[] = focusList.length ? [...new Set(focusList)] : ['general'];
  const sec: AiSections = { ...DEFAULT_AI_SECTIONS, ...opts.sections };
  const single = focuses.length === 1;
  // Trim levels: 1 drops Rahu transits where no topic needs them and multi-topic judging notes;
  // 2 shortens the horizon and drops the bulky optional extras; 3 caps points and facts; 4 shortens further;
  // 5 and 6 are for many topics at once (2 then 1 point per topic, no per-topic facts or vargas).
  if (level >= 2) {
    sec.ashtakavarga = false;
    sec.birthPanchangam = false;
    sec.vargas = false;
    sec.houseLords = false;
  }
  const needs = new Set<string>(['D1']);
  const houseSet = new Set<number>();
  focuses.forEach((f) => {
    TOPIC_SPECS[f].vargas.forEach((v) => needs.add(v));
    TOPIC_SPECS[f].houses.forEach((n) => houseSet.add(n));
    (TOPIC_NEEDS[f] ?? []).forEach((k) => (sec[k] = true));
  });
  if (level >= 3 && !single) {
    // keep only the first varga beyond D1 per topic
    needs.clear();
    needs.add('D1');
    if (level < 6) focuses.forEach((f) => TOPIC_SPECS[f].vargas[1] && needs.add(TOPIC_SPECS[f].vargas[1]));
  }
  const today = opts.today ?? new Date();
  const inp = chart.input;
  // Fine charts (D60) are only meaningful with an exact, stable birth time.
  const reliableD60 = stableVargaLagnas(chart).has('D60');
  if (!reliableD60) needs.delete('D60');
  const age = ageAt(chart.utcIso, today);
  const baseHorizon = focuses.includes('timing') ? 6 : 8;
  const horizon = level >= 5 ? Math.min(baseHorizon, 5) : level >= 4 ? Math.min(baseHorizon, 6) : level >= 2 ? Math.min(baseHorizon, single ? 10 : 8) : baseHorizon;
  const todayStr = localDateOf(today, opts.here?.timezone ?? inp.timezone);
  const reply = opts.reply ?? 'ta';
  const L: string[] = [];
  const h = (title: string) => L.push('', `## ${title}`);

  const planets = chart.placements.filter((p) => p.id !== 'La');
  const byHouse: Record<number, string[]> = {};
  for (let i = 1; i <= 12; i++) byHouse[i] = [];
  planets.forEach((p) => byHouse[p.house].push(p.id));

  // ---------- Which karakas does this topic name? ----------
  const KARAKA_IDX: Record<string, number> = { Atmakaraka: 0, Amatyakaraka: 1, Bhratrikaraka: 2, Matrikaraka: 3, Putrakaraka: 4, Gnatikaraka: 5, Darakaraka: 6 };
  const charaSorted = [...planets.filter((p) => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'].includes(p.id))].sort((a, b) => b.degInSign - a.degInSign);
  const karakaNames = new Set<string>();
  const rel = new Set<string>(['Mo']);
  const houseLord = (n: number) => RASIS[(chart.ascendant.index + n - 1) % 12].lord;
  focuses.forEach((f) => {
    TOPIC_SPECS[f].houses.forEach((n) => {
      rel.add(houseLord(n));
      byHouse[n].forEach((id) => rel.add(id));
    });
    TOPIC_SPECS[f].planets.forEach((w) => {
      planets.forEach(planet => {
        if (new RegExp(`\\b${planet.en}\\b`, 'i').test(w)) rel.add(planet.id);
      });
      Object.keys(KARAKA_IDX).forEach((k) => {
        if (!w.includes(k)) return;
        karakaNames.add(k);
        const kp = charaSorted[KARAKA_IDX[k]];
        if (kp) rel.add(kp.id);
      });
    });
    TOPIC_KEYS[f].karakas.forEach((id) => rel.add(id));
  });
  const d = { ...chart.dasha, ...vimshottariAt(chart.dasha.mahadashas, today) };
  const shani = sec.doshas || focuses.includes('timing')
    ? computeShaniTransitPhase(chart.moonSign.index, Math.floor(getSiderealPlanetPosition('Sa', today, inp.ayanamsa ?? 'lahiri').longitude / 30))
    : chart.shaniPhase;
  const snapshotChart = { ...chart, dasha: d, shaniPhase: shani };
  const dashaLords = [d.currentMahadasha.lordEn, d.currentBhukti.lordEn, d.currentAntaram.lordEn];
  planets.forEach((p) => dashaLords.includes(p.en) && rel.add(p.id));

  // ---------- Instructions ----------
  const titles = focuses.map((f) => TOPIC_SPECS[f].title).join(' + ');
  L.push(
    `# VEDIC CHART READING — ${titles.toUpperCase()}`,
    '',
    `You are an expert Tamil-tradition Jyotish (Parashari) astrologer. The app computed this chart (sidereal ${(inp.ayanamsa || 'lahiri').toUpperCase()}, whole-sign houses, mean nodes, Vimshottari). Trust it; never recompute or invent positions, aspects, yogas or dates. Codes: Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu; hN = house N; MD = mahadasha; R = retrograde.`,
    '',
    'RULES',
    '- Do NOT ask the user any questions. Do not assume marital status, employment, health, or any other life fact. If the user gives relevant facts, use only those.',
    ...(opts.question?.trim() ? ['- Answer the specific question only. Use the topic checklist to identify evidence. Skip checklist items that the question did not ask about.'] : []),
    '- State a tendency only when at least two distinct supplied factors agree. Do not count different views of the same fact twice. If they disagree or evidence is thin, say mixed or not clear.',
    '- Use only the named topic’s APPROVED TIMING windows. An overlap signals activity under the selected rules. It does not tell whether the result is good or bad. Without a window, say timing is unclear.',
    '- For health, offer general wellbeing habits only. Never forecast disease, accidents, fertility, procedures, or health risk periods, regardless of the selected topic.',
    '- Use divisional charts to check D1. For an UNSTABLE chart, the supplied planet signs are tentative context. Do not reconstruct omitted houses or count a repeated planet’s placement as independent evidence.',
    '- This is traditional interpretation, not factual forecasting. Never predict death, illness, fertility, certain loss or legal or financial outcomes. Do not replace professional advice.',
    '- State the strongest supported adverse tendency in the opening answer and give its practical effect plainly. Keep mitigating factors separate. Do not offset every warning with a compliment or add generic reassurance. Do not invent adversity when evidence is absent.',
    '- Tamil examples of direct language: முன்னேற்றம் மெதுவாக இருக்கலாம். / கருத்து வேறுபாடு நீடிக்கலாம். / இதை உறுதியாகச் சொல்ல முடியாது. Keep the same directness in English.',
    `- Fit everything to the person's age (${Math.floor(age)}); never predict what does not fit that stage of life.`,
    '',
    'ANSWER FORMAT (Markdown for phone; use headings in the requested language)',
    '- Begin with the bottom line. Put material cautions before secondary positives. Cover each supported point once, including across topic sections. Use details that add to your opening instead of repeating it.',
    '- Keep all chart evidence private: do not print a Basis section, raw planetary positions, degrees, house numbers, yoga names, technical timing labels, or scores. Say the life implication directly in ordinary language.',
    '- Use at most two short bullets per section. Mention broad timing only when the supplied data supports it. Omit empty sections; do not add a table or repeat a summary.',
    single
      ? '- ONLY ONE TOPIC WAS CHOSEN: focus on that topic alone.'
      : '- Several topics were chosen: cover them in the order given, under separate short headings.',
    '- ZERO HALLUCINATION: never recalculate or invent planetary signs, house numbers, varga placements, or dasha dates. If a section is not provided below, do not guess it.',
    reply === 'ta' ? '- Answer fully in simple, natural Tamil (தமிழ்).' : reply === 'both' ? '- Answer each point in Tamil (தமிழ்), then one short English line.' : '- Answer in simple English.'
  );
  const extra: string[] = [];
  if (sec.doshas) extra.push('Balance mitigating factors privately; report only the plain-language implication.');
  if (sec.transits) extra.push('Use computed transits privately to support or limit timing.');
  if (sec.ashtakavarga) extra.push('SAV bindus: 30+ supports, 25–29 average, under 25 weakens; BAV 5+/8 supports.');
  if (sec.today) extra.push('If asked about today, describe its practical meaning without naming timing rules.');
  if (sec.remedies) extra.push('REMEDIES: suggest only the temples listed, each matched to a challenge.');
  if (sec.birthPanchangam) extra.push('Birth panchangam is colour for temperament only.');
  if (opts.partner && !opts.partner.input.unknownTime) extra.push('PARTNER given: add "## Compatibility" with strengths and cautions.');
  if (extra.length) L.push('- Data notes: ' + extra.join(' '));

  // ---------- Task ----------
  h('POINTS TO COVER');
  const askCap = single ? 99 : level >= 6 ? 1 : level >= 5 ? 2 : level >= 3 ? 4 : 99;
  const showRules = single ? level < 3 : level < 1;
  focuses.forEach((f, i) => {
    const s = TOPIC_SPECS[f];
    if (!single) L.push(`### ${i + 1}. ${s.title}`);
    s.ask.slice(0, askCap).forEach((q, j) => L.push(`${j + 1}. ${q}`));
    if (showRules && s.rules?.length) L.push(...s.rules.map((r) => `- How to judge: ${r}`));
  });
  if (opts.question?.trim()) L.push('', 'Question to answer (not chart evidence): ' + JSON.stringify(opts.question.trim().slice(0, 400)));

  // ---------- Native ----------
  h('NATIVE');
  L.push(
    `- Gender for applicable chart conventions: ${inp.gender ?? 'not given'}.`,
    `- Lagna ${chart.ascendant.en} · Moon sign ${chart.moonSign.en} · star ${chart.nakshatra.en} pada ${chart.nakshatra.pada}`,
    `- Today ${todayStr}. Age today: ${Math.floor(age)} years (${lifeStage(age)})`,
    ...(level >= 5 ? focuses.slice(0, 2) : focuses).map((f) => ageGuidance(f, age)).filter((x): x is string => !!x).map((x) => `- ${x}`)
  );

  // ---------- Topic-relevant natal placements ----------
  const vg = vargottamaPlanets(chart);
  h('D1 PLANETS (sign, house from Lagna, dignity, VG=vargottama, aspects houses)');
  L.push(
    planets.filter(p => rel.has(p.id) || sec.houseLords)
      .map((p) => {
        const flags = `${p.retrograde && p.id !== 'Ra' && p.id !== 'Ke' ? ' R' : ''}${p.combust ? ' combust' : ''}${vg.has(p.id) ? ' VG' : ''}`;
        const dg = p.id === 'Ra' || p.id === 'Ke' ? '' : ` ${p.dignity}`;
        return `${p.id} ${p.signEn} h${p.house}${dg}${flags}${p.drishtiHouses.length ? ` asp ${p.drishtiHouses.join(',')}` : ''}`;
      })
      .join(' · ')
  );

  // ---------- Houses ----------
  const houseList = sec.houseLords ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [...houseSet].sort((a, b) => a - b);
  h(sec.houseLords ? 'HOUSES (all 12)' : 'HOUSES');
  for (const i of houseList) {
    const si = (chart.ascendant.index + i - 1) % 12;
    const lordId = RASIS[si].lord;
    const lp = planets.find((p) => p.id === lordId);
    L.push(`H${i} ${sign(si)}: lord ${lordId}${lp ? ` in h${lp.house} ${lp.dignity}` : ''}; has ${byHouse[i].join(', ') || 'none'}`);
  }

  // ---------- Dasha ----------
  h('VIMSHOTTARI DASHA');
  L.push(`- Now: ${d.currentMahadasha.lordEn} MD ${fmtDate(d.currentMahadasha.startIso).slice(0, 7)}→${fmtDate(d.currentMahadasha.endIso).slice(0, 7)} · ${d.currentBhukti.lordEn} bhukti →${fmtDate(d.currentBhukti.endIso).slice(0, 7)} · ${d.currentAntaram.lordEn} antaram →${fmtDate(d.currentAntaram.endIso)}`);
  if (sec.dashaTimeline) {
    const lifeEnd = Date.parse(chart.utcIso) + 85 * 365.25 * 86400000;
    L.push('- Mahadashas: ' + d.mahadashas.filter((m) => Date.parse(m.startIso) < lifeEnd).map((m) => `${m.lordEn} ${fmtDate(m.startIso).slice(0, 4)}–${fmtDate(m.endIso).slice(0, 4)}`).join(', '));
  }

  // ---------- Computed facts ----------
  const factTopics = level >= 5 && !single ? [] : level >= 4 ? focuses.slice(0, 1) : level >= 3 ? focuses.slice(0, 2) : focuses;
  factTopics.forEach((f) => {
    const facts = f === 'health' ? [] : topicFacts(snapshotChart, f);
    if (facts.length) {
      h(`COMPUTED FACTS — ${TOPIC_SPECS[f].title.toUpperCase()} (computed by the app; do not recount)`);
      L.push(...facts);
    }
  });

  // ---------- One topic timeline (combined houses when several topics) ----------
  const nowMs = today.getTime();
  const tHouses = [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].houses))];
  const tKar = [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].karakas))] as PlanetId[];
  if (focuses.includes('marriage') && inp.gender === 'female' && !tKar.includes('Ju')) tKar.push('Ju');
  h(`TOPIC TIMELINE — next ${horizon} years (topic houses ${tHouses.join(', ')}${tKar.length ? `; karakas ${tKar.join(', ')}` : ''})`);
  const timeline = topicTimeline(chart, tHouses, tKar, nowMs, horizon);
  L.push(...timelineLines(timeline));

  // ---------- Slow transits ----------
  try {
    const segs = slowTransits(chart, nowMs, horizon);
    const needRahu = level < 1 || (level < 5 && focuses.some((f) => ['foreign', 'timing', 'health', 'legal', 'marriage', 'general'].includes(f)));
    if (level < 6 || single) {
      h(`SLOW TRANSITS — next ${horizon} years (number = house from natal Moon)`);
      L.push(...transitLines(chart, segs, needRahu ? ['Ju', 'Sa', 'Ra'] : ['Ju', 'Sa']));
    }
    if (focuses.some(focus => TOPIC_KEYS[focus].dt.length > 0)) {
      const limit = nowMs + horizon * 365.2425 * 86400_000;
      const month = (at: number) => localDateOf(new Date(at), opts.here?.timezone ?? inp.timezone).slice(0, 7);
      const windows = focuses.flatMap(focus => {
        const keys = TOPIC_KEYS[focus];
        if (!keys.dt.length || (focus === 'marriage' && opts.partner) || (age < 18 && focus === 'marriage')) return [];
        const karakas: PlanetId[] = focus === 'marriage' && inp.gender === 'female' ? [...keys.karakas, 'Ju'] : keys.karakas;
        const topics = topicTimeline(chart, keys.houses, karakas, nowMs, horizon);
        const unique = new Set<string>();
        const transitWindows = keys.dt.flatMap(house => doubleTransit(chart, segs, house));
        for (const row of topics) {
          if (!row.mahaLinks.length || !row.bhuktiLinks.length || row.maha === row.bhukti) continue;
          for (const transit of transitWindows) {
            const start = Math.max(row.start, transit.start, nowMs);
            const end = Math.min(row.end, transit.end, limit);
            if (end - start >= 30 * 86400_000) unique.add(`${month(start)} ${month(end - 1)}`);
          }
        }
        return [...unique].sort().slice(0, level >= 2 ? 1 : 2)
          .map((range, index) => `@window ${focus}-${index + 1} ${range}`);
      });
      if (windows.length) {
        h('APPROVED TIMING (optional; only for the named topic)');
        L.push(...windows);
      }
    }
    [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].dt))].slice(0, level >= 5 ? 3 : 99).forEach((hn) => {
      const w = doubleTransit(chart, segs, hn);
      L.push(`- Double transit on h${hn} from Lagna: ${w.length ? w.map((x) => `${new Date(x.start).toISOString().slice(0, 7)}→${new Date(x.end).toISOString().slice(0, 7)}`).join(', ') : 'none'}`);
    });
  } catch {
    /* ephemeris failure: skip transits */
  }

  // ---------- Yogas ----------
  if (level < 3) {
    const present = chart.yogas.filter((y) => y.present && (sec.doshas || y.category !== 'Dosha') && y.planets.some((id) => rel.has(id))).slice(0, 6);
    if (present.length) {
      h('YOGAS');
      L.push(present.map((y) => `${y.nameEn} (${y.planets.join(',')})`).join('; '));
    }
  }

  // ---------- Optional / topic-required extras ----------
  if (sec.karakas && karakaNames.size) {
    h('JAIMINI KARAKAS NEEDED');
    L.push([...karakaNames].map((k) => `${k} ${charaSorted[KARAKA_IDX[k]]?.en ?? '—'}`).join(', '));
  }

  if (sec.doshas) {
    h('DOSHA CHECKS');
    if (focuses.includes('marriage')) try {
      L.push(`- Sevvai dosham: ${evaluateSevvaiDosha(chart).noteEn}`);
    } catch {
      /* ignore */
    }
    L.push(`- Saturn phase now: ${shani.active ? `${shani.titleEn} (h${shani.houseFromMoon} from Moon)` : 'none'}`);
    const flagged = chart.yogas.filter((y) => y.category === 'Dosha' || y.category === 'Combustion');
    const on = flagged.filter((y) => y.present);
    on.forEach((y) => L.push(`- ${y.nameEn}: PRESENT${y.severity && y.severity !== 'none' ? ` (${y.severity})` : ''}${level < 2 ? ` — ${y.descriptionEn}` : ''}`));
    const off = flagged.filter((y) => !y.present).map((y) => y.nameEn);
    if (off.length) L.push(`- Not present: ${off.join(', ')}`);
  }

  if (sec.transits) {
    try {
      const tr = computeLiveTransits(chart.moonSign.index, chart.ascendant.index, today, inp.ayanamsa || 'lahiri');
      const vedha = evaluateGocharaVedha(tr);
      h(`GOCHARA — ${todayStr} (from Moon / from Lagna, BAV & Vedha)`);
      L.push(
        tr
          .filter((x) => rel.has(x.id as string) || ['Sa', 'Ju', 'Ra', 'Ke'].includes(x.id as string))
          .map((x) => {
            const v = vedha[x.id];
            const bav = x.id in chart.ashtakavarga.bav ? chart.ashtakavarga.bav[x.id as keyof typeof chart.ashtakavarga.bav]?.[x.signIndex] : undefined;
            const bavStr = bav !== undefined ? ` BAV:${bav}/8` : '';
            const vStr = v?.status === 'obstructed' ? ` VEDHA:${v.vedhaBy}` : v?.status === 'favorable' ? ' fav' : '';
            return `${x.id} ${x.signEn} ${x.houseFromMoon}/${x.houseFromLagna}${x.retrograde ? ' R' : ''}${bavStr}${vStr}`;
          })
          .join(' · ')
      );
    } catch {
      /* ignore */
    }
  }

  if (sec.birthPanchangam) {
    try {
      const pn = computePanchangam(inp.date, inp.lat, inp.lng, inp.timezone);
      const ex = getTamilCalendarExtras(inp.date, inp.lat, inp.lng, inp.timezone);
      h('BIRTH PANCHANGAM');
      L.push(`${pn.vara.en} · Tithi ${pn.tithi.en} (${pn.tithi.pakshaEn}) · Yoga ${pn.yoga.en} · Karana ${pn.karana.en} · ${ex.tamilMonthEn} ${ex.tamilDay}, ${ex.tamilYearEn}`);
    } catch {
      /* skip */
    }
  }

  if (sec.today) {
    try {
      const here = opts.here ?? { lat: inp.lat, lng: inp.lng, timezone: inp.timezone };
      const ds = localDateOf(today, here.timezone);
      const pn = computePanchangam(ds, here.lat, here.lng, here.timezone);
      h(`TODAY (${ds})`);
      L.push(`${pn.vara.en} · Tithi ${pn.tithi.en} · Nakshatra ${pn.nakshatra.en} · Rahu Kalam ${pn.rahuKalam.start}–${pn.rahuKalam.end} · Yamagandam ${pn.yamagandam.start}–${pn.yamagandam.end}`);
    } catch {
      /* ignore */
    }
  }

  if (sec.remedies) {
    const all = getRecommendedTemples(chart);
    const matched = all.filter((x) => rel.has(x.planet as string));
    const temples = (matched.length ? matched : all).slice(0, 3);
    if (temples.length) {
      h('REMEDIAL TEMPLES');
      L.push(temples.map((x) => `${x.planet}: ${x.templeEn} (${x.locationEn})`).join('; '));
    }
  }

  if (focuses.includes('marriage') && opts.partner?.input.unknownTime) {
    h('MARRIAGE PARTNER');
    L.push('- Partner birth time is unknown. Do not infer compatibility or timing; no partner chart facts are supplied.');
  } else if (focuses.includes('marriage') && opts.partner) {
    const pc = opts.partner;
    h('MARRIAGE PARTNER');
    if (readingBirthTimeStatus(pc) !== 'stable') {
      L.push('- Key partner chart details change within five minutes. Withhold a firm paired compatibility verdict. Partner chart facts are omitted.');
    } else {
      const bride = chart.input.gender === 'female' ? chart : pc.input.gender === 'female' ? pc : undefined;
      const groom = chart.input.gender === 'male' ? chart : pc.input.gender === 'male' ? pc : undefined;
      if (bride && groom) {
        const result = computeTenPorutham(bride.nakshatra.index, bride.moonSign.index, groom.nakshatra.index, groom.moonSign.index);
        L.push('- Computed directional Tamil matching (private): ' + result.items.map((i) => i.nameEn + ': ' + i.status).join('; '));
        const blockers = result.items.filter(item => item.critical && item.status === 'mismatch');
        if (blockers.length) {
          L.push('- Strict critical checks flagged: ' + blockers.map(item => item.nameEn).join(', ') + '. State the caution up front. A high total or a school-specific exception does not overturn the strict result.');
        }
        if (result.items.some(item => item.review === 'rajju-direction')) L.push('- Strict Rajju flagged. Some Tamil schools review the opposite directions as an exception; the strict result remains unchanged.');
        const sandhi = evaluateDashaSandhi(bride, groom, today.getTime());
        if (sandhi.transitionGapMonths !== null) L.push(`- Next Mahadasha transitions: ${sandhi.bride.endIso.slice(0, 10)} and ${sandhi.groom.endIso.slice(0, 10)}. Gap ${sandhi.transitionGapMonths.toFixed(1)} months, rule status ${sandhi.status}. This is a comparison only, not a wedding window.`);
      } else {
        L.push('- Directional Tamil matching was not computed: matching roles were not available. Do not infer them.');
      }
      const sevvai = (c: FullChartResult) => {
        const check = evaluateSevvaiDosha(c);
        return check.hasDosha ? 'present' : check.cancelled ? 'cancelled' : 'none';
      };
      L.push(`- Computed Sevvai checks (private): native ${sevvai(chart)}; partner ${sevvai(pc)}.`);
      L.push('- Summarise supplied matching facts only. Do not infer marriage timing, relationship outcomes, or a Navamsa comparison from these supplied checks.');
    }
  }

  // ---------- Divisional charts (D1 is the planet line above) ----------
  const codes = (sec.vargas ? chart.shodasavarga.map((v) => v.meta.code) : chart.shodasavarga.filter((v) => needs.has(v.meta.code)).map((v) => v.meta.code)).filter((c) => c !== 'D1' && (c !== 'D60' || reliableD60));
  if (codes.length) {
    h(sec.vargas ? 'DIVISIONAL CHARTS (available; h = house from that chart\'s lagna)' : 'DIVISIONAL CHARTS (h = house from that chart\'s lagna)');
    L.push(...vargaLines(chart, codes));
  }

  if (sec.ashtakavarga) {
    h('SARVASHTAKAVARGA (bindus per sign)');
    L.push(chart.ashtakavarga.sav.map((b, i) => `${sign(i)} ${b}`).join(', '));
  }

  return L.join('\n');
}
