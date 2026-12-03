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
      'What are the 3 strongest and the 3 weakest features of this chart, with the exact placements behind each?',
      'What character flaws and recurring life problems does the chart show? State them plainly.',
      'What will the current Mahadasha and Bhukti actually bring, good and bad, and when does it change?',
      'Which are the best and the hardest decades or Dasha periods of life?',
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
      'Which Dasha/Bhukti periods bring growth and which bring stagnation or loss in the next 5 years?',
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
      'Which Dhana yogas are present and which are weakened or cancelled?',
      'Is there a tendency to debt, sudden loss, fraud, or overspending (6th/8th/12th)? In which periods?',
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
      'Is marriage easy, delayed, or obstructed? Give an age/Dasha window for marriage and say whether a late marriage is likely.',
      'Is Sevvai dosham, Rahu/Ketu, or an afflicted 7th house present? How serious is it, and is it cancelled? Use the DOSHA CHECKS section.',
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
      'Which Dasha/Bhukti windows are the most favourable for conception and birth?',
      'What are the afflictions to the 5th house and Jupiter, and how serious are they?',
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
      'Which Dasha/Bhukti or Saturn phases are the riskiest for health or accidents?',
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
      'Which Dasha periods favour buying, building or selling?',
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
      'In which Dasha/Bhukti periods and in which broad direction?',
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
      'Year by year for the next 5 years: what are the main events and themes, using the Dasha/Bhukti dates and the GOCHARA section?',
      'Name the best and the worst months or periods, with reasons.',
      'List the major turning points and the date ranges when they fall.',
      'What should the native do and avoid in each year?',
    ],
    verdict: 'Per year: Good / Mixed / Hard',
  },
};

/** Optional sections that a topic cannot be answered without (they are switched on automatically). */
const TOPIC_NEEDS: Partial<Record<AiFocus, (keyof AiSections)[]>> = {
  general: ['karakas'],
  career: ['karakas'],
  marriage: ['karakas', 'doshas'],
  children: ['karakas'],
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
const abbr = (id: string) => id;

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

export const DEFAULT_AI_SECTIONS: AiSections = {
  birthPanchangam: true,
  houseLords: true,
  karakas: true,
  doshas: true,
  transits: true,
  today: true,
  remedies: true,
  vargas: true,
  ashtakavarga: true,
  dashaTimeline: true,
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
 * Plain-text, AI-friendly description of a birth chart: all values are computed by the app's engine
 * (sidereal zodiac, whole-sign houses). Wrapped in a short instruction block so it can be pasted
 * straight into ChatGPT / Claude / Gemini.
 */
export function buildChartText(chart: FullChartResult, opts: ExportOptions = {}): string {
  const focusList: AiFocus[] = Array.isArray(opts.focus) ? opts.focus : [opts.focus ?? 'general'];
  const focuses: AiFocus[] = focusList.length ? focusList : ['general'];
  const sec: AiSections = { ...DEFAULT_AI_SECTIONS, ...opts.sections };
  // Anything a chosen topic tells the AI to read must actually be in the text.
  const needs = new Set<string>();
  focuses.forEach((f) => {
    TOPIC_SPECS[f].vargas.forEach((v) => needs.add(v));
    (TOPIC_NEEDS[f] ?? []).forEach((k) => (sec[k] = true));
  });
  sec.houseLords = true;
  const includeVargas = opts.includeVargas ?? sec.vargas;
  const includeDashaTimeline = opts.includeDashaTimeline ?? sec.dashaTimeline;
  const today = opts.today ?? new Date();
  const inp = chart.input;
  const L: string[] = [];
  const h = (title: string) => {
    L.push('', `## ${title}`);
  };

  const lagna = chart.lagna;
  const planets = chart.placements.filter((p) => p.id !== 'La');
  const byHouse: Record<number, string[]> = {};
  for (let i = 1; i <= 12; i++) byHouse[i] = [];
  planets.forEach((p) => byHouse[p.house].push(p.id));

  // ---------- Instruction block ----------
  L.push(
    '# VEDIC ASTROLOGY BIRTH CHART — FOR AI ANALYSIS',
    '',
    'You are an expert Vedic (Jyotish) astrologer. Below is a birth chart calculated by an astronomical ephemeris.',
    'Conventions: sidereal zodiac, ' +
      `${(inp.ayanamsa || 'lahiri').toUpperCase()} ayanamsa, whole-sign houses counted from the Lagna, ` +
      'mean lunar nodes (Rahu/Ketu), Vimshottari Dasha from the Moon\'s nakshatra.',
    'Abbreviations: La Lagna, Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu.',
    'Use only the data given here; do not recompute positions. If something is unclear, say so instead of guessing.'
  );

  const reply = opts.reply ?? 'ta';
  h('HOW TO ANSWER (important)');
  L.push(
    '- Follow the Tamil (South Indian) Jyotish tradition: Parashari principles as practised in Tamil Nadu — Rasi/Navamsa, Vimshottari Dasha-Bhukti, Gochara from the Moon (Janma Rasi), Ashtakavarga, Sevvai dosham, Sade Sati/Ashtama Sani, and the 10 porutham rules for marriage.',
    '- Be completely frank and accurate. Do NOT sugar-coat, flatter or soften. If the chart shows delays, losses, health risks, broken relationships, debts, enemies, separations or any other hardship, state it plainly and say how serious it is and when it is likely.',
    '- Do not hide negatives and do not invent positives to balance them. Where the chart is genuinely strong, say so; where it is weak, say so just as directly.',
    '- For every claim, cite the chart evidence (planet, house, sign, dignity, aspect, Dasha/Bhukti, transit). Do not make claims you cannot support from the data.',
    '- Give a confidence level for each major prediction (strong / moderate / weak) and clear time windows (years or Dasha-Bhukti periods).',
    '- Finish with practical Tamil-tradition parihara (temple worship, fasting day, charity) for each serious weakness, without fear-mongering and without recommending paid rituals.',
    '- TRUTHFULNESS RULES: (1) Start every topic with the one-line verdict and confidence, then the evidence. (2) List the three biggest risks or weaknesses for the topic FIRST, before any strengths; if the chart really shows none, say "none shown" instead of inventing some. (3) Never pad with generic positives, motivational lines or filler. (4) Use plain probability words (likely, possible, unlikely) and never promise certainty; but do not water a clear indication down into "may or may not". (5) When indicators conflict, state both sides and say which one dominates under classical rules and why. (6) For death, serious illness, legal outcomes or accidents, state the risk level and the periods of caution — do not hide it and do not pronounce it as certain. (7) Never invent data. If something you need (e.g. Arudha, Upapada, Yogini dasha, Jaimini dashas, exact Gochara of a past date) is not in this prompt, write "not provided" instead of guessing. (8) If birth time is marked unknown, say that Lagna-based and house-based claims are unreliable.',
    '- END WITH A SELF-CHECK: list any prediction above that rests on a single indicator, and any place where you were uncertain.',
    reply === 'ta'
      ? '- LANGUAGE: Write the entire answer in Tamil (தமிழ்). Use standard Tamil astrological terms (லக்னம், ராசி, நட்சத்திரம், தசா, புக்தி, கோசாரம், தோஷம், பரிகாரம்).'
      : reply === 'both'
        ? '- LANGUAGE: Write each point in Tamil (தமிழ்) first, followed by a short English line.'
        : '- LANGUAGE: Write the answer in English, using Tamil astrological terms in brackets where helpful.'
  );

  h('TASK');
  if (focuses.length > 1) L.push('Answer each of the following topics in its own section, in this order:');
  focuses.forEach((f, i) => {
    L.push('', focuses.length > 1 ? `### TOPIC ${i + 1}` : '### TOPIC', AI_FOCUS_QUESTIONS[f]);
  });
  L.push('');
  L.push(
    'For each topic use short headings: (1) verdict and confidence, (2) the biggest risks and weaknesses, stated bluntly, (3) strengths, ' +
      '(4) timing by Dasha/Bhukti and current Gochara, (5) what is strongly indicated vs only a tendency, (6) remedies. Be direct, specific and honest — no filler and no false comfort.'
  );

  // ---------- Native ----------
  h('NATIVE');
  L.push(
    `- Name: ${inp.name}`,
    `- Gender: ${inp.gender ?? 'not specified'}`,
    `- Date of birth: ${inp.date}`,
    `- Time of birth: ${inp.unknownTime ? 'UNKNOWN (06:00 assumed — treat Lagna and houses as unreliable)' : inp.time} (${inp.timezone})`,
    `- Place: ${inp.place} (lat ${inp.lat.toFixed(4)}, lng ${inp.lng.toFixed(4)})`,
    `- UTC moment: ${chart.utcIso}`,
    `- Ayanamsa: ${(inp.ayanamsa || 'lahiri').toUpperCase()} (${chart.ayanamsaDeg}°)`,
    `- Analysis date ("today"): ${today.toISOString().slice(0, 10)}`
  );

  // ---------- Key points ----------
  h('KEY POINTS');
  L.push(
    `- Lagna (Ascendant): ${chart.ascendant.en} ${degStr(lagna.degInSign)} — nakshatra ${NAKSHATRAS[lagna.nakshatraIndex].en} pada ${lagna.pada}`,
    `- Moon sign (Rasi): ${chart.moonSign.en}`,
    `- Birth nakshatra: ${chart.nakshatra.en} pada ${chart.nakshatra.pada} (lord ${chart.nakshatra.lord})`,
    `- Sun sign (sidereal): ${chart.sunSign.en}`,
    `- Strongest planet (app score): ${chart.strongest.en} · weakest: ${chart.weakest.en}`
  );

  // ---------- Planets ----------
  h('PLANETARY POSITIONS (D1 / Rasi)');
  L.push('Planet | Sign | Degree | Nakshatra (pada) | House | Dignity | Flags | Aspects houses');
  L.push('--- | --- | --- | --- | --- | --- | --- | ---');
  for (const p of chart.placements) {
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

  // ---------- Houses ----------
  h('HOUSES (whole-sign from Lagna)');
  L.push('House | Sign | Lord | Planets in house');
  L.push('--- | --- | --- | ---');
  for (let i = 1; i <= 12; i++) {
    const si = (chart.ascendant.index + i - 1) % 12;
    L.push(`${i} | ${sign(si)} | ${RASIS[si].lord} | ${byHouse[i].join(', ') || '—'}`);
  }

  // ---------- Rasi chart grid ----------
  h('RASI CHART BY SIGN');
  const bySign: string[] = [];
  for (let s = 0; s < 12; s++) {
    const inSign = chart.placements.filter((p) => p.signIndex === s).map((p) => abbr(p.id));
    if (inSign.length) bySign.push(`${sign(s)}: ${inSign.join(' ')}`);
  }
  L.push(bySign.join(' | '));

  // ---------- Strength ----------
  h('PLANET STRENGTH (app scoring; higher = stronger, can be negative)');
  L.push(
    planets
      .map((p) => `${p.en}: ${Math.round(p.score)} (${p.verdict}; benefic ${p.subhatvam}, malefic ${p.papatvam})`)
      .join('\n')
  );

  // ---------- Yogas ----------
  const present = chart.yogas.filter((y) => y.present);
  h('YOGAS & DOSHAS DETECTED');
  if (present.length === 0) L.push('None detected by the engine.');
  else
    present.forEach((y) =>
      L.push(`- ${y.nameEn} [${y.category}${y.severity && y.severity !== 'none' ? `, ${y.severity}` : ''}] — planets: ${y.planets.join(', ')}. ${y.descriptionEn}`)
    );

  // ---------- Dasha ----------
  h('VIMSHOTTARI DASHA');
  const d = chart.dasha;
  L.push(
    `- Balance of first Mahadasha at birth: ${d.balanceYears} years`,
    `- Current Mahadasha: ${d.currentMahadasha.lordEn} (${fmtDate(d.currentMahadasha.startIso)} → ${fmtDate(d.currentMahadasha.endIso)})`,
    `- Current Bhukti: ${d.currentBhukti.lordEn} (${fmtDate(d.currentBhukti.startIso)} → ${fmtDate(d.currentBhukti.endIso)})`,
    `- Current Antaram: ${d.currentAntaram.lordEn} (${fmtDate(d.currentAntaram.startIso)} → ${fmtDate(d.currentAntaram.endIso)})`
  );
  if (includeDashaTimeline) {
    L.push('', 'Mahadasha timeline:');
    d.mahadashas.slice(0, 10).forEach((m) => L.push(`  ${m.lordEn}: ${fmtDate(m.startIso)} → ${fmtDate(m.endIso)}`));
    const sub = d.currentMahadasha.subPeriods ?? [];
    if (sub.length) {
      L.push('', `Bhuktis inside the current ${d.currentMahadasha.lordEn} Mahadasha:`);
      sub.forEach((b) => L.push(`  ${b.lordEn}: ${fmtDate(b.startIso)} → ${fmtDate(b.endIso)}`));
    }
  }

  // ---------- Transit-ish ----------
  h('CURRENT INDICATORS (today)');
  L.push(
    `- Tarabala today: ${chart.tarabalaToday.nameEn} — ${chart.tarabalaToday.natureEn}`,
    `- Saturn phase: ${chart.shaniPhase.titleEn} (Saturn is in house ${chart.shaniPhase.houseFromMoon} from the natal Moon). ${chart.shaniPhase.noteEn}`
  );


  // ---------- Birth panchangam ----------
  if (sec.birthPanchangam) {
    try {
      const dateStr = inp.date;
      const pn = computePanchangam(dateStr, inp.lat, inp.lng, inp.timezone);
      const ex = getTamilCalendarExtras(dateStr, inp.lat, inp.lng, inp.timezone);
      h('BIRTH PANCHANGAM (day of birth, at sunrise)');
      L.push(
        `- Vara (weekday): ${pn.vara.en} (lord ${pn.vara.lord})`,
        `- Tithi: ${pn.tithi.en} (${pn.tithi.pakshaEn})`,
        `- Nakshatra at sunrise: ${pn.nakshatra.en}`,
        `- Yoga: ${pn.yoga.en} · Karana: ${pn.karana.en}`,
        `- Tamil date: ${ex.tamilMonthEn} ${ex.tamilDay}, ${ex.tamilYearEn} year · Ritu ${ex.rituEn} · ${ex.ayanaEn}`,
        `- Sunrise ${pn.sunrise}, sunset ${pn.sunset} (local)`
      );
      L.push('Note: tithi/yoga/karana are sampled at sunrise; the exact values at the birth minute may differ.');
    } catch {
      /* skip if ephemeris unavailable */
    }
  }

  // ---------- House lords ----------
  if (sec.houseLords) {
    h('HOUSE LORDS (where each house lord sits)');
    L.push('House | Sign | Lord | Lord placed in house | Lord dignity');
    L.push('--- | --- | --- | --- | ---');
    for (let i = 1; i <= 12; i++) {
      const si = (chart.ascendant.index + i - 1) % 12;
      const lordId = RASIS[si].lord;
      const lp = planets.find((p) => p.id === lordId);
      L.push(`${i} | ${sign(si)} | ${lordId} | ${lp ? `${lp.house} (${lp.signEn})` : '—'} | ${lp ? lp.dignity : '—'}`);
    }
  }

  // ---------- Karakas ----------
  if (sec.karakas) {
    const seven = planets.filter((p) => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'].includes(p.id));
    const sorted = [...seven].sort((a, b) => b.degInSign - a.degInSign);
    const names = ['Atmakaraka (soul)', 'Amatyakaraka (career)', 'Bhratrikaraka (siblings)', 'Matrikaraka (mother)', 'Putrakaraka (children)', 'Gnatikaraka (rivals)', 'Darakaraka (spouse)'];
    h('JAIMINI CHARA KARAKAS (by degree within sign, 7-planet scheme)');
    sorted.forEach((p, i) => L.push(`- ${names[i]}: ${p.en} at ${degStr(p.degInSign)} ${p.signEn}`));
  }

  // ---------- Doshas ----------
  if (sec.doshas) {
    h('DOSHA CHECKS (Tamil tradition)');
    try {
      const sv = evaluateSevvaiDosha(chart);
      L.push(`- Sevvai / Kuja dosham: ${sv.noteEn}`);
    } catch {
      /* ignore */
    }
    L.push(`- Sade Sati / Saturn phase: ${chart.shaniPhase.active ? chart.shaniPhase.titleEn : 'Not active'}`);
    const kaal = chart.yogas.find((y) => /kala|kaal/i.test(y.id) || /sarpa|kaal/i.test(y.nameEn));
    if (kaal) L.push(`- ${kaal.nameEn}: ${kaal.present ? 'present' : 'not present'}`);
    if (inp.unknownTime) L.push('- WARNING: birth time unknown, so Lagna-based doshas are unreliable.');
  }

  // ---------- Transits ----------
  if (sec.transits) {
    try {
      const tr = computeLiveTransits(chart.moonSign.index, chart.ascendant.index, today, inp.ayanamsa || 'lahiri');
      h(`GOCHARA — TRANSITS ON ${today.toISOString().slice(0, 10)}`);
      L.push('Planet | Sign | Nakshatra | From natal Moon | From Lagna | Retro | Gochara verdict');
      L.push('--- | --- | --- | --- | --- | --- | ---');
      tr.forEach((x) =>
        L.push(`${x.en} | ${x.signEn} ${x.degFormatted} | ${x.nakshatraEn} | ${x.houseFromMoon} | ${x.houseFromLagna} | ${x.retrograde ? 'R' : '—'} | ${x.status}`)
      );
      L.push('Slow planets (Saturn, Jupiter, Rahu/Ketu) matter most for year-level timing.');
    } catch {
      /* ignore */
    }
  }

  // ---------- Today ----------
  if (sec.today) {
    try {
      const here = opts.here ?? { lat: inp.lat, lng: inp.lng, timezone: inp.timezone };
      const ds = today.toISOString().slice(0, 10);
      const pn = computePanchangam(ds, here.lat, here.lng, here.timezone);
      h(`TODAY'S PANCHANGAM (${ds}${here.label ? `, ${here.label}` : ''})`);
      L.push(
        `- ${pn.vara.en} · Tithi ${pn.tithi.en} (${pn.tithi.pakshaEn}) · Nakshatra ${pn.nakshatra.en} · Yoga ${pn.yoga.en} · Karana ${pn.karana.en}`,
        `- Rahu Kalam ${pn.rahuKalam.start}–${pn.rahuKalam.end} · Yamagandam ${pn.yamagandam.start}–${pn.yamagandam.end} · Kuligai ${pn.kuligai.start}–${pn.kuligai.end} · Abhijit ${pn.abhijit.start}–${pn.abhijit.end}`
      );
    } catch {
      /* ignore */
    }
  }

  // ---------- Remedies ----------
  if (sec.remedies) {
    const temples = getRecommendedTemples(chart);
    if (temples.length) {
      h('REMEDIAL TEMPLES SUGGESTED BY THE APP (Navagraha parihara)');
      temples.forEach((x) => L.push(`- ${x.planet}: ${x.templeEn} (${x.locationEn}) — ${x.reasonEn}. ${x.simpleRemedyEn}`));
      L.push('Ask the AI to suggest only simple, non-commercial remedies and to avoid fear-based claims.');
    }
  }

  // ---------- Partner ----------
  if (opts.partner) {
    const pc = opts.partner;
    h('MARRIAGE PARTNER (for compatibility reading)');
    L.push(
      `- Partner: ${pc.input.name}, born ${pc.input.date} ${pc.input.time}`,
      `- Lagna ${pc.ascendant.en}; Moon ${pc.moonSign.en}; nakshatra ${pc.nakshatra.en} pada ${pc.nakshatra.pada}`,
      `- Current Mahadasha/Bhukti: ${pc.dasha.currentMahadasha.lordEn}/${pc.dasha.currentBhukti.lordEn}`,
      'Ask for: 10-porutham (Tamil) view, Rajju & Vedhai (mandatory), Sevvai dosham balance, 7th-house/Navamsa synergy and Dasha compatibility.'
    );
  }

  // ---------- Divisional ----------
  h('DIVISIONAL CHARTS (sign placement of each planet)');
  const vargas = includeVargas ? chart.shodasavarga : chart.shodasavarga.filter((v) => ['D1', 'D9', 'D10'].includes(v.meta.code) || needs.has(v.meta.code));
  vargas.forEach((v) => {
    const pos = Object.entries(v.positions)
      .filter(([id]) => id !== 'La')
      .map(([id, s]) => `${id} ${sign(s as number)}`)
      .join(', ');
    L.push(`${v.meta.code} ${v.meta.en} (${v.meta.domainEn}): Lagna ${sign(v.lagnaSign)}; ${pos}`);
  });

  // ---------- Ashtakavarga ----------
  if (sec.ashtakavarga) {
    h('SARVASHTAKAVARGA (bindus per sign, total 337)');
    L.push(chart.ashtakavarga.sav.map((b, i) => `${sign(i)} ${b}`).join(', '));
    L.push(`Strongest sign: ${chart.ashtakavarga.strongestSign.en} (${chart.ashtakavarga.strongestSign.bindus}); weakest: ${chart.ashtakavarga.weakestSign.en} (${chart.ashtakavarga.weakestSign.bindus}).`);
  }

  L.push('', '---', 'End of chart data. Please answer the TASK above.');
  return L.join('\n');
}
