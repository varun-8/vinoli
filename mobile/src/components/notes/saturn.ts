import { getSiderealPlanetPosition } from '../../vedic/ephemeris';
import type { AyanamsaType } from '../../vedic/constants';

const DAY = 86400000;

export type SatKind = 'sade' | 'ardha' | 'kandaka' | 'ashtama' | 'good' | 'mixed';

export interface SatSegment {
  /** sidereal sign Saturn occupies (0 = Mesha … 11 = Meena) */
  sign: number;
  /** first entry into the sign — the date a panchangam lists as the Sani Peyarchi */
  start: Date;
  /** first entry into the next sign */
  end: Date;
  /** retrograde step-backs: between from and to Saturn is physically back in the previous sign */
  dips: { from: Date; to: Date }[];
}

export interface SaturnNow {
  sign: number;
  degInSign: number;
  retrograde: boolean;
  seg: SatSegment;
  segments: SatSegment[];
  /** true while retrograde has carried Saturn back into the previous sign */
  inDip: { from: Date; to: Date } | null;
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

  // Build "first ingress" segments (panchangam convention). A short step back into the previous sign
  // (retrograde) is recorded as a dip on the later sign instead of splitting the timeline.
  type Work = { sign: number; start: number; end: number; dips: { from: number; to: number }[] };
  const work: Work[] = [];
  let pending: { from: number; to: number } | null = null;
  for (const r of runs) {
    const last = work[work.length - 1];
    if (!last) {
      work.push({ sign: r.sign, start: r.start, end: r.end, dips: [] });
    } else if (r.sign === last.sign) {
      if (pending) {
        pending.to = r.start;
        pending = null;
      }
      last.end = r.end;
    } else if (work.length >= 2 && r.sign === work[work.length - 2].sign && last.end - last.start < 200 * DAY && !pending) {
      pending = { from: r.start, to: r.end };
      last.dips.push(pending);
    } else {
      work.push({ sign: r.sign, start: r.start, end: r.end, dips: [] });
    }
  }

  const segments: SatSegment[] = work.map((w, i) => ({
    sign: w.sign,
    start: new Date(w.start),
    end: new Date(i < work.length - 1 ? work[i + 1].start : w.end),
    dips: w.dips.map((d) => ({ from: new Date(d.from), to: new Date(d.to) })),
  }));
  const nowMs = now.getTime();
  const seg = segments.find((s) => s.start.getTime() <= nowMs && nowMs < s.end.getTime()) ?? segments[0];
  const inDip = seg.dips.find((d) => d.from.getTime() <= nowMs && nowMs < d.to.getTime()) ?? null;
  const pos = getSiderealPlanetPosition('Sa', now, ay);
  return { sign: Math.floor(pos.longitude / 30) % 12, degInSign: pos.longitude % 30, retrograde: pos.retrograde, seg, segments, inDip };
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
