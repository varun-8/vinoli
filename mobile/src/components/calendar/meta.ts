import type React from 'react';
import { Flame, Flower2, Leaf, Moon, MoonStar, Sword } from 'lucide-react-native';
import type { PanchangamResult, getTamilCalendarExtras } from '../../vedic/panchangam';
import type { TarabalaResult } from '../../vedic/findings';
import type { Holiday } from '../../services/holidays';
import type { DayDetails } from '../../vedic/dayDetails';

export type VratamType = 'purnima' | 'amavasya' | 'ekadashi' | 'pradosham' | 'shashthi' | 'chaturthi';

export interface VratamMeta {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  fixedColor: string;
  nameTa: string;
  nameEn: string;
  deityTa: string;
  deityEn: string;
  procTa: string;
  procEn: string;
}

// Tamil observances: icon + traditional procedure for each vratam type
export const VRATAM_META: Record<VratamType, VratamMeta> = {
  purnima: {
    icon: Moon, fixedColor: '#E8A317',
    nameTa: 'பௌர்ணமி', nameEn: 'Pournami',
    deityTa: 'அம்மன் · சத்யநாராயண பூஜை', deityEn: 'Amman · Sathyanarayana Pooja',
    procTa: 'கிரிவலம், அம்மன் வழிபாடு, சத்யநாராயண பூஜை மற்றும் தானம் செய்ய உகந்த நாள்.',
    procEn: 'Auspicious for Girivalam, Amman worship, Sathyanarayana Pooja and charity.',
  },
  amavasya: {
    icon: MoonStar, fixedColor: '#5856D6',
    nameTa: 'அமாவாசை', nameEn: 'Amavasai',
    deityTa: 'முன்னோர் வழிபாடு', deityEn: 'Ancestor rites',
    procTa: 'முன்னோர்களுக்குத் தர்ப்பணம், எள்ளும் நீரும் இறைத்தல், அன்னதானம். சுப காரியங்கள் தவிர்க்கவும்.',
    procEn: 'Tharpanam with sesame & water for ancestors, food charity. Avoid new auspicious starts.',
  },
  ekadashi: {
    icon: Leaf, fixedColor: '#2FA84F',
    nameTa: 'ஏகாதசி', nameEn: 'Ekadasi',
    deityTa: 'பெருமாள் · துளசி', deityEn: 'Perumal · Tulasi',
    procTa: 'உபவாசம் இருந்து பெருமாளை வழிபடவும்; அரிசி உணவு தவிர்த்து மறுநாள் துவாதசி அதிகாலை பாரணை.',
    procEn: 'Fast and worship Perumal; avoid rice and break the fast early next morning (Dwadasi parana).',
  },
  pradosham: {
    icon: Flame, fixedColor: '#7C5CE6',
    nameTa: 'பிரதோஷம்', nameEn: 'Pradosham',
    deityTa: 'சிவன் · நந்தி', deityEn: 'Shiva · Nandi',
    procTa: 'மாலை சுமார் 4:30–6:00 மணிக்கு சிவன் கோவிலில் நந்தி அபிஷேகம், தீபாராதனை தரிசனம்.',
    procEn: 'Visit a Shiva temple around 4:30–6:00 pm for Nandi abhishekam and deeparadhana.',
  },
  shashthi: {
    icon: Sword, fixedColor: '#E0405A',
    nameTa: 'சஷ்டி', nameEn: 'Sashti',
    deityTa: 'முருகன் · வேல்', deityEn: 'Murugan · Vel',
    procTa: 'முருகப்பெருமானுக்கு விரதம்; கந்த சஷ்டி கவசம் பாராயணம், முருகன் கோவில் தரிசனம்.',
    procEn: 'Fast for Lord Murugan; recite Kanda Sashti Kavasam and visit a Murugan temple.',
  },
  chaturthi: {
    icon: Flower2, fixedColor: '#F07A1A',
    nameTa: 'சங்கடஹர சதுர்த்தி', nameEn: 'Sankatahara Chaturthi',
    deityTa: 'விநாயகர்', deityEn: 'Lord Ganesha',
    procTa: 'விநாயகருக்கு அருகம்புல் அர்ச்சனை; சந்திர உதயம் பார்த்த பின் விரதம் முடிக்கவும்.',
    procEn: 'Offer arugampul to Ganesha; break the fast after sighting the moon.',
  },
};

export const VRATAM_EMOJI: Record<VratamType, string> = {
  purnima: '🌕',
  amavasya: '🌑',
  ekadashi: '🪷',
  pradosham: '🔱',
  shashthi: '🦚',
  chaturthi: '🐘',
};

export const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

/** Moon-phase emoji for a tithi (index 0–14 within the paksha; amavasya is index 15). */
export function moonPhaseEmoji(tithiIdx: number, shukla: boolean): string {
  if (!shukla) return tithiIdx >= 15 ? '🌑' : tithiIdx <= 3 ? '🌖' : tithiIdx <= 9 ? '🌗' : '🌘';
  return tithiIdx >= 14 ? '🌕' : tithiIdx <= 4 ? '🌒' : tithiIdx <= 9 ? '🌓' : '🌔';
}

/** Tamil month → season/deity emoji used in headers. */
export const SECTION_EMOJI = {
  panchangam: '📜',
  sun: '☀️',
  moon: '🌙',
  avoid: '⚠️',
  good: '✨',
  tamil: '🪷',
  star: '⭐',
  soolam: '🧭',
  event: '🪔',
  muhurtham: '🌸',
  chandrashtamam: '🚫',
} as const;

export const pad = (n: number) => String(n).padStart(2, '0');
export const localDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export interface MonthCell {
  day: number;
  dateStr: string;
  tamilDay: number;
  tamilMonthTa: string;
  tamilYearTa: string;
  tamilYearEn: string;
  chandraAlert: boolean;
  vratamType?: string;
  vratamTypes?: VratamType[];
  vratamTa?: string;
  festival?: boolean;
  /** Computed Tamil festival names for the day. */
  festivalNames?: { ta: string; en: string }[];
}

/** Everything the day summary card and the day sheet need about one date. */
export interface DayData {
  dateStr: string;
  panchangam: PanchangamResult;
  extras: ReturnType<typeof getTamilCalendarExtras>;
  tara: TarabalaResult;
  chandraAlert: boolean;
  holidays: Holiday[];
  details: DayDetails;
  meta: VratamMeta | null;
}
