import type { Holiday } from '../../services/holidays';
import type { CalIconName } from './CalIcon';
import type { VratamType } from './meta';

const FESTIVAL_KEYS = [/pongal/i, /diwali|deepavali/i, /ganesh|vinayag|vinayak/i, /navratri|navaratri/i, /dussehra|vijayadashami|vijaya/i, /shivaratri/i, /puthandu|tamil new year/i, /thai poo?sam/i, /ayutha poo?ja/i, /krishna jayanthi|krishna jayanti|janmashtami/i];
export const sameFestival = (a: string, b: string) => FESTIVAL_KEYS.some((key) => key.test(a) && key.test(b));

type AgendaCell = { dateStr: string; day: number; festivalNames?: { ta: string; en: string }[]; vratamType?: string };
type AgendaRow = { date: string; day: number; titles: string[]; icon: CalIconName };

/** Group all observances on one date, not only the highest-priority grid marker. */
export function calendarAgenda(cells: (AgendaCell | null)[], holidayMap: Record<string, Holiday[]>, lang: 'ta' | 'en',
  fromDate: string | null, observance: (type: VratamType) => { label: string; icon: CalIconName }): AgendaRow[] {
  const rows: AgendaRow[] = [];
  for (const cell of cells) {
    if (!cell || (fromDate && cell.dateStr < fromDate)) continue;
    const holidays = holidayMap[cell.dateStr] ?? [];
    const festivals = (cell.festivalNames ?? []).filter((f) => !holidays.some((h) => sameFestival(h.name, f.en)));
    const vratam = cell.vratamType ? observance(cell.vratamType as VratamType) : null;
    const titles = [...new Set([
      ...holidays.map((h) => lang === 'ta' ? h.nameTa ?? h.name : h.name),
      ...festivals.map((f) => lang === 'ta' ? f.ta : f.en),
      ...(vratam ? [vratam.label] : []),
    ])];
    if (!titles.length) continue;
    rows.push({ date: cell.dateStr, day: cell.day, titles,
      icon: holidays.some((h) => h.kind === 'public') ? 'holiday' : holidays.length || festivals.length ? 'festival' : vratam?.icon ?? 'festival' });
  }
  return rows;
}
