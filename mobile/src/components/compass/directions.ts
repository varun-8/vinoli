export interface Dir {
  ta: string;
  en: string;
  /** Ashta-dikpalaka (guardian of the direction) */
  godTa: string;
  godEn: string;
  /** Vastu use of the direction */
  useTa: string;
  useEn: string;
  /** short label printed on the dial for the intercardinals */
  shortTa: string;
  shortEn: string;
}

// index 0 = North, then clockwise every 45°
export const DIRS: Dir[] = [
  { ta: 'வடக்கு', en: 'North', godTa: 'குபேரன்', godEn: 'Kubera', useTa: 'செல்வம் · பணப்பெட்டி', useEn: 'Wealth · cash safe', shortTa: 'வடக்கு', shortEn: 'N' },
  { ta: 'வடகிழக்கு', en: 'North-East', godTa: 'ஈசானன்', godEn: 'Ishana', useTa: 'பூஜை அறை · நீர் · கல்வி', useEn: 'Prayer room · water · study', shortTa: 'ஈசானன்', shortEn: 'NE' },
  { ta: 'கிழக்கு', en: 'East', godTa: 'இந்திரன்', godEn: 'Indra', useTa: 'நுழைவாயில் · சூரிய ஒளி', useEn: 'Main entrance · sunlight', shortTa: 'கிழக்கு', shortEn: 'E' },
  { ta: 'தென்கிழக்கு', en: 'South-East', godTa: 'அக்னி', godEn: 'Agni', useTa: 'சமையலறை · நெருப்பு', useEn: 'Kitchen · fire', shortTa: 'அக்னி', shortEn: 'SE' },
  { ta: 'தெற்கு', en: 'South', godTa: 'யமன்', godEn: 'Yama', useTa: 'கனமான பொருட்கள் · ஓய்வு', useEn: 'Heavy items · rest', shortTa: 'தெற்கு', shortEn: 'S' },
  { ta: 'தென்மேற்கு', en: 'South-West', godTa: 'நிருதி', godEn: 'Nirruti', useTa: 'தலைவர் படுக்கையறை · உறுதி', useEn: 'Master bedroom · stability', shortTa: 'நிருதி', shortEn: 'SW' },
  { ta: 'மேற்கு', en: 'West', godTa: 'வருணன்', godEn: 'Varuna', useTa: 'படிப்பு · உணவு அறை', useEn: 'Study · dining', shortTa: 'மேற்கு', shortEn: 'W' },
  { ta: 'வடமேற்கு', en: 'North-West', godTa: 'வாயு', godEn: 'Vayu', useTa: 'விருந்தினர் அறை · வாகனம்', useEn: 'Guest room · vehicle', shortTa: 'வாயு', shortEn: 'NW' },
];

export const normalizeBearing = (value: number) => ((value % 360) + 360) % 360;
export const bearingDelta = (target: number, current: number) => normalizeBearing(target - current + 180) - 180;
export const dirIndex = (heading: number) => Math.round(normalizeBearing(heading) / 45) % 8;
