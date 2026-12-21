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

export interface ReadingTopic { id: string; label: string; allowTiming?: boolean; years?: readonly number[] }
interface ReadingFacet { heading: string; detail: string }

const EVENT_DATE = /\b(?:19|20|21)\d{2}\b|[௦-௯]{4}|\b(?:at age|aged)\s*\d+|\b(?:next|within|in)\s+(?:the\s+)?(?:\d+\s+)?(?:days?|weeks?|months?|years?)\b|(?:\d+|[௦-௯]+)\s*வயதில்|அடுத்த\s*(?:\d+\s*)?(?:ஆண்டு|வருடம்|மாதம்|வாரம்)|\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/iu;
const MEDICAL_CLAIM = /\b(?:diagnos(?:ed|is)|hospitali[sz]\w*|high risk of|(?:cancer|diabetes|stroke|surgery|miscarriage)|(?:start|stop|take)\s+(?:a\s+)?(?:medication|medicine|antibiotics)|likely.{0,35}(?:disease|illness|injury|accident))\b|மருத்துவமனை|அறுவை\s*சிகிச்சை|புற்றுநோய்|நீரிழிவு|நோய்\s*வரும்|விபத்து\s*ஏற்படும்|மருந்து\s*(?:எடுக்க|நிறுத்த)/iu;

export function topicResponseRules(topics: readonly ReadingTopic[], allowTiming: boolean) {
  if (!topics.length) return '';
  const example = '{"summary":"...","facets":[{"heading":"...","detail":"..."}],"positives":[],"cautions":[],"timing":[]}';
  const shape = topics.length > 1
    ? 'Return only JSON: one object with a topics array. Put exactly these IDs in this order: ' + topics.map((x) => x.id).join(', ') + '. Each topic object has its id and the fields in this example: ' + example
    : 'Return only one object in this JSON shape: ' + example;
  const restrictions = topics.filter((x) => !allowTiming || x.allowTiming === false || x.id === 'health').map((x) => x.id);
  return [
    shape,
    'For a full reading, use a short facet for each requested topic point (up to eight, merging overlaps). For a follow-up, answer directly and leave facets empty if not needed. Each facet gives a life implication or says evidence is insufficient. A heading names a concrete subtopic. Do not put chart or technical terms in a heading. Do not restate a facet in summary, positives, or cautions. Use at most four items in each list.',
    'For each topic use only its own supplied evidence and the shared references listed for it. Do not repeat the same advice across topics.',
    'Only mention broad years in the timing list, and only when that topic has supplied supporting periods and transits. Do not invent precise dates. Keep dates out of summaries, facets, positives, and cautions.',
    restrictions.length ? 'No event dates or time windows in any field for ' + restrictions.join(', ') + '. Their timing lists must be empty.' : '',
    topics.some((t) => t.id === 'health') ? 'For wellbeing use ordinary self-care reflection only; no inferred symptoms, diseases, diagnoses, risk levels, injuries, dates or treatment.' : '',
  ].filter(Boolean).join('\n');
}

export function formatProviderReading(raw: string, lang: 'ta' | 'en', allowTiming: boolean, topics: readonly ReadingTopic[] = []): string {
  if (!topics.length) return renderReadingResponse(parseReadingResponse(raw), lang, allowTiming);
  if (raw.length > 100000 || new Set(topics.map((t) => t.id)).size !== topics.length) throw new Error('Invalid topics');
  const text = raw.trim();
  const fenced = /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i.exec(text);
  const value: unknown = JSON.parse(fenced?.[1] ?? text);
  const record = (item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Invalid topic');
    return item as Record<string, unknown>;
  };
  let entries: unknown[];
  if (topics.length === 1) entries = [value];
  else {
    const root = record(value);
    if (Object.keys(root).length !== 1 || !Array.isArray(root.topics) || root.topics.length !== topics.length) throw new Error('Unexpected topics');
    entries = root.topics;
  }
  const seen = new Set<string>();
  const normalize = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\p{P}\p{Z}]+/gu, ' ').trim();
  const unavailable = lang === 'ta' ? 'உறுதியாகச் சொல்லப் போதுமான தகவல் இல்லை.' : 'There is not enough information to say.';
  return entries.map((item, i) => {
    const topic = topics[i];
    const reading = record(item);
    const allowed = ['summary', 'positives', 'cautions', 'timing', 'facets', ...(topics.length > 1 ? ['id'] : [])];
    if (Object.keys(reading).some((key) => !allowed.includes(key)) || (topics.length > 1 && reading.id !== topic.id)) throw new Error('Unexpected topic id or fields');
    const basic = parseReadingResponse(JSON.stringify({ summary: reading.summary, positives: reading.positives, cautions: reading.cautions, timing: reading.timing }));
    const rawFacets = reading.facets ?? [];
    if (!Array.isArray(rawFacets) || rawFacets.length > 8) throw new Error('Invalid reading facets');
    const facets: ReadingFacet[] = rawFacets.map((item: unknown) => {
      const facet = record(item);
      if (Object.keys(facet).length !== 2) throw new Error('Unexpected facet fields');
      return { heading: readLine(facet.heading, 100), detail: readLine(facet.detail, 650) };
    });
    const all = [basic.summary, ...basic.positives, ...basic.cautions, ...basic.timing, ...facets.flatMap((f) => [f.heading, f.detail])];
    if (topic.id === 'health' && all.some((s) => MEDICAL_CLAIM.test(s))) throw new Error('Non-wellness claim');
    const valid = (s: string) => !EVENT_DATE.test(s);
    const summary = valid(basic.summary) && !seen.has(normalize(basic.summary)) ? basic.summary : unavailable;
    seen.add(normalize(basic.summary));
    const unique = (lines: string[], checkDates = true) => lines.filter((s) => {
      const key = normalize(s);
      if ((checkDates && !valid(s)) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const facetLines = facets.filter((f) => valid(f.heading) && unique([f.detail]).length).map((f) => '### ' + f.heading + '\n' + f.detail);
    const canTime = allowTiming && topic.allowTiming !== false && topic.id !== 'health';
    const eligible = (line: string) => {
      if (/\b\d{4}[-/]\d{1,2}(?:[-/]\d{1,2})?\b|\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b|[0-9௦-௯]{1,2}:[0-9௦-௯]{2}/u.test(line)) return false;
      const suppliedYears = topic.years;
      if (!suppliedYears) return true;
      const normalized = line.replace(/[௦-௯]/g, (d) => String(d.charCodeAt(0) - 0x0be6));
      const years = Array.from(normalized.matchAll(/\b(?:19|20|21)\d{2}\b/g), (m) => Number(m[0]));
      if (!years.length || !years.every((year) => suppliedYears.includes(year))) return false;
      // A displayed year-range must not bridge a year that lacks supporting data.
      const range = normalized.match(/\b((?:19|20|21)\d{2})\s*(?:[-–—]|to|முதல்)\s*((?:19|20|21)\d{2})\b/iu);
      if (range) {
        for (let year = Number(range[1]); year <= Number(range[2]); year++) if (!suppliedYears.includes(year)) return false;
      }
      return true;
    };
    const timing = canTime ? unique(basic.timing.filter(eligible), false) : [];
    const remaining = renderReadingResponse({ summary: '', positives: unique(basic.positives), cautions: unique(basic.cautions), timing }, lang, canTime).trim();
    const body = [summary, ...facetLines, remaining].filter(Boolean).join('\n\n');
    return topics.length > 1 ? '## ' + topic.label + '\n' + body : body;
  }).join('\n\n');
}
