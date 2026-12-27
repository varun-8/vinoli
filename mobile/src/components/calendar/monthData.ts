import { computeTamilFestivals } from '../../vedic/dayDetails';
import { getTamilCalendarExtras } from '../../vedic/panchangam';
import type { MonthCell } from './meta';

const pad = (value: number) => String(value).padStart(2, '0');

export const FIRST_CALENDAR_YEAR = 1900;
export const LAST_CALENDAR_YEAR = 2099;

type CalendarLocation = { lat: number; lng: number; timezone: string };
type Cell = Omit<MonthCell, 'chandraAlert'> & { chandraRasi: number; tamilMonthEn: string };
type Cells = (Cell | null)[];
const monthCache = new Map<string, Cells>();
const keyFor = (year: number, month: number, { lat, lng, timezone }: CalendarLocation) => JSON.stringify([year, month, lat, lng, timezone]);

/** Civil dates can paint immediately, independently of the slower lunar calculations. */
export function calendarMonthSkeleton(year: number, month: number): Cells {
  const start = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return [
    ...Array.from({ length: start }, () => null),
    ...Array.from({ length: count }, (_, i) => ({
      day: i + 1, dateStr: String(year) + '-' + pad(month + 1) + '-' + pad(i + 1),
      tamilDay: 0, tamilMonthTa: '', tamilMonthEn: '', tamilYearTa: '', tamilYearEn: '', chandraRasi: -1,
    })),
  ];
}

export function cachedCalendarMonth(year: number, month: number, location: CalendarLocation): Cells | undefined {
  const key = keyFor(year, month, location);
  const hit = monthCache.get(key);
  if (hit) {
    monthCache.delete(key);
    monthCache.set(key, hit);
  }
  return hit;
}

function fillCell(cell: Cell, { lat, lng, timezone }: CalendarLocation): Cell {
  const extras = getTamilCalendarExtras(cell.dateStr, lat, lng, timezone);
  const festivals = computeTamilFestivals(cell.dateStr, lat, lng, timezone, extras);
  return {
    ...cell, tamilDay: extras.tamilDay, tamilMonthTa: extras.tamilMonthTa, tamilMonthEn: extras.tamilMonthEn,
    tamilYearTa: extras.tamilYearTa, tamilYearEn: extras.tamilYearEn, chandraRasi: extras.chandrashtamamRasiIdx,
    vratamType: extras.vratamType, vratamTypes: extras.vratamTypes, festival: festivals.length > 0, festivalNames: festivals,
  };
}

/** Build a cold month in timed slices, so gestures and navigation can get JS time too. */
export function scheduleCalendarMonth(
  year: number, month: number, location: CalendarLocation, onReady: (value: Cells) => void,
): () => void {
  const hit = cachedCalendarMonth(year, month, location);
  if (hit) {
    onReady(hit);
    return () => undefined;
  }
  const grid = calendarMonthSkeleton(year, month);
  let index = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    const start = Date.now();
    do {
      const cell = grid[index];
      if (cell) {
        try { grid[index] = fillCell(cell, location); } catch { /* A failed astronomy day still shows its civil date. */ }
      }
      index++;
    } while (index < grid.length && Date.now() - start < 8);
    if (index < grid.length) {
      timer = setTimeout(run, 1);
      return;
    }
    monthCache.set(keyFor(year, month, location), grid);
    if (monthCache.size > 8) {
      const oldest = monthCache.keys().next().value;
      if (oldest !== undefined) monthCache.delete(oldest);
    }
    onReady(grid);
  };
  timer = setTimeout(run, 24);
  return () => { if (timer !== undefined) clearTimeout(timer); };
}
