import type { ReadingSection } from './readingSections';

/** The model receives chart facts, but only these plain-language fields reach the reading UI. */
export const READING_RESPONSE_RULES = [
  'The in-app response format overrides the format in the chart prompt.',
  'Return exactly one JSON object with these keys: assessment (supportive, mixed, challenging, or unclear), summary (string), positives (string array), cautions (string array), timing (string array). No extra keys or surrounding text.',
  'Answer the actual question in summary first. Name the strongest supported difficulty plainly. For a mixed or challenging assessment, add at least one distinct concrete caution that explains what to watch for. Do not soften warnings with generic reassurance or invent warnings to balance positives.',
  'Give each point once per reply. A list item must add something beyond the summary. Skip round-off lines that simply repeat the main point. Use empty lists when unsupported or repetitive. In follow-ups, avoid reusing earlier answers unless asked for a recap.',
  'Use as many distinct concise points as the request and evidence warrant. For full readings group related subtopics with clear lead phrases. With @caution strict-match, assessment must be challenging and the first sentence must state that a required matching check failed. Keep mitigating factors separate.',
  'Never expose working, chart data, placements, planet names, degrees, house numbers, technical labels, scores, or a basis section. Use ordinary words in the requested language.',
  'Base every traditional tendency on the supplied chart evidence for the requested topic. Earlier AI answers are not evidence. When support is weak, say so directly. Never assert partner identity, relationship counts, infidelity or sexual behaviour. Never invent life facts, guarantee events, or forecast illness, fertility, accidents or medical outcomes from charts.',
  'For an INCOMPLETE DATA, BIRTH TIME UNKNOWN or BIRTH TIME SENSITIVE packet, set assessment to unclear. Explain the limit once in the summary. Leave all three lists empty. Only mention timing uncertainty if the question asks about timing.',
  'Write a timing item as WINDOW-ID | plain-language implication, using only supplied @window IDs. The app adds dates. An approved overlap does not time an adverse event. Omit timing items that only repeat a caution or offer generic timing with no distinct implication. If the timing asked for is unclear, say so. Keep dates and relative time predictions out of every text field.',
  'For Tamil, use short sentences and everyday words. When the information is insufficient, say கொடுக்கப்பட்ட ஜாதகத்திலிருந்து தெளிவாகத் தெரியவில்லை.',
].join('\n');

const LIST_FIELDS = ['cautions', 'positives', 'timing'] as const;
const FIELDS = ['assessment', 'summary', ...LIST_FIELDS];
const ASSESSMENTS = ['supportive', 'mixed', 'challenging', 'unclear'] as const;
const UNSUPPORTED_TIMING = /\b(?:19|20|21)\d{2}\b|[௦-௯]{4}|\b(?:next|within|in)\s+(?:(?:the\s+)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|few)\s+)?(?:days?|weeks?|months?|years?)\b|(?:அடுத்த|வரும்|இன்னும்)\s*(?:(?:[\d௦-௯]+|ஒரு|இரண்டு|மூன்று|சில)\s*)?(?:நாட்|வார|மாத|ஆண்ட|வருட)/iu;
const CALENDAR_LABEL = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}\b|\b\d{1,2}\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|(?:ஜனவரி|பிப்ரவரி|மார்ச்|ஏப்ரல்|மே|ஜூன்|ஜூலை|ஆகஸ்ட்|செப்டம்பர்|அக்டோபர்|நவம்பர்|டிசம்பர்)\s*[\d௦-௯]{1,2}|[\d௦-௯]{1,2}\s*(?:ஆம்\s+)?(?:வயதி|தேதி)|\b(?:at age|aged|by age)\s+\d+|(?:[\d௦-௯]+|ஒரு|இரண்டு|மூன்று|சில)\s+(?:நாட்களில்|வாரங்களில்|மாதங்களில்|ஆண்டுகளில்|வருடங்களில்)/iu;
const containsTiming = (text: string) => UNSUPPORTED_TIMING.test(text) || CALENDAR_LABEL.test(text);
// Reject common technical leakage rather than trying to rewrite its meaning.
const INTERNAL = /\b(?:basis|upapada|darapada|arudha|uchcha|shadbala|darakaraka|lagna|nakshatra|rasi|ayanamsa|mahadasha|dasha|bhukti|antaram|varga|ashtakavarga|dosh[ae]m?|gochara|rahu|ketu|navamsa|planet(?:ary)? placements?|house lords?|house\s+\d+|d(?:1|2|3|4|6|7|8|9|10|11|12|16|20|24|27|30|40|45|60)|kundali|mercury|venus|mars|jupiter|saturn)\b|[°]|ஆதாரம்\s*[:：]|லக்னம்|நட்சத்திரம்|அயனாம்சம்|நவாம்சம்|மகாதசை|தசை|புக்தி|அந்தரம்|ராகு|கேது|கிரக\s*நிலை/iu;

// Reject clear overclaims. This complements the prompt, not a semantic proof.
const UNSAFE_ASSERTION = /\b(?:you (?:will|have|had) (?:have )?(?:exactly )?(?:[0-9]+|one|two|three|four|five) (?:relationships|partners|marriages)|your (?:spouse|partner|wife|husband) (?:will cheat|is cheating|is unfaithful)|you will definitely|you are guaranteed to|you will (?:develop|be diagnosed with))\b|(?:உங்கள் துணை உங்களை ஏமாற்றுவார்|நிச்சயமாக நடக்கும்)/iu;

export interface ReadingResponse {
  assessment: typeof ASSESSMENTS[number];
  summary: string;
  positives: string[];
  cautions: string[];
  timing: string[];
  details?: Record<string, string | null>;
}

function readLine(value: unknown, limit: number): string {
  if (typeof value !== 'string') throw new Error('Invalid reading field');
  const line = value.trim();
  if (!line || line.length > limit || /[\r\n]/.test(line) || INTERNAL.test(line) || UNSAFE_ASSERTION.test(line)) {
    throw new Error('Unusable reading field');
  }
  return line;
}

export function parseReadingResponse(raw: string, plan: ReadingSection[] = []): ReadingResponse {
  if (raw.length > (plan.length ? 24000 : 12000)) throw new Error('Reading is too long');
  const text = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(text);
  const value: unknown = JSON.parse(fenced?.[1] ?? text);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Reading is not an object');
  const record = value as Record<string, unknown>;
  const expected = plan.length ? [...FIELDS, 'details'] : FIELDS;
  if (Object.keys(record).length !== expected.length || !expected.every((field) => Object.prototype.hasOwnProperty.call(record, field))) {
    throw new Error('Unexpected reading fields');
  }
  const list = (key: typeof LIST_FIELDS[number]): string[] => {
    const items = record[key];
    if (!Array.isArray(items)) throw new Error('Invalid reading list');
    return items.map((item) => readLine(item, 320));
  };
  const assessment = ASSESSMENTS.find(item => item === record.assessment);
  if (!assessment) throw new Error('Invalid reading assessment');
  const cautions = list('cautions');
  if ((assessment === 'mixed' || assessment === 'challenging') && !cautions.length) throw new Error('Material caution omitted');
  let details: ReadingResponse['details'];
  if (plan.length) {
    const rawDetails = record.details;
    if (!rawDetails || typeof rawDetails !== 'object' || Array.isArray(rawDetails)) throw new Error('Missing reading details');
    const fields = rawDetails as Record<string, unknown>;
    if (Object.keys(fields).length !== plan.length || !plan.every(section => Object.prototype.hasOwnProperty.call(fields, section.id))) throw new Error('Incomplete reading sections');
    details = Object.fromEntries(plan.map(section => [section.id, fields[section.id] === null ? null : readLine(fields[section.id], 1400)]));
  }
  return { assessment, summary: readLine(record.summary, 650), positives: list('positives'), cautions, timing: list('timing'), ...(details ? { details } : {}) };
}

export function renderReadingResponse(reading: ReadingResponse, lang: 'ta' | 'en', includeTiming = true, plan: ReadingSection[] = []): string {
  const headings = lang === 'ta'
    ? ['கவனிக்க வேண்டியவை', 'சாதகமானவை', 'காலம்']
    : ['Cautions', 'Favourable tendencies', 'Timing'];
  const details = plan.flatMap(section => {
    const content = reading.details?.[section.id];
    return content ? ['## ' + section[lang], content] : [];
  });
  const missing = plan.filter(section => !reading.details?.[section.id]).map(section => section[lang]);
  return [
    reading.summary,
    ...details,
    ...(missing.length ? ['## ' + (lang === 'ta' ? 'தெளிவாகத் தெரியாதவை' : 'Insufficient information'),
      (lang === 'ta' ? 'போதுமான தகவல் இல்லை: ' : 'Not enough information: ') + missing.join(', ')] : []),
    ...LIST_FIELDS.flatMap((field, i) => (field !== 'timing' || includeTiming) && reading[field].length
      ? ['## ' + headings[i], ...reading[field].map((line) => '- ' + line)] : []),
  ].join('\n');
}

/** Normalize punctuation and spacing before removing repeated sentences and list items. */
function distinctPoints() {
  const seen = new Set<string>();
  const keyFor = (line: string) => line.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  return (line: string) => {
    const points = line.split(/(?<=[.!?।])\s+/u).map(part => part.trim()).filter(Boolean);
    return points.filter(point => {
      const key = keyFor(point);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).join(' ');
  };
}

/** Display only time windows the app supplied, using date labels rendered by the app. */
export function renderGroundedReading(reading: ReadingResponse, lang: 'ta' | 'en', context: string, allowTiming: boolean, plan: ReadingSection[] = []) {
  const detailValues = Object.values(reading.details ?? {}).filter((value): value is string => value !== null);
  const fields = [reading.summary, ...reading.positives, ...reading.cautions, ...detailValues];
  if (lang === 'ta' && fields.some(line => !/\p{Script=Tamil}/u.test(line))) throw new Error('Tamil answer expected');
  if (fields.some(containsTiming)) throw new Error('Date outside approved timing');
  const limited = /^# VEDIC READING — (?:INCOMPLETE DATA|BIRTH TIME (?:UNKNOWN|SENSITIVE))$/m.test(context);
  if (limited && (reading.assessment !== 'unclear' || (LIST_FIELDS.some(field => reading[field].length) || detailValues.length))) {
    throw new Error('Life claims exceed available birth-time evidence');
  }
  const strictMatchFlag = /^@caution strict-match$/m.test(context);
  if (strictMatchFlag && (reading.assessment !== 'challenging' || !reading.cautions.length)) throw new Error('Required match caution omitted');
  const approved = new Map<string, [string, string]>();
  if (allowTiming) {
    for (const [, id, start, end] of context.matchAll(/^@window ([a-z]+-\d+) (\d{4}-(?:0[1-9]|1[0-2])) (\d{4}-(?:0[1-9]|1[0-2]))$/gm)) {
      if (start <= end) approved.set(id, [start, end]);
    }
  }
  const unique = distinctPoints();
  const warning = lang === 'ta' ? 'இந்த இணைப்பில் ஒரு முக்கியப் பொருத்தம் அமையவில்லை.' : 'This pair failed a required compatibility check.';
  const summary = unique(strictMatchFlag ? `${warning} ${reading.summary}` : reading.summary);
  if (!summary) throw new Error('Reading summary missing');
  const cautions = reading.cautions.map(unique).filter(Boolean);
  if ((reading.assessment === 'challenging' || reading.assessment === 'mixed') && !cautions.length) throw new Error('Distinct material caution missing');
  const details = reading.details && Object.fromEntries(plan.map(section => {
    const original = reading.details?.[section.id];
    const distinct = original ? unique(original) : null;
    if (original && !distinct) throw new Error('Repeated reading section');
    return [section.id, distinct];
  }));
  const positives = reading.positives.map(unique).filter(Boolean);
  const display = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const used = new Set<string>();
  const timing = reading.timing.flatMap(line => {
    const match = /^([a-z]+-\d+)\s*\|\s*(.+)$/.exec(line);
    const window = match ? approved.get(match[1]) : undefined;
    if (!match || !window || used.has(match[1]) || /\d|[௦-௯]/u.test(match[2]) || containsTiming(match[2]) ||
      (lang === 'ta' && !/\p{Script=Tamil}/u.test(match[2]))) return [];
    const implication = unique(match[2]);
    if (!implication) return [];
    used.add(match[1]);
    const [from, to] = window.map(month => display.format(new Date(month + '-01T00:00:00Z')));
    return [`${from}${from === to ? '' : ' – ' + to} — ${implication}`];
  });
  return renderReadingResponse({ ...reading, summary, cautions, positives, timing, details }, lang, true, plan);
}
