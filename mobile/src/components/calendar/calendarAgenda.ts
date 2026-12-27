import type { Holiday } from '../../services/holidays';
import type { CalIconName } from './CalIcon';
import type { VratamType } from './meta';

const FESTIVAL_KEYS = [/pongal/i, /diwali|deepavali/i, /ganesh|vinayag|vinayak/i, /navratri|navaratri/i, /dussehra|vijayadashami|vijaya/i, /shivaratri/i, /puthandu|tamil new year/i, /thai poo?sam/i, /ayutha poo?ja/i, /krishna jayanthi|krishna jayanti|janmashtami/i];
export const sameFestival = (a: string, b: string) => FESTIVAL_KEYS.some((key) => key.test(a) && key.test(b));

type AgendaCell = { dateStr: string; day: number; festivalNames?: { ta: string; en: string }[]; vratamType?: string; vratamTypes?: VratamType[]; chandraAlert?: boolean };
type AgendaRow = { date: string; day: number; titles: string[]; icon: CalIconName };

/** Group all observances on one date, not only the highest-priority grid marker. */
export function calendarAgenda(cells: (AgendaCell | null)[], holidayMap: Record<string, Holiday[]>, lang: 'ta' | 'en',
  fromDate: string | null, observance: (type: VratamType) => { label: string; icon: CalIconName }, muhurtham?: ReadonlySet<string>): AgendaRow[] {
  const rows: AgendaRow[] = [];
  for (const cell of cells) {
    if (!cell || (fromDate && cell.dateStr < fromDate)) continue;
    const holidays = holidayMap[cell.dateStr] ?? [];
    const festivals = (cell.festivalNames ?? []).filter((f) => !holidays.some((h) => sameFestival(h.name, f.en)));
    const vratams = (cell.vratamTypes ?? (cell.vratamType ? [cell.vratamType as VratamType] : [])).map(observance);
    const wedding = muhurtham?.has(cell.dateStr);
    const titles = [...new Set([
      ...holidays.map((h) => lang === 'ta' ? h.nameTa ?? h.name : h.name),
      ...festivals.map((f) => lang === 'ta' ? f.ta : f.en),
      ...vratams.map(vratam => vratam.label),
      ...(cell.chandraAlert ? [lang === 'ta' ? 'சந்திராஷ்டமம்' : 'Chandrashtamam'] : []),
      ...(wedding ? [lang === 'ta' ? 'பொது திருமண முகூர்த்தம்' : 'General wedding Muhurtham'] : []),
    ])];
    if (!titles.length) continue;
    rows.push({ date: cell.dateStr, day: cell.day, titles,
      icon: holidays.some((h) => h.kind === 'public') ? 'holiday'
        : holidays.length || festivals.length ? 'festival' : vratams[0]?.icon ?? (cell.chandraAlert ? 'caution' : 'muhurtham') });
  }
  return rows;
}
