import { computePanchangam } from './panchangam';
import { getSunriseSunset, localDateOf } from './ephemeris';
import type { FullChartResult } from './chart';

/**
 * Pancha Pakshi Shastra (Tamil five-bird timing).
 *
 * SOURCES AND LIMITS: the nakshatra → bird table is the one two independent sources agree on (all 27 rows).
 * The weekday timing tables are transcribed from the VedAstro "mirror tables" and checked by this module:
 * in every yama the five birds must hold the five different states; a table that fails that check (a transcription
 * fault in the source) is NOT used and the day reports `available: false` instead of guessing. Published sources
 * disagree on ruling days and sub-period lengths, so treat the output as guidance and confirm with a practitioner.
 */

export type PakshiBird = 'vulture' | 'owl' | 'crow' | 'cock' | 'peacock';
export type PakshiState = 'ruling' | 'eating' | 'walking' | 'sleeping' | 'dying';
export type Paksha = 'shukla' | 'krishna';

export const BIRDS: PakshiBird[] = ['vulture', 'owl', 'crow', 'cock', 'peacock'];
export const BIRD_INFO: Record<PakshiBird, { en: string; ta: string; emoji: string }> = {
  vulture: { en: 'Vulture', ta: 'வல்லூறு', emoji: '🦅' },
  owl: { en: 'Owl', ta: 'ஆந்தை', emoji: '🦉' },
  crow: { en: 'Crow', ta: 'காகம்', emoji: '🐦‍⬛' },
  cock: { en: 'Cock', ta: 'கோழி', emoji: '🐓' },
  peacock: { en: 'Peacock', ta: 'மயில்', emoji: '🦚' },
};
export const STATE_INFO: Record<PakshiState, { en: string; ta: string; rank: number }> = {
  ruling: { en: 'Ruling', ta: 'அரசு', rank: 4 },
  eating: { en: 'Eating', ta: 'ஊண்', rank: 3 },
  walking: { en: 'Walking', ta: 'நடை', rank: 2 },
  sleeping: { en: 'Sleeping', ta: 'உறக்கம்', rank: 1 },
  dying: { en: 'Dying', ta: 'சாவு', rank: 0 },
};

/** Birth star (0 = Ashwini … 26 = Revati) → [Shukla bird, Krishna bird]. */
const STAR_BIRD: [PakshiBird, PakshiBird][] = [
  ...Array.from({ length: 5 }, () => ['vulture', 'peacock'] as [PakshiBird, PakshiBird]), // Ashwini–Mrigashira
  ...Array.from({ length: 6 }, () => ['owl', 'cock'] as [PakshiBird, PakshiBird]), // Ardra–Purva Phalguni
  ...Array.from({ length: 5 }, () => ['crow', 'crow'] as [PakshiBird, PakshiBird]), // Uttara Phalguni–Vishakha
  ...Array.from({ length: 5 }, () => ['cock', 'owl'] as [PakshiBird, PakshiBird]), // Anuradha–Uttara Ashadha
  ...Array.from({ length: 6 }, () => ['peacock', 'vulture'] as [PakshiBird, PakshiBird]), // Shravana–Revati
];

export function janmaPakshi(nakshatraIndex: number, paksha: Paksha): PakshiBird {
  return STAR_BIRD[((nakshatraIndex % 27) + 27) % 27][paksha === 'shukla' ? 0 : 1];
}

/** Paksha at the moment of birth, from the Moon–Sun elongation of the chart. */
export function birthPaksha(chart: FullChartResult): Paksha {
  const sun = chart.placements.find((p) => p.id === 'Su')?.longitude ?? 0;
  const moon = chart.placements.find((p) => p.id === 'Mo')?.longitude ?? 0;
  return (((moon - sun) % 360) + 360) % 360 < 180 ? 'shukla' : 'krishna';
}

// ---------- Day tables: R ruling, E eating, W walking, S sleeping, D dying ----------
type Row = string; // 10 letters: five day yamas then five night yamas
type Group = { days: number[]; rows: Record<PakshiBird, Row> };
const mk = (v: Row, o: Row, c: Row, k: Row, p: Row): Record<PakshiBird, Row> => ({ vulture: v, owl: o, crow: c, cock: k, peacock: p });

const BRIGHT: Group[] = [
  { days: [0, 2], rows: mk('EWRSDDRSEW', 'RDEWSSEWDR', 'WSDREEWRSD', 'DRSEWWSDRE', 'SEWDRRDEWS') },
  { days: [1, 3, 6], rows: mk('DRSEWWSDRE', 'EWRSDDRSEW', 'SEWDRRDEWS', 'WSDREEWRSD', 'RDEWSSEWDR') },
  { days: [4], rows: mk('SEWDRRDEWS', 'WSDREEWRSD', 'EWRSDDRSEW', 'RDEWSSEWDR', 'DRSEWWSDRE') },
  { days: [5], rows: mk('WSDREEWRSD', 'DRSEWWSDRE', 'RDEWSSEWDR', 'EWRSDDRSEW', 'SEWDRRDEWS') },
];
const DARK: Group[] = [
  { days: [0, 2], rows: mk('WREDSSWDER', 'DSRWEEDWRS', 'EDSRWWRESD', 'REWSDDSRDE', 'SWDERRESWW') },
  { days: [1, 6], rows: mk('SWDERRESWD', 'EDWRSSWDER', 'WRESDDSRDE', 'DSRWEERWSW', 'RESDWWDERS') },
  { days: [3], rows: mk('DSWREERSDW', 'REDSWWDERS', 'SWREDDEWSR', 'ERSDWRSDWE', 'WDEWRSWRED') },
  { days: [4], rows: mk('RESWDDWRES', 'SWEDRRESWD', 'DRWESSDERW', 'WDRSEERWDR', 'ESDRWWSDSE') },
  { days: [5], rows: mk('EDRSWWSDRE', 'WRSEDDERSW', 'RSDWEEWSDR', 'SEWDRRDEWS', 'DWERSSRWED') },
];

const LETTER: Record<string, PakshiState> = { R: 'ruling', E: 'eating', W: 'walking', S: 'sleeping', D: 'dying' };

/**
 * A half-day is trusted only if it is a Latin square: in every yama the five birds hold five different states,
 * and every bird passes through all five states. Any transcription fault breaks this.
 */
function halfValid(g: Group, from: number): boolean {
  for (let y = 0; y < 5; y++) {
    const seen = new Set(BIRDS.map((b) => g.rows[b][from + y]));
    if (seen.size !== 5 || [...seen].some((c) => !LETTER[c])) return false;
  }
  for (const b of BIRDS) if (new Set(g.rows[b].slice(from, from + 5)).size !== 5) return false;
  return true;
}

function lookup(paksha: Paksha, weekday: number, bird: PakshiBird, night: boolean, yama: number): PakshiState | null {
  const g = (paksha === 'shukla' ? BRIGHT : DARK).find((x) => x.days.includes(weekday));
  if (!g || !halfValid(g, night ? 5 : 0)) return null;
  return LETTER[g.rows[bird][(night ? 5 : 0) + yama]];
}

/** Which half-days of the tables passed the self-check (for the verify script). */
export function tableCoverage() {
  const out: { paksha: Paksha; days: number[]; day: boolean; night: boolean }[] = [];
  (['shukla', 'krishna'] as const).forEach((p) => (p === 'shukla' ? BRIGHT : DARK).forEach((g) => out.push({ paksha: p, days: g.days, day: halfValid(g, 0), night: halfValid(g, 5) })));
  return out;
}

// ---------- Timeline ----------
const CYCLE: PakshiState[] = ['ruling', 'eating', 'walking', 'sleeping', 'dying'];
/** Classical sub-period shares of a yama (5:4:3:2:1 → 48, 38.4, 28.8, 19.2, 9.6 min of a 144-min yama). */
const WEIGHT: Record<PakshiState, number> = { ruling: 5, eating: 4, walking: 3, sleeping: 2, dying: 1 };

export interface PakshiSegment {
  start: number; // epoch ms
  end: number;
  main: PakshiState; // the yama's state
  sub: PakshiState; // the sub-period's state (what the bird is doing right now)
  yama: number; // 0..9 (0–4 day, 5–9 night)
  night: boolean;
}

export type PakshiTimeline =
  | { available: false; reason: 'table'; paksha: Paksha; weekday: number }
  | {
      available: true;
      paksha: Paksha;
      weekday: number;
      sunrise: number;
      sunset: number;
      nextSunrise: number;
      segments: PakshiSegment[];
      /** A half-day whose source table failed the self-check is left out rather than guessed. */
      missing: { day: boolean; night: boolean };
    };

const addDays = (dateStr: string, n: number) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')}`;
};

/** The Pancha Pakshi day runs sunrise → next sunrise, so the small hours still belong to the previous day. */
export function computePakshiTimeline(bird: PakshiBird, now: Date, lat: number, lng: number, timezone: string): PakshiTimeline {
  let dateStr = localDateOf(now, timezone);
  let sun = getSunriseSunset(dateStr, lat, lng, timezone);
  if (now.getTime() < sun.sunrise.getTime()) {
    dateStr = addDays(dateStr, -1);
    sun = getSunriseSunset(dateStr, lat, lng, timezone);
  }
  const next = getSunriseSunset(addDays(dateStr, 1), lat, lng, timezone);
  const [y, m, d] = dateStr.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const paksha: Paksha = computePanchangam(dateStr, lat, lng, timezone).tithi.pakshaEn.startsWith('Shukla') ? 'shukla' : 'krishna';

  const segments: PakshiSegment[] = [];
  const missing = { day: false, night: false };
  for (const night of [false, true]) {
    if (lookup(paksha, weekday, bird, night, 0) === null) {
      missing[night ? 'night' : 'day'] = true;
      continue;
    }
    const a = night ? sun.sunset.getTime() : sun.sunrise.getTime();
    const b = night ? next.sunrise.getTime() : sun.sunset.getTime();
    const yamaLen = (b - a) / 5;
    for (let y5 = 0; y5 < 5; y5++) {
      const main = lookup(paksha, weekday, bird, night, y5) as PakshiState;
      let t = a + y5 * yamaLen;
      const first = CYCLE.indexOf(main);
      for (let k = 0; k < 5; k++) {
        const sub = CYCLE[(first + k) % 5];
        const len = (yamaLen * WEIGHT[sub]) / 15;
        segments.push({ start: t, end: t + len, main, sub, yama: (night ? 5 : 0) + y5, night });
        t += len;
      }
    }
  }
  if (missing.day && missing.night) return { available: false, reason: 'table', paksha, weekday };
  return { available: true, paksha, weekday, sunrise: sun.sunrise.getTime(), sunset: sun.sunset.getTime(), nextSunrise: next.sunrise.getTime(), segments, missing };
}

export function currentSegment(tl: PakshiTimeline, nowMs: number): PakshiSegment | null {
  if (!tl.available) return null;
  return tl.segments.find((s) => nowMs >= s.start && nowMs < s.end) ?? null;
}

const good = (s: PakshiSegment) => (s.sub === 'ruling' || s.sub === 'eating') && STATE_INFO[s.main].rank >= 2;

/** The next stretch (now or later) where both the yama and the sub-period favour action; adjacent good sub-periods are merged. */
export function bestWindow(tl: PakshiTimeline, nowMs: number): { start: number; end: number; main: PakshiState; sub: PakshiState } | null {
  if (!tl.available) return null;
  const i = tl.segments.findIndex((s) => s.end > nowMs && good(s));
  if (i < 0) return null;
  let j = i;
  while (j + 1 < tl.segments.length && good(tl.segments[j + 1]) && tl.segments[j + 1].start <= tl.segments[j].end + 1) j++;
  const s = tl.segments[i];
  return { start: Math.max(s.start, nowMs), end: tl.segments[j].end, main: s.main, sub: s.sub };
}

/** The next period to avoid for important starts (bird dying), if it is still ahead. */
export function nextAvoid(tl: PakshiTimeline, nowMs: number): { start: number; end: number } | null {
  if (!tl.available) return null;
  const s = tl.segments.find((x) => x.end > nowMs && (x.sub === 'dying' || x.main === 'dying'));
  return s ? { start: Math.max(s.start, nowMs), end: s.end } : null;
}
