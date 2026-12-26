/** The model receives chart facts, but only these plain-language fields reach the reading UI. */
export const READING_RESPONSE_RULES = [
  'The in-app response format overrides the format in the prompt below.',
  'Return exactly one JSON object with these keys: summary (string), positives (string array), cautions (string array), timing (string array). No extra keys or surrounding text.',
  'Answer the actual question in summary first. Use at most four concise items per list; use an empty list when a section adds nothing or is unsupported. For a short follow-up, summary alone is enough.',
  'Never expose working, chart data, placements, planet names, degrees, house numbers, technical labels, scores, or a basis section. Use ordinary words in the requested language.',
  'Never invent life facts or claim that astrology predicts outcomes reliably. State uncertainty directly. Never forecast illness, fertility, accidents or medical outcomes from charts.',
  'Write a timing item as WINDOW-ID | plain-language implication, using only supplied @window IDs for that topic. Use an empty timing list when no window is supplied. Keep dates and years out of other fields.',
  'For Tamil, use short sentences and everyday words. When the information is insufficient, say இதைக் உறுதியாகச் சொல்ல முடியாது.',
].join('\n');

const LIST_FIELDS = ['positives', 'cautions', 'timing'] as const;
const FIELDS = ['summary', ...LIST_FIELDS];
// Reject common technical leakage rather than trying to rewrite its meaning.
const INTERNAL = /\b(?:basis|lagna|nakshatra|ayanamsa|mahadasha|dasha|bhukti|antaram|varga|ashtakavarga|dosh[ae]m?|gochara|rahu|ketu|navamsa|planet(?:ary)? placements?|house lords?|house\s+\d+|[dD](?:1|2|3|4|7|9|10|12|16|20|24|27|30|40|45|60)|kundali|(?:mercury|venus|mars|jupiter|saturn)(?:\s+in\b|\s+transit))\b|[°]|ஆதாரம்\s*[:：]|லக்னம்|அயனாம்சம்|நவாம்சம்|மகாதசை|தசை|புக்தி|அந்தரம்|ராகு|கேது|கிரக\s*நிலைகள்?/iu;

export interface ReadingResponse {
  summary: string;
  positives: string[];
  cautions: string[];
  timing: string[];
}

function readLine(value: unknown, limit: number): string {
  if (typeof value !== 'string') throw new Error('Invalid reading field');
  const line = value.trim();
  if (!line || line.length > limit || /[\r\n]/.test(line) || INTERNAL.test(line)) {
    throw new Error('Unusable reading field');
  }
  return line;
}

export function parseReadingResponse(raw: string): ReadingResponse {
  if (raw.length > 12000) throw new Error('Reading is too long');
  const text = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(text);
  const value: unknown = JSON.parse(fenced?.[1] ?? text);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Reading is not an object');
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== FIELDS.length || !FIELDS.every((field) => Object.prototype.hasOwnProperty.call(record, field))) {
    throw new Error('Unexpected reading fields');
  }
  const list = (key: typeof LIST_FIELDS[number]): string[] => {
    const items = record[key];
    if (!Array.isArray(items) || items.length > 4) throw new Error('Invalid reading list');
    return items.map((item) => readLine(item, 320));
  };
  return { summary: readLine(record.summary, 650), positives: list('positives'), cautions: list('cautions'), timing: list('timing') };
}

export function renderReadingResponse(reading: ReadingResponse, lang: 'ta' | 'en', includeTiming = true): string {
  const headings = lang === 'ta'
    ? ['சாதகமானவை', 'கவனிக்க வேண்டியவை', 'காலம்']
    : ['Favourable tendencies', 'Cautions', 'Timing'];
  return [
    reading.summary,
    ...LIST_FIELDS.flatMap((field, i) => (field !== 'timing' || includeTiming) && reading[field].length
      ? ['## ' + headings[i], ...reading[field].map((line) => '- ' + line)] : []),
  ].join('\n');
}

/** Display only time windows the app supplied, using date labels rendered by the app. */
export function renderGroundedReading(reading: ReadingResponse, lang: 'ta' | 'en', context: string, allowTiming: boolean) {
  const fields = [reading.summary, ...reading.positives, ...reading.cautions];
  if (lang === 'ta' && fields.some(line => !/\p{Script=Tamil}/u.test(line))) throw new Error('Tamil answer expected');
  if (fields.some(line => /\b(?:19|20|21)\d{2}\b|[௦-௯]{4}/u.test(line))) throw new Error('Date outside approved timing');
  const approved = new Map<string, [string, string]>();
  if (allowTiming) {
    for (const [, id, start, end] of context.matchAll(/^@window ([a-z]+-\d+) (\d{4}-\d{2}) (\d{4}-\d{2})$/gm)) {
      approved.set(id, [start, end]);
    }
  }
  const display = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const used = new Set<string>();
  const timing = reading.timing.flatMap(line => {
    const match = /^([a-z]+-\d+)\s*\|\s*(.+)$/.exec(line);
    const window = match ? approved.get(match[1]) : undefined;
    if (!match || !window || used.has(match[1]) || /\d|[௦-௯]/u.test(match[2]) ||
      (lang === 'ta' && !/\p{Script=Tamil}/u.test(match[2]))) return [];
    used.add(match[1]);
    const [from, to] = window.map(month => display.format(new Date(month + '-01T00:00:00Z')));
    return [`${from}${from === to ? '' : ' – ' + to} — ${match[2]}`];
  });
  return renderReadingResponse({ ...reading, timing }, lang);
}
