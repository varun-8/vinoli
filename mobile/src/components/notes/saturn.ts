import { getSiderealPlanetPosition } from '../../vedic/ephemeris';
import type { AyanamsaType } from '../../vedic/constants';

const DAY = 86400000;

export type SatKind = 'sade' | 'ardha' | 'kandaka' | 'ashtama' | 'good' | 'mixed';

export interface SatSegment {
  /** sidereal sign Saturn occupies (0 = Mesha … 11 = Meena) */
  sign: number;
  start: Date;
  end: Date;
}

export interface SaturnNow {
  sign: number;
  degInSign: number;
  retrograde: boolean;
  seg: SatSegment;
  segments: SatSegment[];
}

const signAt = (d: Date, ay: AyanamsaType) => Math.floor(getSiderealPlanetPosition('Sa', d, ay).longitude / 30) % 12;

/** Binary-search the moment Saturn crosses from `from` sign to `to` sign between a and b. */
function refine(a: Date, b: Date, from: number, ay: AyanamsaType): Date {
  let lo = a.getTime();
  let hi = b.getTime();
  for (let i = 0; i < 14 && hi - lo > 3600000 * 6; i++) {
    const mid = Math.floor((lo + hi) / 2);
    if (signAt(new Date(mid), ay) === from) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

/**
 * Saturn's sign-by-sign path from 8 years ago to 32 years ahead (Thirukanitha / drik, true positions).
 * A brief back-step into the previous sign while retrograde is merged so each sign reads as one stay.
 */
export function saturnPath(now: Date, ay: AyanamsaType): SaturnNow {
  const from = now.getTime() - 8 * 365.25 * DAY;
  const to = now.getTime() + 32 * 365.25 * DAY;
  const step = 7 * DAY;

  // raw runs of equal sign
  const runs: { sign: number; start: number; end: number }[] = [];
  let prev = signAt(new Date(from), ay);
  runs.push({ sign: prev, start: from, end: from });
  for (let tms = from + step; tms <= to; tms += step) {
    const s = signAt(new Date(tms), ay);
    if (s !== prev) {
      const edge = refine(new Date(tms - step), new Date(tms), prev, ay).getTime();
      runs[runs.length - 1].end = edge;
      runs.push({ sign: s, start: edge, end: edge });
      prev = s;
    } else {
      runs[runs.length - 1].end = tms;
    }
  }
  runs[runs.length - 1].end = to;

  // merge a short run (< 200 days) sandwiched between two runs of the same sign
  const merged: typeof runs = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    const beforeLast = merged[merged.length - 2];
    if (last && beforeLast && last.end - last.start < 200 * DAY && beforeLast.sign === r.sign) {
      merged.pop();
      beforeLast.end = r.end;
    } else if (last && last.sign === r.sign) {
      last.end = r.end;
    } else {
      merged.push({ ...r });
    }
  }

  const segments: SatSegment[] = merged.map((r) => ({ sign: r.sign, start: new Date(r.start), end: new Date(r.end) }));
  const nowMs = now.getTime();
  const seg = segments.find((s) => s.start.getTime() <= nowMs && nowMs < s.end.getTime()) ?? segments[0];
  const pos = getSiderealPlanetPosition('Sa', now, ay);
  return { sign: seg.sign, degInSign: pos.longitude % 30, retrograde: pos.retrograde, seg, segments };
}

export const houseFromMoon = (satSign: number, moonSign: number) => ((satSign - moonSign + 12) % 12) + 1;

export function kindOf(house: number): SatKind {
  if (house === 12 || house === 1 || house === 2) return 'sade';
  if (house === 4) return 'ardha';
  if (house === 7 || house === 10) return 'kandaka';
  if (house === 8) return 'ashtama';
  if (house === 3 || house === 6 || house === 11) return 'good';
  return 'mixed';
}

export interface Span {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

export function spanBetween(from: Date, to: Date): Span {
  const totalDays = Math.max(0, Math.round((to.getTime() - from.getTime()) / DAY));
  const years = Math.floor(totalDays / 365.25);
  const rem = totalDays - years * 365.25;
  const months = Math.floor(rem / 30.44);
  const days = Math.max(0, Math.round(rem - months * 30.44));
  return { years, months, days, totalDays };
}

/** When the user's whole Sade Sati (12th–1st–2nd) began and ends, if the current phase belongs to one. */
export function sadeSatiSpan(segments: SatSegment[], moonSign: number, curIdx: number): { start: Date | null; end: Date | null } | null {
  const h = houseFromMoon(segments[curIdx].sign, moonSign);
  if (h !== 12 && h !== 1 && h !== 2) return null;
  let a = curIdx;
  while (a > 0 && kindOf(houseFromMoon(segments[a - 1].sign, moonSign)) === 'sade') a--;
  let b = curIdx;
  while (b < segments.length - 1 && kindOf(houseFromMoon(segments[b + 1].sign, moonSign)) === 'sade') b++;
  // the first/last tracked segments may be cut by the search window
  const startKnown = a > 0;
  const endKnown = b < segments.length - 1;
  return { start: startKnown ? segments[a].start : null, end: endKnown ? segments[b].end : null };
}
