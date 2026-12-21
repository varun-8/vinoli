/** The model receives chart facts, but only these plain-language fields reach the reading UI. */
export const READING_RESPONSE_RULES = [
  'The in-app response format overrides the format in the prompt below.',
  'Return exactly one JSON object with these keys: summary (string), positives (string array), cautions (string array), timing (string array). No extra keys or surrounding text.',
  'Answer the actual question in summary first. Use at most four concise items per list; use an empty list when a section adds nothing or is unsupported. For a short follow-up, summary alone is enough.',
  'Never expose working, chart data, placements, planet names, degrees, house numbers, technical labels, scores, or a basis section. Use ordinary words in the requested language.',
  'Only include timing supported by the supplied facts. Do not invent life circumstances or claim that astrology predicts outcomes reliably.',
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
