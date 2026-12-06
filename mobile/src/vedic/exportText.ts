import { computeLiveTransits, FullChartResult } from './chart';
import { PlanetId, RASIS } from './constants';
import { localDateOf } from './ephemeris';
import { computePanchangam, getTamilCalendarExtras } from './panchangam';
import { evaluateSevvaiDosha } from './porutham';
import { getRecommendedTemples } from './remedies';
import { ageAt, ageGuidance, doubleTransit, lifeStage, slowTransits, timelineLines, topicFacts, topicTimeline, transitLines, vargaLagnaMargins, vargaLines } from './promptFacts';

/** Houses whose lords drive the topic's timing, its natural karakas, and the houses checked for Jupiter+Saturn double transit. */
const TOPIC_KEYS: Record<AiFocus, { houses: number[]; karakas: PlanetId[]; dt: number[] }> = {
  general: { houses: [1, 9, 10], karakas: [], dt: [1, 10] },
  career: { houses: [10, 6, 11, 2], karakas: ['Sa', 'Su', 'Me'], dt: [10] },
  business: { houses: [7, 10, 11, 3], karakas: ['Me'], dt: [10, 7] },
  finance: { houses: [2, 11, 5, 9], karakas: ['Ju'], dt: [2, 11] },
  marriage: { houses: [7, 2, 5, 11], karakas: ['Ve'], dt: [7] },
  children: { houses: [5, 9], karakas: ['Ju'], dt: [5] },
  family: { houses: [4, 9, 3], karakas: ['Su', 'Mo'], dt: [4, 9] },
  health: { houses: [1, 6, 8], karakas: ['Su', 'Mo'], dt: [] },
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
      'My nature: my 3 real strengths and 3 real weaknesses or flaws.',
      'How my life will go overall (rising, steady or struggling) and which areas of life will be best and which hardest.',
      'The best and the hardest phases (years or ages) of my life, and what happens in each.',
      'The phase I am in now: what it brings, good and bad, and until which year.',
      'What I should do to get the best out of life and what I should avoid.',
    ],
    verdict: 'Strong / Mixed / Difficult',
  },
  career: {
    title: 'Career and profession',
    houses: [10, 6, 2, 11],
    planets: ['10th lord', 'Sun', 'Saturn', 'Amatyakaraka'],
    vargas: ['D1', 'D10', 'D9'],
    ask: [
      'Which sectors and kinds of work suit me best, ranked (for example government or administration, engineering or technical, IT or software, finance or banking, medicine or healing, teaching, law, media or arts, trade, agriculture, defence or police). Name the top 3 sectors with the chart reason for each, and the 2 or 3 sectors I should avoid.',
      'Job versus own business versus profession (doctor, lawyer, consultant): which suits me, and why. Also whether I do better in a private firm, a government post or abroad.',
      'My working style and role: leader or team member, desk or field work, creative or analytical, and the kind of boss or workplace where I do well.',
      'How my career will grow: the level or position I can reach, how steady it will be, and how far recognition and income will rise.',
      'Risks: job loss, instability, setbacks, trouble with bosses or colleagues, and the years when they are most likely.',
      'Year-by-year outlook for the next 5 to 10 years: the best years for a job change, promotion, new venture or relocation, and the years to stay put or avoid risk.',
      'Future scope: which fields will give me the best growth and income over the next 10 years given my chart (not general market guesses), and what skills or qualifications to build now.',
      'Cautious steps: what to do now and what to avoid to protect and grow my career.',
    ],
    rules: [
      'Read the 10th house (sign, lord, occupants, aspects) as the main source of the kind of work; the 10th lord’s sign and house show the field and the direction of growth; the 6th house shows service and employment, the 7th shows business and partnership, the 11th shows gains and income, the 2nd shows earnings and savings.',
      'Check the D10 chart: its 10th house, lord and occupants must confirm the Rasi conclusion before you rely on a sector.',
      'Planet-to-field guide (use only for planets that are strong in the 10th house, the 10th lord, the Amatyakaraka, or planets in the 10th or aspecting it): Sun = government, administration, authority, politics, medicine, leadership; Moon = public dealing, hospitality, food, nursing, travel, liquids, caring work; Mars = engineering, police, defence, surgery, sports, real estate, machinery, construction; Mercury = IT, software, accounts, writing, trade, communication, analysis, teaching; Jupiter = teaching, law, finance, banking, advice, counselling, temples, education; Venus = arts, film, fashion, luxury, design, beauty, hospitality, vehicles, entertainment; Saturn = industry, labour, mining, oil, agriculture, real estate, law, long-term and systems work, service; Rahu = technology, foreign firms, research, aviation, unconventional or overseas work; Ketu = research, spirituality, occupations needing detachment, technical or healing specialities.',
      'Rank the sectors by strength of evidence; state the 1 or 2 strongest clearly instead of listing every field.',
      'Business versus job: a strong 7th and 11th with Mercury, Rahu or Saturn leans to business; a strong 6th, 10th and Saturn or Sun leans to a steady job. Say which is clearly stronger.',
      'Name the dasha periods that raise career (the dasha lord linked to the 10th, 11th, 2nd or 6th houses) and those that disturb it (linked to the 8th or 12th, or to afflicted planets).',
    ],
    verdict: 'Rising / Steady / Struggling / Unstable',
  },
  business: {
    title: 'Business versus job',
    houses: [7, 10, 11, 3],
    planets: ['Mercury', 'Saturn', 'Rahu', '7th lord', '10th lord'],
    vargas: ['D1', 'D10', 'D9'],
    ask: [
      'Business or salaried job: which is better for me? Answer directly with the chart reason.',
      'Which kinds of business suit me (trade, manufacturing, services, technology, food, real estate, consulting, import-export and so on); name the top 3, and the ones to avoid.',
      'Whether I should work alone or with partners, and any risk of cheating, partner trouble or breach of trust.',
      'The scale I can reach (small, medium, large), how steady the income will be, and the risk of loss or failure.',
      'The best years to start or expand, and the years when I must not invest or start.',
      'Future scope: how business will go over the next 5 to 10 years for me, and what to build first.',
      'Cautious steps before and during business.',
    ],
    rules: [
      'The 7th house and 10th house with their lords show business; the 11th shows profit; the 3rd shows enterprise and initiative; Mercury is the natural karaka of trade; Saturn gives steady, scaled business; Rahu gives foreign, technological or unconventional business; Mars gives real estate, machinery and construction.',
      'Check D10 for the confirmation. A running dasha of the 7th, 10th or 11th lord supports starting; a dasha of the 6th, 8th or 12th lord weakens it.',
    ],
    verdict: 'Business favoured / Job favoured / Neither strongly',
  },
  finance: {
    title: 'Wealth, income, savings and debt',
    houses: [2, 11, 5, 9, 6, 8, 12],
    planets: ['2nd lord', '11th lord', 'Jupiter', 'Venus', 'Saturn'],
    vargas: ['D1', 'D2', 'D9', 'D4'],
    ask: [
      'My money life overall (wealthy, comfortable, average or strained) and how steady the income will be.',
      'Main sources of income (salary, business, property, investments, family, foreign, sudden gains) and which will dominate.',
      'Savings and wealth building: how much I can save, the best ways (fixed assets, property, gold, markets, business), and the ones to avoid.',
      'Debt, loans, sudden loss, fraud, speculation losses and overspending: tendencies and the years of risk.',
      'My best and worst years for money in the next 5 to 10 years; when to save, invest, borrow or avoid it.',
      'Future scope: when I can expect the biggest rise in wealth and what supports it.',
      'Cautious steps to protect my finances.',
    ],
    rules: [
      'The 2nd house (savings) and 11th house (gains) with their lords are the core; the 5th and 9th are luck and past merit; the 6th shows debt and loans; the 8th shows sudden gain or loss, inheritance; the 12th shows expenses and losses. Dhana yogas are links between the 2nd, 5th, 9th and 11th lords.',
      'Jupiter, Venus and the 11th lord show growth; Saturn gives slow, steady build; Rahu gives sudden or unconventional gains and speculative risk. Judge each against its dignity and aspects.',
    ],
    verdict: 'Wealthy / Comfortable / Average / Strained',
  },
  marriage: {
    title: 'Marriage and relationships',
    houses: [7, 2, 8, 12, 5],
    planets: ['7th lord', 'Venus', 'Jupiter (for a female native)', 'Mars (Sevvai dosham)', 'Darakaraka'],
    vargas: ['D1', 'D9', 'D7'],
    ask: [
      'Love or arranged marriage: which is more likely for me, and why. Say plainly if the chart shows a love marriage, an arranged marriage, or a love marriage that may be approved by family; mention a possible inter-caste, inter-religion or distant-place match only where the chart clearly supports it.',
      'Whether my marriage will be easy, delayed or obstructed; the likely age or year window for marriage and the second-best window; whether it may be late.',
      'Any serious obstacle to marriage (Sevvai dosham, Rahu–Ketu axis, Saturn, afflicted Venus or 7th house), how serious it is, whether it is cancelled or softened, and what relief exists.',
      'My spouse: likely nature and temperament, appearance in general terms, education and work or field, family background, and the direction or place they may come from, only where the chart supports it.',
      'How we will meet: through family, friends, work, a known person, or abroad, and the kind of relationship (calm, passionate, dominant, supportive).',
      'How my married life will be: understanding, harmony, money and family support, and any real risk of strain, separation, delay in settling, or a second marriage, with the years of strain.',
      'Relationship before marriage: whether there will be serious relationships, heartbreak or betrayal before marriage, and in which years.',
      'Cautious steps before and after marriage, and the best period to marry.',
    ],
    rules: [
      'Love versus arranged: love marriage is indicated when the 5th and 7th lords (or the 5th and 7th houses) are linked by conjunction, aspect or exchange, when Venus and Mars are linked, when Rahu or the 11th house touches the 5th or 7th, or when the Darakaraka links to the 5th. Arranged marriage is indicated when the 7th lord and Jupiter are strong and not linked to the 5th, with the 2nd and 4th houses supporting family. If both show, say it is a love marriage that families approve. If neither is clear, say so.',
      'Timing of marriage: use the dasha and bhukti of the 7th lord, Venus, the Darakaraka, the 2nd lord or planets in the 7th; transit Jupiter over the 7th house, its lord or Venus supports the year. Saturn, Rahu or the 8th lord in the 7th delays. Give windows, not dates.',
      'Spouse: read the 7th house sign, its lord and occupants and the Navamsa (D9) 7th house and Darakaraka for nature and field; the sign of the 7th lord and the Navamsa lagna hint at direction and background.',
      'Married life: judge the strength of the 7th lord, Venus, the 2nd (family) and 4th (home) houses, and D9; list afflictions plainly (Mars, Saturn, Rahu or Ketu in or aspecting the 7th, 8th lord in the 7th, debilitated or combust Venus).',
      'For a female native Jupiter is the karaka of the husband; for a male native Venus is the karaka of the wife.',
    ],
    verdict: 'Harmonious / Mixed / Delayed / Troubled',
  },
  children: {
    title: 'Children and progeny',
    houses: [5, 9, 2, 11],
    planets: ['5th lord', 'Jupiter', 'Putrakaraka'],
    vargas: ['D1', 'D7', 'D9'],
    ask: [
      'Whether the chart supports children easily, with delay, with difficulty, or shows a tendency to denial. Say which, plainly.',
      'The most favourable years to have a child and the second-best window, and the years to be careful.',
      'The likely number and order of children, and boy or girl tendency only if the chart clearly shows it; otherwise say it is not clear.',
      'The nature of my children (temperament, studies, success) and how they will be with me, only where the chart supports it.',
      'How serious any obstacle is, and what relief exists. Advise seeing a doctor for medical concerns.',
      'Cautious steps.',
    ],
    rules: [
      'The 5th house, its lord, occupants and aspects, Jupiter (karaka) and the D7 chart judge children; the 9th, 2nd and 11th support. Saturn, Rahu, Ketu or the 6th, 8th or 12th lords in or aspecting the 5th delay or reduce. Timing comes from the dasha of the 5th lord, Jupiter, or planets in the 5th, with Jupiter transit over the 5th house or its lord.',
    ],
    verdict: 'Supportive / Delayed / Difficult / Denied-tendency',
  },
  family: {
    title: 'Family, parents and siblings',
    houses: [4, 9, 3, 2, 8],
    planets: ['Sun (father)', 'Moon (mother)', '4th lord', '9th lord', 'Mars (siblings)'],
    vargas: ['D1', 'D12', 'D3', 'D4'],
    ask: [
      'My father: relationship, health and support, and the years of strain or loss.',
      'My mother: relationship, health and support, and the years of strain or loss.',
      'My siblings: support, rivalry or distance, and their fortunes where the chart shows it.',
      'Family property, inheritance or family disputes.',
      'Whether family will be a strength or a burden for me, and the years of tension.',
      'What I should do to keep family harmony.',
    ],
    rules: [
      'Sun and the 9th house show the father; Moon and the 4th house show the mother; Mars and the 3rd house show siblings; the 2nd house shows family wealth and speech; D12 confirms parents.',
    ],
    verdict: 'Supportive / Mixed / Strained',
  },
  health: {
    title: 'Health and vitality',
    houses: [1, 6, 8, 12],
    planets: ['Lagna lord', 'Moon', 'Sun', 'Saturn', 'Mars', 'any combust or debilitated planet'],
    vargas: ['D1', 'D6', 'D8', 'D30'],
    ask: [
      'How my health will be overall (robust, average or delicate) and how strong my constitution is.',
      'My body type and the areas of the body or the systems most likely to give trouble (digestion, heart, bones, nerves, skin, eyes, blood, mental stress and so on), with how serious each tendency is (not a diagnosis).',
      'The years or ages when I must focus on health, and the risk of accidents or chronic or recurring problems in those years.',
      'My mental and emotional health: stress, sleep, anxiety tendency and what helps.',
      'Cautious steps: diet, exercise, routine, regular check-ups and things to avoid. Add a short medical disclaimer and tell me to see a doctor for any symptoms.',
      'One or two simple remedies.',
    ],
    rules: [
      'The Lagna and its lord show vitality; the 6th house shows disease; the 8th shows chronic trouble and longevity tendencies; the 12th shows hospitalisation and loss; the Moon shows the mind; the Sun shows heart and bones; Mars shows blood, accidents and surgery; Saturn shows chronic, joints and nerves; Mercury shows nerves and skin; Jupiter shows liver and fat; Venus shows reproductive and kidney; Rahu shows unusual or hard-to-diagnose problems. Judge strength and affliction, not just placement.',
    ],
    verdict: 'Robust / Average / Delicate / High-risk periods',
  },
  education: {
    title: 'Education and intellect',
    houses: [4, 5, 9, 2],
    planets: ['Mercury', 'Jupiter', '5th lord', '4th lord'],
    vargas: ['D1', 'D24', 'D9', 'D4'],
    ask: [
      'Which subjects and streams suit me best (science, mathematics, engineering, medicine, commerce, law, arts, languages, technology), top 3 with the chart reason, and which to avoid.',
      'My learning style and strengths (memory, logic, creativity, practical skills) and weaknesses.',
      'Any breaks, failures or obstacles in studies, and in which years.',
      'Whether higher education, a professional degree, research or study abroad is supported.',
      'Which years are good or bad for important exams and admissions.',
      'Future scope: which qualification will lead to the best career for me.',
      'Cautious steps and study habits.',
    ],
    rules: [
      'The 4th house shows basic education, the 5th higher learning and intelligence, the 9th higher studies and foreign study, the 2nd shows speech and learning; Mercury and Jupiter are the karakas; D24 confirms the field. Match subjects to the strong planets (Mercury = maths, commerce, IT; Jupiter = law, teaching, finance; Mars = engineering, defence; Moon = nursing, arts; Venus = arts, design; Saturn = technical, research).',
    ],
    verdict: 'Excellent / Good / Average / Obstructed',
  },
  property: {
    title: 'Property, home and vehicles',
    houses: [4, 11, 2, 12],
    planets: ['4th lord', 'Mars', 'Saturn', 'Venus (vehicles)'],
    vargas: ['D1', 'D4', 'D16'],
    ask: [
      'Whether I will own a house, land or vehicle, and any delay or denial; what kind (flat, independent house, agricultural land, plot).',
      'The best years to buy, build or sell, and the second-best window.',
      'The risk of property disputes, loss, cheating or litigation.',
      'Whether I will live in my birthplace or move away, and where my home life is likely to settle.',
      'Vehicles: when and what the chart supports.',
      'Cautious steps.',
    ],
    rules: [
      'The 4th house and lord show house and land; Mars is the karaka of land; Venus of vehicles; Saturn of old or inherited property; the 11th shows gain from property; the 12th shows loss or foreign home; D4 confirms. Dashas of the 4th lord, Mars or the 11th lord support purchase.',
    ],
    verdict: 'Property well supported / Mixed / Difficult',
  },
  foreign: {
    title: 'Foreign travel and settlement',
    houses: [3, 9, 12, 4, 7],
    planets: ['Rahu', '12th lord', '9th lord', 'Saturn'],
    vargas: ['D1', 'D9', 'D4', 'D12'],
    ask: [
      'Whether foreign travel, work, study or permanent settlement is indicated, and which of these.',
      'In which years, and the likely direction or region.',
      'Whether it will bring gain, status or loneliness and difficulty.',
      'Whether I am better off staying in India or going abroad; cautious steps.',
    ],
    rules: [
      'The 12th house, 9th house, 3rd house and 7th house, Rahu and Saturn show foreign links; movable signs and the 4th house show attachment to home; dashas of the 12th lord, 9th lord, Rahu or Saturn give the window.',
    ],
    verdict: 'Settlement likely / Travel only / Not indicated',
  },
  legal: {
    title: 'Enemies, disputes, legal matters, accidents and debts',
    houses: [6, 8, 12, 3],
    planets: ['6th lord', 'Mars', 'Saturn', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D6', 'D8', 'D30'],
    ask: [
      'Whether I am prone to court cases, cheating, betrayal, hidden enemies, theft or accidents, and which kinds.',
      'Whether I would win or lose in a dispute, and the best way to handle one.',
      'The dangerous years (arrests, theft, accidents, fire, vehicles, debt recovery).',
      'Protective steps.',
    ],
    verdict: 'Protected / Moderate risk / High risk',
  },
  spiritual: {
    title: 'Spiritual path and life purpose',
    houses: [9, 12, 5, 8],
    planets: ['Jupiter', 'Ketu', 'Atmakaraka', 'Moon'],
    vargas: ['D1', 'D9', 'D20', 'D60'],
    ask: [
      'My spiritual temperament and the likely path (devotion, knowledge, service, meditation).',
      'Which deity or kind of worship suits me in the Tamil tradition, with the chart reason.',
      'The years that favour inner growth, pilgrimage or withdrawal.',
      'The life lessons I am here to learn, and practices to follow.',
    ],
    verdict: 'Strong inclination / Moderate / Worldly emphasis',
  },
  timing: {
    title: 'Five-year forecast',
    houses: [1, 7, 10, 11, 6, 8, 12],
    planets: ['Mahadasha lord', 'Bhukti lord', 'Saturn', 'Jupiter', 'Rahu', 'Ketu'],
    vargas: ['D1', 'D9', 'D10'],
    ask: [
      'Year by year for the next 5 years: the main events and themes in career, money, family, health and relationships.',
      'My best and worst months or periods, with the reason in plain life terms.',
      'The major turning points and the year ranges in which they fall.',
      'What to do and what to avoid in each year.',
    ],
    verdict: 'Per year: Good / Mixed / Hard',
  },
};

/** Facts a chart cannot show but that change the reading; the AI asks these first (only the ones not already known). */
export const TOPIC_CLARIFY: Record<AiFocus, string[]> = {
  general: ['Your age and current life stage (studying, working, married, retired)?', 'What is your biggest worry or goal right now?', 'Are you sure of the birth time (exact, approximate within an hour, or a guess)?'],
  career: ['What is your present work or study, and for how many years?', 'Are you facing a specific decision now (job change, promotion, business, move)?', 'What kind of work have you done best in so far?'],
  business: ['Are you currently employed or running a business, and in which field?', 'How much capital or savings can you risk, and do you have partners?', 'Have you tried business before, and how did it go?'],
  finance: ['What is your approximate monthly income against expenses, and do you have loans or debts?', 'Is income steady (salary) or irregular (business, commission)?', 'Is there a specific financial decision ahead (investment, loan, property)?'],
  marriage: ['Are you unmarried, engaged, married, separated or widowed?', 'If unmarried: your age, and is a proposal or alliance being considered now?', 'If married: how many years, and is there any specific concern (harmony, health, separation)?'],
  children: ['Are you married, for how many years, and do you already have children (how many)?', 'Any known medical advice or treatment regarding children?', 'What is the specific concern: delay, health, or number of children?'],
  family: ['Are your parents and siblings alive and in touch with you?', 'Is there a specific conflict, property matter or health worry in the family now?', 'Do you live with or away from your family?'],
  health: ['Your age, and any existing diagnosed condition or long-term medicine?', 'Any recurring complaint you are worried about now?', 'Any history of accidents, surgery or chronic illness in the family?'],
  education: ['What are you studying now or what did you last complete?', 'Which exam, course or decision is coming up?', 'Which subjects have been easy or hard for you so far?'],
  property: ['Do you already own property or a vehicle, or are you planning to buy?', 'Is there a family property or a dispute involved?', 'Do you live in your birthplace now?'],
  foreign: ['Have you already travelled or worked abroad, or applied for it?', 'Which country or route are you considering, and for study, work or settlement?', 'Are your family ties here strong (parents, spouse, dependants)?'],
  legal: ['Is there a case, dispute or recovery matter going on now?', 'Has any serious accident, cheating or loss happened before, and when?', 'Who is involved (relative, partner, employer, stranger)?'],
  spiritual: ['Which deity or practice do you follow now, if any?', 'Are you looking for a path, a teacher, or relief from a specific mental trouble?', 'Have you had any major life event that turned you inward?'],
  timing: ['What are the two or three decisions you must make in the next few years?', 'Your present work and family situation in a line?', 'Any major event already happened in the last 2 years (marriage, job change, loss, move)?'],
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
  health: ['doshas', 'dashaTimeline', 'remedies'],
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
    `Finish with a one-line verdict (${s.verdict}) and a confidence level (strong / moderate / weak) with the single most important chart reason.`,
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
  // Fine charts (D60, and D16+ in general) are only meaningful with an exact, stable birth time.
  const margins = vargaLagnaMargins(chart);
  if (!inp.unknownTime && (margins.D60 ?? 0) >= 2) needs.add('D60');
  else needs.delete('D60');
  const single = focuses.length === 1;
  const age = ageAt(chart.utcIso, today);
  const horizon = focuses.includes('timing') ? 6 : single ? 15 : 10;
  // Calendar "today" where the person lives now (not the UTC date, which is a day behind before 5:30 AM IST).
  const todayStr = localDateOf(today, opts.here?.timezone ?? inp.timezone);
  const reply = opts.reply ?? 'ta';
  const L: string[] = [];
  const h = (title: string) => {
    L.push('', `## ${title}`);
  };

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
      if (/female native/i.test(w) && inp.gender !== 'female') return; // Jupiter is the spouse karaka only for a woman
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

  // ---------- What the AI must do with each selected section ----------
  const secRules: string[] = [];
  if (sec.houseLords) secRules.push('- ALL 12 HOUSES are given: besides the houses each point names, mention any other house that clearly stands out (strong or weak) for that area.');
  if (sec.karakas) secRules.push('- JAIMINI KARAKAS are given: use them to confirm the person or theme (for example the Darakaraka for the spouse, the Putrakaraka for children).');
  if (sec.doshas) secRules.push('- DOSHA CHECKS are given: for every dosha or Saturn phase listed, say plainly whether it is present, how serious it is, whether it is cancelled or softened, and what it affects in this topic. Put active ones under Challenges; put a cancelled or absent dosha that people usually fear under Positives.');
  if (sec.transits) secRules.push('- GOCHARA (transits) are given: name which current transits support or press on each point right now, as triggers inside the running dasha. Report both the supportive and the pressing ones under "When".');
  if (sec.dashaTimeline) secRules.push('- The DASHA TIMELINE is given: build every year window from it, listing favourable windows and difficult windows separately.');
  if (sec.vargas) secRules.push('- ALL DIVISIONAL CHARTS are given: cross-check each conclusion in the relevant varga and say when a varga confirms or contradicts the Rasi chart.');
  if (sec.ashtakavarga) secRules.push('- SARVASHTAKAVARGA is given: judge the relevant signs and houses by bindus (about 28 is average; 30 or more supports, below 25 weakens) and cite this in Basis.');
  if (sec.birthPanchangam) secRules.push('- BIRTH PANCHANGAM is given: use tithi, yoga and karana only as supporting colour for temperament, never as the main evidence.');
  if (sec.today) secRules.push('- TODAY’S PANCHANGAM is given: end the answer with a "## Today" section of two lines: one favourable use of today and one thing to avoid today (use Rahu Kalam and Yamagandam).');
  if (sec.remedies) secRules.push('- REMEDIAL TEMPLES are given: under Advice, suggest only these temples or remedies, each matched to the specific challenge it addresses; do not invent others.');
  if (opts.partner) secRules.push('- A MARRIAGE PARTNER is given: add a "## Compatibility" section that also shows both the strengths and the cautions of the pairing.');
  if (secRules.length) secRules.unshift('', 'HOW TO USE THE SELECTED DATA (each section below was chosen by the user; use all of it, ignore none)');

  // ---------- Instructions (short on purpose) ----------
  const titles = focuses.map((f) => TOPIC_SPECS[f].title).join(' + ');
  L.push(
    `# VEDIC CHART READING — ${titles.toUpperCase()}`,
    '',
    'You are an expert Tamil-tradition Jyotish (Parashari) astrologer speaking to an ordinary person. The chart below was computed by an ephemeris: ' +
      `sidereal, ${(inp.ayanamsa || 'lahiri').toUpperCase()} ayanamsa, whole-sign houses from Lagna, mean nodes, Vimshottari dasha. ` +
      'Use only this data; do not recompute positions. (For your reading only.) Abbreviations: La Lagna, Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu.',
    '',
    'METHOD (your private working; do not print it)',
    '- Ground every statement in the data below. Never recompute or invent positions, dates, aspects or yogas; if something is not in the data, it is unknown.',
    '- For each point judge: the relevant house, its lord (sign, house, dignity, aspects), occupants, the natural karaka, and confirm in the divisional chart named. Make a claim only when at least two independent indications agree; if they conflict, call it mixed.',
    '- Net the strengths against the afflictions (dignity, retrograde, combust, debilitation, malefic/benefic aspects, yogas) instead of listing only the good or only the bad.',
    '- Timing comes only from the running Mahadasha–Bhukti–Antara and the dashas that follow. A dasha lord gives the topic’s results only if it connects to that topic (owns, occupies or aspects the house, its lord or the karaka). Use transits only as a trigger and only if they are included. Give year or age windows, never exact dates.',
    '- TAMIL TRADITION RULES: read every key house both from Lagna and from the Moon sign (Chandra lagna), as Tamil astrologers do; when both agree, raise confidence. A bhukti lord placed 6th, 8th or 12th from its mahadasha lord gives friction (the table marks this). An event needs (1) a dasha–bhukti whose lords are tied to the topic house and (2) supporting slow transits: Jupiter in 2, 5, 7, 9 or 11 from the Moon (Guru balam), Saturn not in Ezharai/Ashtama/Ardhashtama for a smooth result, and ideally Jupiter and Saturn both touching the topic house from Lagna (double transit, listed). Ezharai (Sade Sati), Ashtama and Ardhashtama Sani are real pressure periods: name them with their years.',
    '- DIVISIONAL CHARTS: confirm every promise of D1 in the topic varga listed (D9 for marriage and inner strength, D10 career, D24 education, D7 children, D2 and D4 wealth and assets, D12 parents, D3 siblings, D16 vehicles and comforts, D6/D8/D30 illness, accidents and misfortune, D20 spiritual, D60 karmic background). A planet strong in D1 but debilitated in the varga gives less than promised; a vargottama or varga-exalted planet gives more. If a varga lagna is marked UNSTABLE or UNRELIABLE, use only planet signs in that varga, not its houses. Use D60 only as background confirmation.',
    '- Use the COMPUTED FACTS exactly as given; they are counted by the app and are correct. Do not recount signs or houses yourself.',
    '- Confidence: high = three or more indications agree; medium = two; low = one or conflicting.',
    '- Never state death, serious illness, legal outcomes or financial loss as certain; describe tendencies and advise a qualified professional where it matters.',
    '',
    'BEFORE YOU ANSWER — ASK FIRST IF IT HELPS',
    '- A chart shows tendencies, not the person’s present circumstances. If accurate prediction needs facts the chart cannot give, DO NOT answer yet: reply with only a short list of questions (at most 5, numbered, one plain line each) and end with "Please answer these and I will give your full reading." No predictions in that first reply.',
    '- Ask only what would change the reading. Never ask for anything already in this data, and never ask for names, phone numbers or addresses. Suggested questions for this topic (ask only those that still matter):',
    ...focuses.flatMap((f) => TOPIC_CLARIFY[f].map((q) => `  • ${q}`)),
    '- If the user has already answered, says to skip the questions, or nothing essential is missing, go straight to the full reading. After they answer, let their real situation override the general tendency (for example, if already married, speak of the marriage, not of its delay).',
    '',
    'HOW TO ANSWER',
    '- Write in plain, simple language about the life of the person asking: what to expect, what to be careful about, and when (years or ages, not astrological periods). Keep technical terms out of the body text.',
    '- Look ahead: for every point say what the next 1–5 years (and up to 10 where it matters) will bring, as year or age windows, good and bad.',
    '- No sugar-coating: state difficult findings first and plainly, in the same weight as the chart gives them. A remedy is advice, never a reason to downplay a problem; do not exaggerate either. Never give empty reassurance.',
    '- Be balanced and frank: every point must show BOTH the good and the bad. Never give only praise and never only warnings. Do not invent good or bad news the chart does not show; if there is genuinely no negative (or no positive) for a point, say so in one line instead of padding. Say how serious each challenge is (minor / moderate / serious). No flattery, no false comfort, no fear-mongering.',
    '- Use likely / possible / unlikely rather than certainty. If the chart does not give a clear answer, say "not clear".',
    '- Use Markdown. First line: "**Verdict:**" with a one-line verdict and a confidence level (high / medium / low). Then, for EACH numbered point below, one section in exactly this shape:',
    '  ## <short heading for the point>',
    `  - ✅ **Positives:** ${single ? '2–4' : '1–3'} short bullets: what the chart supports here.`,
    `  - ⚠️ **Challenges:** ${single ? '2–4' : '1–3'} short bullets: what is weak or risky, each with its seriousness.`,
    '  - 🕒 **When:** the favourable year/age windows and the difficult ones (omit if the point has no timing).',
    '  - 🛡️ **Advice:** what to do and what to avoid.',
    '  - Basis: one short line naming the one or two chart facts it rests on, in everyday words (for example "10th lord is strong and sits in the 11th").',
    `- After the points, add "## Timeline" as a Markdown table covering the next ${horizon} years from today: Period (Month Year – Month Year) | Age | Outlook (Good / Mixed / Hard) | What to expect for this topic. Build it from the TOPIC TIMELINE and SLOW TRANSITS below; every row must give real years and the person's age, and both good and hard periods must appear if the data shows them.`,
    '- Finish with "## Overall balance": one line for the biggest strength, one line for the biggest caution, and one line for the best next step.',
    single
      ? '- ONLY ONE TOPIC WAS CHOSEN: go deep. Give 2–4 bullets in each part (Positives, Challenges, When, Advice), name specific fields, ages and years, and explain each conclusion in plain words. Do not wander into other topics.'
      : '- Several topics were chosen: keep each one tight (1–2 bullets per part) and practical.',
    '- Always speak to the person\'s age and stage of life (given under NATIVE); never predict things that do not fit their age.',
    ...(inp.unknownTime ? ['- Birth time is UNKNOWN (06:00 assumed): Lagna and house-based claims are unreliable; say so.'] : []),
    ...secRules,
    '',
    reply === 'ta'
      ? '- Answer fully in simple, natural Tamil (தமிழ்).'
      : reply === 'both'
        ? '- Answer each point in Tamil (தமிழ்) first, then one short English line.'
        : '- Answer in simple English.'
  );

  // ---------- Task ----------
  h('POINTS TO COVER IN YOUR ANSWER');
  focuses.forEach((f, i) => {
    const s = TOPIC_SPECS[f];
    if (focuses.length > 1) L.push(`### ${i + 1}. ${s.title}`);
    s.ask.forEach((q, j) => L.push(`${j + 1}. ${q}`));
    if (s.rules?.length) {
      L.push('', 'HOW TO JUDGE THIS (apply these indications; show the result in plain words, not the technique):');
      s.rules.forEach((r) => L.push(`- ${r}`));
      L.push('');
    }
    L.push(`Verdict scale: ${s.verdict}.`);
  });
  if (opts.question?.trim()) L.push('', `Also answer this specific question: ${opts.question.trim()}`);

  // ---------- Native ----------
  h('NATIVE');
  L.push(
    `- ${inp.name}, ${inp.gender ?? 'gender not specified'}, born ${inp.date} ${inp.unknownTime ? '(time unknown)' : inp.time} (${inp.timezone}), ${inp.place}`,
    `- Lagna ${chart.ascendant.en} · Moon sign ${chart.moonSign.en} · Moon star ${chart.nakshatra.en} pada ${chart.nakshatra.pada}`,
    `- Today: ${todayStr}`,
    `- Age today: ${Math.floor(age)} years (${lifeStage(age)})`,
    ...focuses.map((f) => ageGuidance(f, age)).filter((x): x is string => !!x).map((x) => `- ${x}`)
  );

  // ---------- Planets ----------
  h('RELEVANT PLANETS (D1 / Rasi)');
  L.push('Planet | Sign | House | Dignity | Flags | Aspects houses');
  L.push('--- | --- | --- | --- | --- | ---');
  for (const p of chart.placements.filter((x) => x.id === 'La' || rel.has(x.id))) {
    const flags: string[] = [];
    if (p.retrograde && p.id !== 'Ra' && p.id !== 'Ke') flags.push('Retrograde');
    if (p.combust) flags.push('Combust');
    L.push(
      [
        p.en,
        p.signEn,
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
    // Only the span of a human life (birth → age 85); later mahadashas are noise.
    const lifeEnd = Date.parse(chart.utcIso) + 85 * 365.25 * 86400000;
    const span = (a: { lordEn: string; startIso: string; endIso: string }) => `${a.lordEn} ${fmtDate(a.startIso).slice(0, 7)}→${fmtDate(a.endIso).slice(0, 7)}`;
    L.push('- Mahadashas: ' + d.mahadashas.filter((m) => Date.parse(m.startIso) < lifeEnd).map(span).join('; '));
    const sub = d.currentMahadasha.subPeriods ?? [];
    if (sub.length) L.push(`- Bhuktis in ${d.currentMahadasha.lordEn} Mahadasha: ` + sub.map(span).join('; '));
    // If the next mahadasha begins within 6 years, its early bhuktis are needed for any forecast.
    const idx = d.mahadashas.findIndex((m) => m.startIso === d.currentMahadasha.startIso);
    const next = d.mahadashas[idx + 1];
    if (next && Date.parse(next.startIso) - today.getTime() < 6 * 365.25 * 86400000) {
      const soon = (next.subPeriods ?? []).filter((b) => Date.parse(b.startIso) - today.getTime() < 6 * 365.25 * 86400000);
      if (soon.length) L.push(`- Early bhuktis in ${next.lordEn} Mahadasha (next): ` + soon.map(span).join('; '));
    }
  }

  // ---------- Computed facts per topic ----------
  focuses.forEach((f) => {
    const facts = topicFacts(chart, f);
    if (facts.length) {
      h(`COMPUTED FACTS — ${TOPIC_SPECS[f].title.toUpperCase()}`);
      L.push(...facts);
    }
  });

  // ---------- Topic timeline (dasha–bhukti with ties to the topic houses) ----------
  const nowMs = today.getTime();
  const timelineFocus = focuses.length > 3 ? [focuses[0]] : focuses;
  const unionHouses = [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].houses))];
  const unionKarakas = [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].karakas))];
  (focuses.length > 3 ? [null] : timelineFocus).forEach((f) => {
    const key = f ? TOPIC_KEYS[f] : { houses: unionHouses, karakas: unionKarakas };
    const kar = [...key.karakas];
    if (f === 'marriage' && inp.gender === 'female') kar.push('Ju');
    h(`TOPIC TIMELINE — ${f ? TOPIC_SPECS[f].title.toUpperCase() : 'ALL CHOSEN TOPICS'} (next ${horizon} years; topic houses ${key.houses.join(', ')}${kar.length ? `; karakas ${kar.join(', ')}` : ''})`);
    L.push(...timelineLines(topicTimeline(chart, key.houses, kar, nowMs, horizon)));
  });

  // ---------- Slow transits (Guru / Sani / Rahu peyarchi) ----------
  try {
    const segs = slowTransits(chart, nowMs, horizon);
    h(`SLOW TRANSITS — NEXT ${horizon} YEARS (signs counted from natal Moon and Lagna)`);
    L.push(...transitLines(chart, segs));
    const dtHouses = [...new Set(focuses.flatMap((f) => TOPIC_KEYS[f].dt))];
    dtHouses.forEach((hn) => {
      const w = doubleTransit(chart, segs, hn);
      L.push(`- Double transit (Jupiter and Saturn both touch house ${hn} from Lagna): ${w.length ? w.map((x) => `${new Date(x.start).toISOString().slice(0, 7)}→${new Date(x.end).toISOString().slice(0, 7)}`).join('; ') : 'none in this span'}`);
    });
  } catch {
    /* ephemeris failure: skip transits */
  }

  // ---------- Yogas ----------
  const present = chart.yogas.filter((y) => y.present && (sec.doshas || y.category !== 'Dosha') && y.planets.some((id) => rel.has(id))).slice(0, 8);
  if (present.length) {
    h('YOGAS (SUPPORTS) AND DOSHAS INVOLVING THESE PLANETS');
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
    L.push(`- Saturn phase: ${chart.shaniPhase.active ? `${chart.shaniPhase.titleEn} (Saturn in house ${chart.shaniPhase.houseFromMoon} from Moon)` : 'no Sade Sati / Ashtama / Ardhashtama Saturn phase running'}`);
    const flagged = chart.yogas.filter((y) => y.category === 'Dosha' || y.category === 'Combustion');
    flagged.forEach((y) => L.push(`- ${y.nameEn}: ${y.present ? `PRESENT${y.severity && y.severity !== 'none' ? ` (${y.severity})` : ''}` : 'not present'} — ${y.descriptionEn}`));
  }

  if (sec.transits) {
    try {
      const tr = computeLiveTransits(chart.moonSign.index, chart.ascendant.index, today, inp.ayanamsa || 'lahiri');
      h(`GOCHARA — TRANSITS ON ${todayStr}`);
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
      const ds = localDateOf(today, here.timezone);
      const pn = computePanchangam(ds, here.lat, here.lng, here.timezone);
      h(`TODAY'S PANCHANGAM (${ds})`);
      L.push(`${pn.vara.en} · Tithi ${pn.tithi.en} · Nakshatra ${pn.nakshatra.en} · Rahu Kalam ${pn.rahuKalam.start}–${pn.rahuKalam.end} · Yamagandam ${pn.yamagandam.start}–${pn.yamagandam.end}`);
    } catch {
      /* ignore */
    }
  }

  if (sec.remedies) {
    const all = getRecommendedTemples(chart);
    const matched = all.filter((x) => rel.has(x.planet as string));
    const temples = matched.length ? matched : all.slice(0, 3);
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
  const codes = sec.vargas ? chart.shodasavarga.map((v) => v.meta.code) : chart.shodasavarga.filter((v) => needs.has(v.meta.code)).map((v) => v.meta.code);
  h(sec.vargas ? 'DIVISIONAL CHARTS (all; h = house from that chart\'s own lagna)' : 'DIVISIONAL CHARTS USED (h = house from that chart\'s own lagna)');
  L.push(...vargaLines(chart, codes));

  if (sec.ashtakavarga) {
    h('SARVASHTAKAVARGA (bindus per sign)');
    L.push(chart.ashtakavarga.sav.map((b, i) => `${sign(i)} ${b}`).join(', '));
  }

  return L.join('\n');
}
