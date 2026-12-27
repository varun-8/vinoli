import { GRAHAS, NAKSHATRAS, PlanetId, VIMSHOTTARI_ORDER, VIMSHOTTARI_YEARS } from './constants';
import { nakshatraAtLongitude } from './zodiacSegments';

export interface DashaPeriod {
  lord: PlanetId;
  lordEn: string;
  lordTa: string;
  startIso: string;
  endIso: string;
  startYear: number;
  endYear: number;
  durationYears: number;
  subPeriods?: DashaPeriod[];
}

export interface VimshottariResult {
  birthNakshatraIndex: number;
  balanceYears: number;
  mahadashas: DashaPeriod[];
  currentMahadasha: DashaPeriod;
  currentBhukti: DashaPeriod;
  currentAntaram: DashaPeriod;
}

const MS_PER_YEAR = 365.2425 * 86400 * 1000;

function addYears(date: Date, years: number): Date {
  return new Date(date.getTime() + years * MS_PER_YEAR);
}

function buildSubPeriods(
  mahaLord: PlanetId,
  start: Date,
  finish: Date,
  depth: number
): DashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.indexOf(mahaLord);
  const periods: DashaPeriod[] = [];
  let cursor = new Date(start.getTime());
  const span = finish.getTime() - start.getTime();
  let elapsedWeight = 0;

  for (let i = 0; i < 9; i++) {
    const subLord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    elapsedWeight += VIMSHOTTARI_YEARS[subLord];
    const end = i === 8 ? finish : new Date(start.getTime() + Math.round(span * elapsedWeight / 120));
    const period: DashaPeriod = {
      lord: subLord,
      lordEn: GRAHAS[subLord].en,
      lordTa: GRAHAS[subLord].ta,
      startIso: cursor.toISOString(),
      endIso: end.toISOString(),
      startYear: cursor.getUTCFullYear() + cursor.getUTCMonth() / 12,
      endYear: end.getUTCFullYear() + end.getUTCMonth() / 12,
      durationYears: Number(((end.getTime() - cursor.getTime()) / MS_PER_YEAR).toFixed(2)),
    };
    if (depth > 1) {
      period.subPeriods = buildSubPeriods(subLord, cursor, end, depth - 1);
    }
    periods.push(period);
    cursor = end;
  }
  return periods;
}

/** Clip every level, not only the parent period, to the actual chart lifetime. */
function clipPeriods(periods: DashaPeriod[], earliest: Date, latest: Date): DashaPeriod[] {
  return periods.flatMap((p) => {
    const start = new Date(Math.max(Date.parse(p.startIso), earliest.getTime()));
    const end = new Date(Math.min(Date.parse(p.endIso), latest.getTime()));
    if (start >= end) return [];
    return [{
      ...p,
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      startYear: start.getUTCFullYear() + start.getUTCMonth() / 12,
      endYear: end.getUTCFullYear() + end.getUTCMonth() / 12,
      durationYears: Number(((end.getTime() - start.getTime()) / MS_PER_YEAR).toFixed(2)),
      ...(p.subPeriods ? { subPeriods: clipPeriods(p.subPeriods, start, end) } : {}),
    }];
  });
}

/** [start, end): at the transition the incoming period is current. */
function periodAt(periods: DashaPeriod[], date: Date): DashaPeriod {
  const at = date.getTime();
  return periods.find((p) => Date.parse(p.startIso) <= at && at < Date.parse(p.endIso))
    ?? (at >= Date.parse(periods[periods.length - 1].endIso) ? periods[periods.length - 1] : periods[0]);
}

export function computeVimshottariDasha(
  moonLongitude: number,
  birthDateUtc: Date,
  targetDate: Date = new Date()
): VimshottariResult {
  const { index: nakIndex, remaining: remainingFraction } = nakshatraAtLongitude(moonLongitude);

  const startLord = NAKSHATRAS[nakIndex].lord;
  const startLordIdx = VIMSHOTTARI_ORDER.indexOf(startLord);
  const firstFullYears = VIMSHOTTARI_YEARS[startLord];
  const balanceYears = firstFullYears * remainingFraction;

  // Start date of the theoretical birth Mahadasha (before birth)
  const elapsedYears = firstFullYears - balanceYears;
  let mahaCursor = addYears(birthDateUtc, -elapsedYears);

  const latest = addYears(birthDateUtc, 120);
  const mahadashas: DashaPeriod[] = [];
  for (let cycle = 0; cycle < 2; cycle++) {
    for (let i = 0; i < 9; i++) {
      const lord = VIMSHOTTARI_ORDER[(startLordIdx + i) % 9];
      const yrs = VIMSHOTTARI_YEARS[lord];
      const end = addYears(mahaCursor, yrs);
      // Only keep periods that end after birth and start within 120 years of birth
      if (end.getTime() > birthDateUtc.getTime() && mahaCursor < latest) {
        const clampedStart = mahaCursor.getTime() < birthDateUtc.getTime() ? birthDateUtc : mahaCursor;
        const clampedEnd = end > latest ? latest : end;
        // Clip both ends at every level, retaining the actual sub-period order.
        const bhuktis = clipPeriods(buildSubPeriods(lord, mahaCursor, end, 2), clampedStart, clampedEnd);
        mahadashas.push({
          lord,
          lordEn: GRAHAS[lord].en,
          lordTa: GRAHAS[lord].ta,
          startIso: clampedStart.toISOString(),
          endIso: clampedEnd.toISOString(),
          startYear: clampedStart.getUTCFullYear() + clampedStart.getUTCMonth() / 12,
          endYear: clampedEnd.getUTCFullYear() + clampedEnd.getUTCMonth() / 12,
          durationYears: Number(((clampedEnd.getTime() - clampedStart.getTime()) / MS_PER_YEAR).toFixed(2)),
          subPeriods: bhuktis,
        });
      }
      mahaCursor = end;
    }
  }

  return {
    birthNakshatraIndex: nakIndex,
    balanceYears: Number(balanceYears.toFixed(2)),
    mahadashas,
    ...vimshottariAt(mahadashas, targetDate),
  };
}

/** Reuse the computed timeline when rendering a reading for another snapshot. */
export function vimshottariAt(mahadashas: DashaPeriod[], targetDate: Date) {
  const currentMahadasha = periodAt(mahadashas, targetDate);
  const currentBhukti = periodAt(currentMahadasha.subPeriods!, targetDate);
  const currentAntaram = periodAt(currentBhukti.subPeriods!, targetDate);
  return { currentMahadasha, currentBhukti, currentAntaram };
}
