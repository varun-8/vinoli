/** Vastu room guidance: 16 directional zones and where common things belong. Traditions differ; this is a guide. */

export type VastuItemId = 'pooja' | 'study' | 'bed' | 'entrance' | 'kitchen' | 'safe';
export type Fit = 'ideal' | 'ok' | 'avoid' | 'neutral';

export interface Zone {
  ta: string;
  en: string;
  /** short label on the wheel */
  shortTa: string;
  shortEn: string;
  /** guardian (Ashta-dikpalaka) for the 8 main directions, else null */
  godTa: string | null;
  godEn: string | null;
  /** what the zone stands for */
  forTa: string;
  forEn: string;
}

// index 0 = North, clockwise every 22.5°
export const ZONES: Zone[] = [
  { ta: 'வடக்கு', en: 'North', shortTa: 'வ', shortEn: 'N', godTa: 'குபேரன்', godEn: 'Kubera', forTa: 'செல்வம், வாய்ப்புகள்', forEn: 'Wealth and opportunity' },
  { ta: 'வட-வடகிழக்கு', en: 'North-North-East', shortTa: 'வவகி', shortEn: 'NNE', godTa: null, godEn: null, forTa: 'ஆரோக்கியம், நீர்', forEn: 'Health and water' },
  { ta: 'வடகிழக்கு', en: 'North-East', shortTa: 'ஈசா', shortEn: 'NE', godTa: 'ஈசானன்', godEn: 'Ishana', forTa: 'தெய்வீகம், தெளிவு', forEn: 'Divinity and clarity' },
  { ta: 'கிழக்கு-வடகிழக்கு', en: 'East-North-East', shortTa: 'கவகி', shortEn: 'ENE', godTa: null, godEn: null, forTa: 'புத்துணர்ச்சி, புதிய தொடக்கம்', forEn: 'Freshness and new beginnings' },
  { ta: 'கிழக்கு', en: 'East', shortTa: 'கி', shortEn: 'E', godTa: 'இந்திரன்', godEn: 'Indra', forTa: 'சூரிய ஒளி, சமூகம்', forEn: 'Sunrise and social life' },
  { ta: 'கிழக்கு-தென்கிழக்கு', en: 'East-South-East', shortTa: 'கதகி', shortEn: 'ESE', godTa: null, godEn: null, forTa: 'சுறுசுறுப்பு, உடற்பயிற்சி', forEn: 'Energy and exercise' },
  { ta: 'தென்கிழக்கு', en: 'South-East', shortTa: 'அக்னி', shortEn: 'SE', godTa: 'அக்னி', godEn: 'Agni', forTa: 'நெருப்பு, சமையல்', forEn: 'Fire and cooking' },
  { ta: 'தெற்கு-தென்கிழக்கு', en: 'South-South-East', shortTa: 'ததகி', shortEn: 'SSE', godTa: null, godEn: null, forTa: 'மின் சாதனங்கள், துணை சமையல்', forEn: 'Power and electricals' },
  { ta: 'தெற்கு', en: 'South', shortTa: 'தெ', shortEn: 'S', godTa: 'யமன்', godEn: 'Yama', forTa: 'ஓய்வு, உறுதி', forEn: 'Rest and stability' },
  { ta: 'தெற்கு-தென்மேற்கு', en: 'South-South-West', shortTa: 'ததமே', shortEn: 'SSW', godTa: null, godEn: null, forTa: 'கனமான பொருட்கள், களஞ்சியம்', forEn: 'Heavy storage' },
  { ta: 'தென்மேற்கு', en: 'South-West', shortTa: 'நிருதி', shortEn: 'SW', godTa: 'நிருதி', godEn: 'Nirruti', forTa: 'குடும்பத் தலைவர், நிலைப்பு', forEn: 'Head of family, grounding' },
  { ta: 'மேற்கு-தென்மேற்கு', en: 'West-South-West', shortTa: 'மதமே', shortEn: 'WSW', godTa: null, godEn: null, forTa: 'படிப்பு, உணவு', forEn: 'Study and dining' },
  { ta: 'மேற்கு', en: 'West', shortTa: 'மே', shortEn: 'W', godTa: 'வருணன்', godEn: 'Varuna', forTa: 'கல்வி, ஆதாயம்', forEn: 'Learning and gains' },
  { ta: 'மேற்கு-வடமேற்கு', en: 'West-North-West', shortTa: 'மவமே', shortEn: 'WNW', godTa: null, godEn: null, forTa: 'தானியம், கழிவறை', forEn: 'Grain store, utility' },
  { ta: 'வடமேற்கு', en: 'North-West', shortTa: 'வாயு', shortEn: 'NW', godTa: 'வாயு', godEn: 'Vayu', forTa: 'இயக்கம், விருந்தினர்', forEn: 'Movement and guests' },
  { ta: 'வட-வடமேற்கு', en: 'North-North-West', shortTa: 'வவமே', shortEn: 'NNW', godTa: null, godEn: null, forTa: 'உறவுகள், ஈர்ப்பு', forEn: 'Relationships' },
];

export const zoneIndex = (heading: number) => Math.round((((heading % 360) + 360) % 360) / 22.5) % 16;

export interface VastuItem {
  id: VastuItemId;
  emoji: string;
  ta: string;
  en: string;
  ideal: number[];
  ok: number[];
  avoid: number[];
  /** how the person should face / orient while using it */
  faceTa: string;
  faceEn: string;
  whyTa: string;
  whyEn: string;
}

export const VASTU_ITEMS: VastuItem[] = [
  {
    id: 'pooja', emoji: '🪔', ta: 'பூஜை அலமாரி', en: 'Pooja shelf',
    ideal: [2, 1, 3], ok: [4, 0, 12], avoid: [6, 7, 8, 9, 10],
    faceTa: 'வழிபடும்போது கிழக்கு அல்லது மேற்கு நோக்கி நில்லுங்கள்; படங்கள் கிழக்கு/மேற்கு சுவரில்.',
    faceEn: 'Stand facing east or west while praying; keep idols on an east or west wall.',
    whyTa: 'வடகிழக்கு (ஈசானம்) தெய்வீக மூலை; காலை ஒளி கிடைக்கும்.',
    whyEn: 'The north-east (Ishana) is the divine corner and catches the morning light.',
  },
  {
    id: 'study', emoji: '📚', ta: 'படிப்பு மேசை', en: 'Study desk',
    ideal: [11, 12, 2, 4], ok: [0, 1, 3, 14], avoid: [6, 7, 9],
    faceTa: 'படிக்கும்போது கிழக்கு அல்லது வடக்கு நோக்கி அமருங்கள்; முதுகுக்குப் பின் சுவர் இருக்கட்டும்.',
    faceEn: 'Sit facing east or north, with a solid wall behind you.',
    whyTa: 'மேற்கு/வட-கிழக்கு திசைகள் கவனத்தையும் நினைவாற்றலையும் தருவதாகக் கருதப்படுகின்றன.',
    whyEn: 'West and north-east zones are traditionally linked to focus and learning.',
  },
  {
    id: 'bed', emoji: '🛏️', ta: 'படுக்கை', en: 'Bed',
    ideal: [10, 8, 11], ok: [12, 14, 4], avoid: [2, 1, 6, 7],
    faceTa: 'தலையை தெற்கு (அல்லது கிழக்கு) நோக்கி வையுங்கள்; வடக்கில் தலை வேண்டாம்.',
    faceEn: 'Keep your head towards south (or east); avoid sleeping with the head to the north.',
    whyTa: 'தென்மேற்கு நிலைப்பையும் ஆழ்ந்த ஓய்வையும் தரும்.',
    whyEn: 'The south-west is linked with stability and deep rest.',
  },
  {
    id: 'entrance', emoji: '🚪', ta: 'நுழைவாயில்', en: 'Entrance',
    ideal: [0, 1, 2, 3, 4], ok: [5, 15, 14, 12, 13], avoid: [8, 9, 10, 11],
    faceTa: 'வீட்டின் உள்ளிருந்து பார்க்கும்போது வாசல் வடக்கு/கிழக்கு பக்கம் இருப்பது சிறப்பு.',
    faceEn: 'Best when the main door sits on the north or east side of the house.',
    whyTa: 'வடக்கு, கிழக்கு வழியாக ஒளியும் நல்ல ஆற்றலும் உள்ளே வரும்.',
    whyEn: 'North and east let in light and, traditionally, auspicious energy.',
  },
  {
    id: 'kitchen', emoji: '🍳', ta: 'சமையலறை', en: 'Kitchen',
    ideal: [6, 7], ok: [14, 5, 15], avoid: [2, 1, 10, 9],
    faceTa: 'சமைக்கும்போது கிழக்கு நோக்கி நிற்பது சிறப்பு.',
    faceEn: 'Cook facing east.',
    whyTa: 'தென்கிழக்கு அக்னி மூலை — நெருப்புக்கு உரிய இடம்.',
    whyEn: 'The south-east belongs to Agni, the fire.',
  },
  {
    id: 'safe', emoji: '💰', ta: 'பணப்பெட்டி', en: 'Cash safe',
    ideal: [0, 1], ok: [2, 15, 4], avoid: [8, 9, 10, 6],
    faceTa: 'பெட்டியின் கதவு வடக்கு நோக்கித் திறக்கட்டும்.',
    faceEn: 'Let the safe open towards the north.',
    whyTa: 'வடக்கு குபேரனின் திசை.',
    whyEn: 'The north is the direction of Kubera, lord of wealth.',
  },
];

export function fitOf(item: VastuItem, zone: number): Fit {
  if (item.ideal.includes(zone)) return 'ideal';
  if (item.ok.includes(zone)) return 'ok';
  if (item.avoid.includes(zone)) return 'avoid';
  return 'neutral';
}

export const FIT_COLOR: Record<Fit, string> = { ideal: '#22A06B', ok: '#E8A317', avoid: '#E5484D', neutral: '#7A869A' };
export const FIT_LABEL: Record<Fit, { ta: string; en: string }> = {
  ideal: { ta: 'மிகச் சிறந்தது', en: 'Ideal' },
  ok: { ta: 'ஏற்கத்தக்கது', en: 'Acceptable' },
  avoid: { ta: 'தவிர்க்கவும்', en: 'Better avoided' },
  neutral: { ta: 'நடுநிலை', en: 'Neutral' },
};
