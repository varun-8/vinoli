import type { Holiday } from '../../services/holidays';

const NAMES = {
  newYear: ['New Year', 'ஆங்கிலப் புத்தாண்டு'],
  pongal: ['Pongal', 'பொங்கல்'],
  thiruvalluvar: ['Thiruvalluvar Day', 'திருவள்ளுவர் நாள்'],
  uzhavar: ['Uzhavar Thirunal', 'உழவர் திருநாள்'],
  republic: ['Republic Day', 'குடியரசு தினம்'],
  poosam: ['Thai Poosam', 'தைப்பூசம்'],
  ugadi: ['Telugu New Year', 'தெலுங்குப் புத்தாண்டு'],
  fitr: ['Eid al-Fitr', 'ரம்ஜான்'],
  mahavir: ['Mahavir Jayanti', 'மகாவீர் ஜெயந்தி'],
  goodFriday: ['Good Friday', 'புனித வெள்ளி'],
  tamilNewYear: ['Tamil New Year and Ambedkar Jayanti', 'தமிழ்ப் புத்தாண்டு, அம்பேத்கர் பிறந்த நாள்'],
  mayDay: ['May Day', 'தொழிலாளர் தினம்'],
  adha: ['Eid al-Adha', 'பக்ரீத்'],
  muharram: ['Muharram', 'முஹர்ரம்'],
  independence: ['Independence Day', 'சுதந்திர தினம்'],
  milad: ['Milad-un-Nabi', 'மிலாதுன் நபி'],
  krishna: ['Krishna Jayanti', 'கிருஷ்ண ஜெயந்தி'],
  vinayakar: ['Vinayakar Chaturthi', 'விநாயகர் சதுர்த்தி'],
  gandhi: ['Gandhi Jayanti', 'காந்தி ஜெயந்தி'],
  ayutha: ['Ayutha Pooja', 'ஆயுத பூஜை'],
  vijaya: ['Vijayadasami', 'விஜயதசமி'],
  deepavali: ['Deepavali', 'தீபாவளி'],
  christmas: ['Christmas', 'கிறிஸ்துமஸ்'],
} as const;

type HolidayKey = keyof typeof NAMES;
type DateEntry = readonly [monthDay: string, holiday: HolidayKey];

/** Announced statewide holidays only. Bank-only annual close is excluded. */
const DATES: Readonly<Record<number, readonly DateEntry[]>> = {
  2026: [
    ['01-01', 'newYear'], ['01-15', 'pongal'], ['01-16', 'thiruvalluvar'], ['01-17', 'uzhavar'],
    ['01-26', 'republic'], ['02-01', 'poosam'], ['03-19', 'ugadi'], ['03-21', 'fitr'],
    ['03-31', 'mahavir'], ['04-03', 'goodFriday'], ['04-14', 'tamilNewYear'], ['05-01', 'mayDay'],
    ['05-28', 'adha'], ['06-26', 'muharram'], ['08-15', 'independence'], ['08-26', 'milad'],
    ['09-04', 'krishna'], ['09-14', 'vinayakar'], ['10-02', 'gandhi'], ['10-19', 'ayutha'],
    ['10-20', 'vijaya'], ['11-08', 'deepavali'], ['12-25', 'christmas'],
  ],
  2027: [
    ['01-01', 'newYear'], ['01-15', 'pongal'], ['01-16', 'thiruvalluvar'], ['01-17', 'uzhavar'],
    ['01-22', 'poosam'], ['01-26', 'republic'], ['03-10', 'fitr'], ['03-26', 'goodFriday'],
    ['04-07', 'ugadi'], ['04-14', 'tamilNewYear'], ['04-19', 'mahavir'], ['05-01', 'mayDay'],
    ['05-17', 'adha'], ['06-15', 'muharram'], ['08-15', 'independence'], ['08-15', 'milad'],
    ['08-25', 'krishna'], ['09-04', 'vinayakar'], ['10-02', 'gandhi'], ['10-08', 'ayutha'],
    ['10-09', 'vijaya'], ['10-28', 'deepavali'], ['12-25', 'christmas'],
  ],
};

export const TAMIL_NADU_HOLIDAY_SOURCES: Readonly<Record<number, { order: number; url: string }>> = {
  2026: { order: 708, url: 'https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf' },
  2027: { order: 613, url: 'https://stationeryprinting.tn.gov.in/extraordinary/2026/437_Ex_II_1_2026.pdf' },
};

export function tamilNaduHolidays(year: number): Holiday[] {
  return (DATES[year] ?? []).map(([md, key]) => ({
    date: String(year) + '-' + md,
    name: NAMES[key][0],
    nameTa: NAMES[key][1],
    kind: 'public',
  }));
}
