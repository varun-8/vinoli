import type { PanchangamResult } from './panchangam';

/** "06:30 pm" / "6:30 PM" / "18:30" -> 18.5 (hours since local midnight). */
export function toHours(s: string): number {
  const m = /(\d{1,2}):(\d{2})\s*([ap]m)?/i.exec(s);
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (/p/i.test(m[3] ?? '')) h += 12;
  else if (!m[3]) h = Number(m[1]);
  return h + Number(m[2]) / 60;
}

/** Hours since local midnight in a time zone (falls back to the device clock). */
export function nowHoursIn(tz: string, at: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(at);
    const [h, m] = parts.split(':').map(Number);
    return (h % 24) + m / 60;
  } catch {
    return at.getHours() + at.getMinutes() / 60;
  }
}

export type NowTone = 'good' | 'avoid' | 'neutral';

export interface TimeWindow {
  a: number;
  b: number;
  tone: NowTone;
  ta: string;
  en: string;
  /** Rahu Kalam, Yamagandam and Kuligai outrank Gowri slots. */
  major: boolean;
}

export interface NowStatus {
  tone: NowTone;
  ta: string;
  en: string;
  /** Minutes until the current window ends (null for an ordinary time). */
  leftMin: number | null;
  /** The next major window (Rahu Kalam, Yamagandam, Kuligai, Abhijit) or good Gowri slot still to come today. */
  next: { tone: NowTone; ta: string; en: string; inMin: number } | null;
}

const inside = (h: number, a: number, b: number) => (a <= b ? h >= a && h < b : h >= a || h < b);
const until = (h: number, b: number) => Math.round((((b - h) % 24) + 24) % 24 * 60);

/** Every timed window of the day: the three inauspicious periods, Abhijit and the Gowri slots (day and night). */
export function dayWindows(p: PanchangamResult, nightOf: PanchangamResult = p): TimeWindow[] {
  const w = (x: { start: string; end: string }) => ({ a: toHours(x.start), b: toHours(x.end) });
  return [
    { ...w(p.rahuKalam), tone: 'avoid', ta: 'ராகு காலம்', en: 'Rahu Kalam', major: true },
    { ...w(p.yamagandam), tone: 'avoid', ta: 'எமகண்டம்', en: 'Yamagandam', major: true },
    { ...w(p.kuligai), tone: 'avoid', ta: 'குளிகை', en: 'Kuligai', major: true },
    { ...w(p.abhijit), tone: 'good', ta: 'அபிஜித் முகூர்த்தம்', en: 'Abhijit muhurtham', major: true },
    ...[...p.gowriNallaNeram, ...nightOf.gowriNight].map(
      (s): TimeWindow => ({
        a: toHours(s.startTime),
        b: toHours(s.endTime),
        tone: s.quality === 'good' ? 'good' : 'avoid',
        ta: `கௌரி ${s.nameTa}`,
        en: `Gowri ${s.nameEn}`,
        major: false,
      })
    ),
  ];
}

/**
 * What the time is like right now: a running inauspicious period wins, then Abhijit, then the Gowri slot.
 * Also says how long the current window lasts and which notable window comes next today.
 * Before sunrise the night Gowri slots belong to the previous day, so pass that day as `prev`.
 */
export function nowStatus(p: PanchangamResult, h: number, prev?: PanchangamResult): NowStatus {
  const all = dayWindows(p, prev && h < toHours(p.sunrise) ? prev : p);
  const cur =
    all.find((w) => w.major && w.tone === 'avoid' && inside(h, w.a, w.b)) ??
    all.find((w) => w.major && inside(h, w.a, w.b)) ??
    all.find((w) => inside(h, w.a, w.b));
  // The next window worth knowing about: a major one, or a good Gowri slot when the present is bad.
  const upcoming = all
    .filter((w) => w !== cur && w.a > h && (w.major || (w.tone === 'good' && cur?.tone !== 'good')))
    .sort((x, y) => x.a - y.a)[0];
  const next = upcoming ? { tone: upcoming.tone, ta: upcoming.ta, en: upcoming.en, inMin: Math.round((upcoming.a - h) * 60) } : null;
  if (!cur) return { tone: 'neutral', ta: 'சாதாரண நேரம்', en: 'An ordinary time', leftMin: null, next };
  return { tone: cur.tone, ta: cur.ta, en: cur.en, leftMin: until(h, cur.b), next };
}

/** 95 -> "1h 35m", 40 -> "40m" (Tamil: "1 ம 35 நி"). */
export function fmtSpan(min: number, lang: 'ta' | 'en'): string {
  const hh = Math.floor(min / 60);
  const mm = min % 60;
  if (lang === 'ta') return hh ? `${hh} ம${mm ? ` ${mm} நி` : ''}` : `${mm} நி`;
  return hh ? `${hh}h${mm ? ` ${mm}m` : ''}` : `${mm}m`;
}

/** One line for the present window and one for what comes next, in the chosen language. */
export function describeNow(st: NowStatus, lang: 'ta' | 'en'): { main: string; next: string | null } {
  const name = lang === 'ta' ? st.ta : st.en;
  const main =
    st.leftMin == null
      ? name
      : lang === 'ta'
        ? `${name} · இன்னும் ${fmtSpan(st.leftMin, 'ta')}`
        : `${name} · ${fmtSpan(st.leftMin, 'en')} left`;
  const next = st.next
    ? lang === 'ta'
      ? `அடுத்து: ${st.next.ta} · ${fmtSpan(st.next.inMin, 'ta')}ல்`
      : `Next: ${st.next.en} in ${fmtSpan(st.next.inMin, 'en')}`
    : null;
  return { main, next };
}
