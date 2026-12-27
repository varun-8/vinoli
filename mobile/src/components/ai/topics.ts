import type { AiFocus } from '../../vedic/exportText';
import type { useVinnoli } from '../../context/AppContext';

export type TileKey = keyof ReturnType<typeof useVinnoli>['theme']['tiles'];

export const TOPICS: { id: AiFocus; emoji: string; tone: TileKey; ta: string; en: string; subTa: string; subEn: string }[] = [
  { id: 'general', emoji: '✨', tone: 'violet', ta: 'பொது பலன்', en: 'Overall', subTa: 'குணம், வாழ்க்கை', subEn: 'Life themes' },
  { id: 'career', emoji: '💼', tone: 'blue', ta: 'தொழில்', en: 'Career', subTa: 'வேலை, உயர்வு', subEn: 'Job & growth' },
  { id: 'business', emoji: '🏪', tone: 'orange', ta: 'வியாபாரம்', en: 'Business', subTa: 'சொந்தத் தொழில்', subEn: 'Self-employment' },
  { id: 'finance', emoji: '💰', tone: 'green', ta: 'பணம்', en: 'Wealth', subTa: 'வருமானம், கடன்', subEn: 'Money & debts' },
  { id: 'marriage', emoji: '💍', tone: 'pink', ta: 'திருமணம்', en: 'Marriage', subTa: 'துணை, காலம்', subEn: 'Spouse & timing' },
  { id: 'children', emoji: '👶', tone: 'sky', ta: 'குழந்தைகள்', en: 'Children', subTa: 'பெற்றோர் பங்கு', subEn: 'Parenting' },
  { id: 'family', emoji: '👨‍👩‍👧', tone: 'cyan', ta: 'குடும்பம்', en: 'Family', subTa: 'பெற்றோர், உடன்பிறப்பு', subEn: 'Parents & siblings' },
  { id: 'health', emoji: '🩺', tone: 'red', ta: 'ஆரோக்கியம்', en: 'Health', subTa: 'உடல் நலம்', subEn: 'Everyday wellbeing' },
  { id: 'education', emoji: '🎓', tone: 'purple', ta: 'கல்வி', en: 'Education', subTa: 'படிப்பு, தேர்வு', subEn: 'Studies & exams' },
  { id: 'property', emoji: '🏠', tone: 'green', ta: 'சொத்து & வீடு', en: 'Property', subTa: 'நிலம், வாகனம்', subEn: 'Home & vehicle' },
  { id: 'foreign', emoji: '✈️', tone: 'cyan', ta: 'வெளிநாடு', en: 'Foreign', subTa: 'பயணம், குடியேற்றம்', subEn: 'Travel & settle' },
  { id: 'legal', emoji: '⚖️', tone: 'red', ta: 'கருத்து வேறுபாடுகள்', en: 'Disputes', subTa: 'முரண்பாட்டைக் கையாளுதல்', subEn: 'Handling conflict' },
  { id: 'spiritual', emoji: '🪷', tone: 'violet', ta: 'ஆன்மீகம்', en: 'Spiritual', subTa: 'தெய்வம், பரிகாரம்', subEn: 'Deity & practice' },
  { id: 'timing', emoji: '🔮', tone: 'orange', ta: 'வரும் காலங்கள்', en: 'Upcoming periods', subTa: 'வாய்ப்புகள், சவால்கள்', subEn: 'Opportunities & challenges' },
];
