import { nakshatraAtLongitude } from './zodiacSegments';
import { computeTarabala } from './findings';
import { getAyanamsa, getJulianDay, getTropicalPlanetLongitude, localDateTimeToUtc, normalizeDeg } from './ephemeris';
import type { FullChartResult } from './chart';

/** Taras that give clearly good / clearly poor days (1 Janma, 4 Kshema, 8 Mitra are plain). */
const GREAT_TARAS = [6, 9, 2]; // Sadhaka, Atimitra, Sampat
const AVOID_TARAS = [3, 5, 7]; // Vipat, Pratyari, Naidhana

export interface ShieldSegment {
  fromMs: number;
  toMs: number;
  chandrashtamam: boolean;
  taraNumber: number;
  taraEn: string;
  taraTa: string;
}

export interface DailyShield {
  dateStr: string;
  /** 'alert' = something to avoid, 'good' = a very favourable Tara, 'none' = nothing worth saying. */
  level: 'alert' | 'good' | 'none';
  chandrashtamam: boolean;
  taraNumber: number;
  titleEn: string;
  titleTa: string;
  bodyEn: string;
  bodyTa: string;
  /** Time windows worth showing (e.g. "until 2:20 PM"). */
  windowsEn: string[];
  windowsTa: string[];
  segments: ShieldSegment[];
}

const TARA_TA: Record<number, string> = { 1: 'ஜென்ம', 2: 'சம்பத்', 3: 'விபத்', 4: 'க்ஷேம', 5: 'பிரத்யரி', 6: 'சாதக', 7: 'நைதன', 8: 'மித்ர', 9: 'அதிமித்ர' };
const TARA_EN: Record<number, string> = { 1: 'Janma', 2: 'Sampat', 3: 'Vipat', 4: 'Kshema', 5: 'Pratyari', 6: 'Sadhaka', 7: 'Naidhana', 8: 'Mitra', 9: 'Atimitra' };
const TARA_AVOID_EN: Record<number, string> = {
  3: 'obstacles and delays are likely. Avoid launching or signing anything big.',
  5: 'friction and opposition are likely. Stay patient and avoid arguments.',
  7: 'take extra care. Postpone risky or irreversible decisions and travel if you can.',
};
const TARA_AVOID_TA: Record<number, string> = {
  3: 'தடைகளும் தாமதமும் வரலாம். பெரிய தொடக்கங்கள், கையெழுத்துகளைத் தவிர்க்கவும்.',
  5: 'எதிர்ப்பும் உராய்வும் வரலாம். பொறுமையாக இருங்கள்; வாக்குவாதம் வேண்டாம்.',
  7: 'கூடுதல் கவனம் தேவை. ஆபத்தான, திரும்பப் பெற முடியாத முடிவுகளையும் பயணத்தையும் தள்ளிப் போடுங்கள்.',
};
const TARA_GOOD_EN: Record<number, string> = {
  6: 'success in what you attempt. A good day to start or push important work.',
  9: 'supreme grace and protection. Very favourable for new beginnings and important talks.',
  2: 'gains and prosperity. A good day for money matters and fresh plans.',
};
const TARA_GOOD_TA: Record<number, string> = {
  6: 'எடுத்த காரியங்களில் வெற்றி. முக்கிய வேலைகளைத் தொடங்க நல்ல நாள்.',
  9: 'தெய்வ அருளும் பாதுகாப்பும் நிறைந்த நாள். புதிய தொடக்கங்கள், முக்கிய பேச்சுக்கு மிக நன்று.',
  2: 'தன லாபமும் வளர்ச்சியும். பண விஷயங்கள், புதிய திட்டங்களுக்கு நல்ல நாள்.',
};

/** Sidereal Moon longitude, fast (no speed estimate). */
function moonLon(ms: number): number {
  const d = new Date(ms);
  return normalizeDeg(getTropicalPlanetLongitude('Mo', d) - getAyanamsa(getJulianDay(d), 'lahiri'));
}

function stateAt(ms: number, natalSign: number, natalNak: number) {
  const lon = moonLon(ms);
  const sign = Math.floor(lon / 30);
  const nak = nakshatraAtLongitude(lon).index;
  const tara = computeTarabala(natalNak, nak);
  return { chandra: (sign - natalSign + 12) % 12 === 7, tara: tara.taraNumber };
}

const fmt = (ms: number, tz: string) => {
  try {
    return new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms)).toUpperCase();
  } catch {
    return new Date(ms).toISOString().slice(11, 16);
  }
};

/**
 * What matters today for this person: is the Moon in the 8th from their birth Moon sign (Chandrashtamam),
 * and which Tara is running? Time windows are exact to about a minute (Moon sign and star change during the day).
 */
export function computeDailyShield(chart: FullChartResult, dateStr: string, timezone: string): DailyShield {
  const natalSign = chart.moonSign.index;
  const natalNak = chart.nakshatra.index;
  const start = localDateTimeToUtc(dateStr, '00:00', timezone).getTime();
  const end = start + 24 * 3600000;
  const STEP = 20 * 60000;

  const key = (ms: number) => {
    const s = stateAt(ms, natalSign, natalNak);
    return `${s.chandra ? 1 : 0}|${s.tara}`;
  };
  const edges: number[] = [start];
  let prevKey = key(start);
  for (let t = start + STEP; t < end; t += STEP) {
    const k = key(t);
    if (k !== prevKey) {
      // bisect the boundary to ~1 minute
      let lo = t - STEP;
      let hi = t;
      for (let i = 0; i < 5; i++) {
        const mid = (lo + hi) / 2;
        if (key(mid) === prevKey) lo = mid;
        else hi = mid;
      }
      edges.push(Math.round(hi / 60000) * 60000);
      prevKey = k;
    }
  }
  edges.push(end);

  const segments: ShieldSegment[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const mid = (edges[i] + edges[i + 1]) / 2;
    const s = stateAt(mid, natalSign, natalNak);
    segments.push({ fromMs: edges[i], toMs: edges[i + 1], chandrashtamam: s.chandra, taraNumber: s.tara, taraEn: TARA_EN[s.tara], taraTa: TARA_TA[s.tara] });
  }

  // Only the waking part of the day counts (5:30 AM – 10 PM): a Tara that ends before sunrise is not worth an alert.
  const wakeFrom = start + 5.5 * 3600000;
  const wakeTo = start + 22 * 3600000;
  const hours = (a: ShieldSegment) => Math.max(0, Math.min(a.toMs, wakeTo) - Math.max(a.fromMs, wakeFrom)) / 3600000;
  const chandraSegs = segments.filter((s) => s.chandrashtamam && hours(s) > 0);
  const chandraHours = chandraSegs.reduce((a, s) => a + hours(s), 0);
  const avoidSegs = segments.filter((s) => AVOID_TARAS.includes(s.taraNumber) && hours(s) > 0);
  const greatSegs = segments.filter((s) => GREAT_TARAS.includes(s.taraNumber) && hours(s) > 0);
  const avoidHours = avoidSegs.reduce((a, s) => a + hours(s), 0);
  const greatHours = greatSegs.reduce((a, s) => a + hours(s), 0);

  const win = (segs: ShieldSegment[], label: (s: ShieldSegment) => [string, string]) => {
    const en: string[] = [];
    const ta: string[] = [];
    for (const s of segs) {
      const [le, lt] = label(s);
      const fromStart = s.fromMs <= start + 60000;
      const toEnd = s.toMs >= end - 60000;
      if (fromStart && toEnd) {
        en.push(`${le} · all day`);
        ta.push(`${lt} · நாள் முழுவதும்`);
      } else if (fromStart) {
        en.push(`${le} · until ${fmt(s.toMs, timezone)}`);
        ta.push(`${lt} · ${fmt(s.toMs, timezone)} வரை`);
      } else if (toEnd) {
        en.push(`${le} · from ${fmt(s.fromMs, timezone)}`);
        ta.push(`${lt} · ${fmt(s.fromMs, timezone)} முதல்`);
      } else {
        en.push(`${le} · ${fmt(s.fromMs, timezone)} – ${fmt(s.toMs, timezone)}`);
        ta.push(`${lt} · ${fmt(s.fromMs, timezone)} – ${fmt(s.toMs, timezone)}`);
      }
    }
    return { en, ta };
  };

  const base = { dateStr, segments, taraNumber: key(start).split('|')[1] ? Number(key(start).split('|')[1]) : 1 };
  const out = (o: Partial<DailyShield>): DailyShield => ({
    ...base,
    level: 'none',
    chandrashtamam: chandraSegs.length > 0,
    titleEn: '',
    titleTa: '',
    bodyEn: '',
    bodyTa: '',
    windowsEn: [],
    windowsTa: [],
    ...o,
  });

  // 1. Chandrashtamam beats everything else.
  if (chandraHours >= 1) {
    const w = win(chandraSegs, () => ['Chandrashtamam', 'சந்திராஷ்டமம்']);
    const allDay = chandraHours > 15;
    const extraEn = avoidHours >= 3 ? ` The ${TARA_EN[avoidSegs[0].taraNumber]} Tara also runs today.` : '';
    const extraTa = avoidHours >= 3 ? ` ${TARA_TA[avoidSegs[0].taraNumber]} தாரையும் இன்று நடக்கிறது.` : '';
    return out({
      level: 'alert',
      titleEn: allDay ? 'Today is Chandrashtamam for your Moon sign' : 'Chandrashtamam runs for part of today',
      titleTa: allDay ? 'இன்று உங்கள் ராசிக்கு சந்திராஷ்டமம்' : 'இன்று சிறிது நேரம் சந்திராஷ்டமம்',
      bodyEn: `The Moon is in the 8th from your birth Moon sign. Avoid big commitments, signatures and arguments; keep the day light.${extraEn}`,
      bodyTa: `சந்திரன் உங்கள் ஜென்ம ராசிக்கு 8-ல் உள்ளார். பெரிய முடிவுகள், கையெழுத்து, வாக்குவாதம் வேண்டாம்; நாளை எளிமையாக வைத்திருங்கள்.${extraTa}`,
      windowsEn: allDay ? [] : w.en,
      windowsTa: allDay ? [] : w.ta,
    });
  }

  // 2. A poor Tara for a good part of the day.
  if (avoidHours >= 3) {
    const main = [...avoidSegs].sort((a, b) => hours(b) - hours(a))[0];
    const w = win(avoidSegs, (s) => [`${TARA_EN[s.taraNumber]} Tara`, `${TARA_TA[s.taraNumber]} தாரை`]);
    return out({
      level: 'alert',
      titleEn: `Today is ${TARA_EN[main.taraNumber]} Tara — go carefully`,
      titleTa: `இன்று ${TARA_TA[main.taraNumber]} தாரை — கவனம்`,
      bodyEn: `For your birth star, ${TARA_AVOID_EN[main.taraNumber]}`,
      bodyTa: `உங்கள் ஜென்ம நட்சத்திரத்துக்கு, ${TARA_AVOID_TA[main.taraNumber]}`,
      windowsEn: w.en,
      windowsTa: w.ta,
    });
  }

  // 3. A very favourable Tara.
  if (greatHours >= 3) {
    const main = [...greatSegs].sort((a, b) => hours(b) - hours(a))[0];
    const w = win(greatSegs, (s) => [`${TARA_EN[s.taraNumber]} Tara`, `${TARA_TA[s.taraNumber]} தாரை`]);
    return out({
      level: 'good',
      titleEn: `Today is ${TARA_EN[main.taraNumber]} Tara (very favourable)`,
      titleTa: `இன்று ${TARA_TA[main.taraNumber]} தாரை (மிகவும் சாதகம்)`,
      bodyEn: `For your birth star: ${TARA_GOOD_EN[main.taraNumber]}`,
      bodyTa: `உங்கள் ஜென்ம நட்சத்திரத்துக்கு: ${TARA_GOOD_TA[main.taraNumber]}`,
      windowsEn: w.en,
      windowsTa: w.ta,
    });
  }

  return out({});
}
