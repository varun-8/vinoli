/** The model receives chart facts, but only these plain-language fields reach the reading UI. */
export const READING_RESPONSE_RULES = [
  'The in-app response format overrides the format in the prompt below.',
  'Return exactly one JSON object with these keys: assessment (supportive, mixed, challenging, or unclear), summary (string), positives (string array), cautions (string array), timing (string array). No extra keys or surrounding text.',
  'Answer the actual question in summary first. State any material adverse indication plainly in the summary and include at least one concrete caution for mixed or challenging assessments. Do not add reassurance to soften a warning, or invent a warning to balance a positive answer. Use empty lists when unsupported.',
  'Keep each list to four concise items. With @caution strict-match, assessment must be challenging and the first sentence must state that a required matching check failed. Keep mitigating factors separate.',
  'Never expose working, chart data, placements, planet names, degrees, house numbers, technical labels, scores, or a basis section. Use ordinary words in the requested language.',
  'Never invent life facts or claim that astrology predicts outcomes reliably. State uncertainty directly. Never forecast illness, fertility, accidents or medical outcomes from charts.',
  'Write a timing item as WINDOW-ID | plain-language implication, using only supplied @window IDs for that topic. The app adds the dates. Keep both absolute and relative time predictions out of every text field. If timing was asked but is unsupported, say it is unclear.',
  'For Tamil, use short sentences and everyday words. When the information is insufficient, say இதைக் உறுதியாகச் சொல்ல முடியாது.',
].join('\n');

const LIST_FIELDS = ['cautions', 'positives', 'timing'] as const;
const FIELDS = ['assessment', 'summary', ...LIST_FIELDS];
const ASSESSMENTS = ['supportive', 'mixed', 'challenging', 'unclear'] as const;
const UNSUPPORTED_TIMING = /\b(?:19|20|21)\d{2}\b|[௦-௯]{4}|\b(?:next|within|in)\s+(?:(?:the\s+)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|few)\s+)?(?:days?|weeks?|months?|years?)\b|(?:அடுத்த|வரும்|இன்னும்)\s*(?:(?:[\d௦-௯]+|ஒரு|இரண்டு|மூன்று|சில)\s*)?(?:நாட்|வார|மாத|ஆண்ட|வருட)/iu;
// Reject common technical leakage rather than trying to rewrite its meaning.
const INTERNAL = /\b(?:basis|lagna|nakshatra|rasi|ayanamsa|mahadasha|dasha|bhukti|antaram|varga|ashtakavarga|dosh[ae]m?|gochara|rahu|ketu|navamsa|planet(?:ary)? placements?|house lords?|house\s+\d+|d(?:1|2|3|4|6|7|8|9|10|11|12|16|20|24|27|30|40|45|60)|kundali|mercury|venus|mars|jupiter|saturn)\b|[°]|ஆதாரம்\s*[:：]|லக்னம்|நட்சத்திரம்|அயனாம்சம்|நவாம்சம்|மகாதசை|தசை|புக்தி|அந்தரம்|ராகு|கேது|கிரக\s*நிலை/iu;

export interface ReadingResponse {
  assessment: typeof ASSESSMENTS[number];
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
  const assessment = ASSESSMENTS.find(item => item === record.assessment);
  if (!assessment) throw new Error('Invalid reading assessment');
  const cautions = list('cautions');
  if ((assessment === 'mixed' || assessment === 'challenging') && !cautions.length) throw new Error('Material caution omitted');
  return { assessment, summary: readLine(record.summary, 650), positives: list('positives'), cautions, timing: list('timing') };
}

export function renderReadingResponse(reading: ReadingResponse, lang: 'ta' | 'en', includeTiming = true): string {
  const headings = lang === 'ta'
    ? ['கவனிக்க வேண்டியவை', 'சாதகமானவை', 'காலம்']
    : ['Cautions', 'Favourable tendencies', 'Timing'];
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
  if (fields.some(line => UNSUPPORTED_TIMING.test(line))) throw new Error('Date outside approved timing');
  const strictMatchFlag = /^@caution strict-match$/m.test(context);
  if (strictMatchFlag && (reading.assessment !== 'challenging' || !reading.cautions.length)) throw new Error('Required match caution omitted');
  const approved = new Map<string, [string, string]>();
  if (allowTiming) {
    for (const [, id, start, end] of context.matchAll(/^@window ([a-z]+-\d+) (\d{4}-(?:0[1-9]|1[0-2])) (\d{4}-(?:0[1-9]|1[0-2]))$/gm)) {
      if (start <= end) approved.set(id, [start, end]);
    }
  }
  const display = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const used = new Set<string>();
  const timing = reading.timing.flatMap(line => {
    const match = /^([a-z]+-\d+)\s*\|\s*(.+)$/.exec(line);
    const window = match ? approved.get(match[1]) : undefined;
    if (!match || !window || used.has(match[1]) || /\d|[௦-௯]/u.test(match[2]) || UNSUPPORTED_TIMING.test(match[2]) ||
      (lang === 'ta' && !/\p{Script=Tamil}/u.test(match[2]))) return [];
    used.add(match[1]);
    const [from, to] = window.map(month => display.format(new Date(month + '-01T00:00:00Z')));
    return [`${from}${from === to ? '' : ' – ' + to} — ${match[2]}`];
  });
  const warning = lang === 'ta' ? 'இந்த இணைப்பில் ஒரு முக்கியப் பொருத்தம் அமையவில்லை.' : 'This pair failed a required compatibility check.';
  const summary = strictMatchFlag && !reading.summary.startsWith(warning) ? `${warning} ${reading.summary}` : reading.summary;
  return renderReadingResponse({ ...reading, summary, timing }, lang);
}
