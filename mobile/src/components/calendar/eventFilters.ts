import type { Holiday } from '../../services/holidays';
import type { MonthCell, VratamType } from './meta';

export const EVENT_FILTERS = [
  'muhurtham', 'chandrashtamam', 'festival', 'holiday', 'pradosham', 'ekadashi', 'shashthi', 'chaturthi', 'purnima', 'amavasya',
] as const;

export type EventFilter = typeof EVENT_FILTERS[number];
export const FILTER_STORAGE_KEY = 'vinnoli_calendar_event_filters';

export function readEventFilters(raw: string | null): EventFilter[] {
  if (!raw) return [...EVENT_FILTERS];
  try {
    const saved: unknown = JSON.parse(raw);
    if (Array.isArray(saved)) return EVENT_FILTERS.filter(filter => saved.includes(filter));
  } catch { /* Use defaults when preferences are unreadable. */ }
  return [...EVENT_FILTERS];
}

export function filterCalendarEvents(cells: (MonthCell | null)[], holidays: Record<string, Holiday[]>, filters: EventFilter[]) {
  const enabled = new Set<string>(filters);
  return {
    cells: cells.map(cell => {
      if (!cell) return null;
      const vratamTypes = (cell.vratamTypes ?? (cell.vratamType ? [cell.vratamType as VratamType] : []))
        .filter(type => enabled.has(type));
      return {
        ...cell,
        chandraAlert: enabled.has('chandrashtamam') && cell.chandraAlert,
        festival: enabled.has('festival') && cell.festival,
        festivalNames: enabled.has('festival') ? cell.festivalNames : undefined,
        vratamTypes,
        vratamType: vratamTypes[0],
      };
    }),
    holidays: Object.fromEntries(Object.entries(holidays).map(([date, events]) => [
      date, events.filter(event => enabled.has(event.kind === 'public' ? 'holiday' : 'festival')),
    ])),
  };
}
