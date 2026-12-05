import type { DashaPeriod, VimshottariResult } from './dasha';

/** The Mahadasha and Bhukti running on a given date (null when outside the computed span). */
export function periodAt(d: VimshottariResult, dateStr: string): { maha: DashaPeriod; bhukti: DashaPeriod | null } | null {
  const ms = Date.parse(`${dateStr}T12:00:00Z`);
  if (!Number.isFinite(ms)) return null;
  const maha = d.mahadashas.find((m) => ms >= Date.parse(m.startIso) && ms < Date.parse(m.endIso));
  if (!maha) return null;
  const bhukti = (maha.subPeriods ?? []).find((b) => ms >= Date.parse(b.startIso) && ms < Date.parse(b.endIso)) ?? null;
  return { maha, bhukti };
}
