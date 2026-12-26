import type { AyanamsaType } from '../vedic/constants';

export interface AyanamsaOption {
  id: AyanamsaType;
  ta: string;
  en: string;
  descTa: string;
  descEn: string;
  /** Widely used across India. */
  popular?: boolean;
  /** The method Tamil Nadu panchangams (Thirukanitha) follow. */
  tamilNadu?: boolean;
}

export const DEFAULT_AYANAMSA: AyanamsaType = 'lahiri';

export const AYANAMSA_OPTIONS: AyanamsaOption[] = [
  {
    id: 'lahiri',
    ta: 'லஹிரி (சித்ரபட்சம்)',
    en: 'Lahiri (Chitrapaksha)',
    descTa: 'திருக்கணித பஞ்சாங்கம் பின்பற்றும் முறை. இந்திய அரசின் அதிகாரப்பூர்வ அயனாம்சம்; தமிழ்நாட்டில் மிகவும் பரவலானது.',
    descEn: 'The Thirukanitha panchangam method and the Indian government standard — the most widely used in Tamil Nadu.',
    popular: true,
    tamilNadu: true,
  },
  {
    id: 'raman',
    ta: 'ராமன்',
    en: 'B.V. Raman',
    descTa: 'ஜோதிடர் பி.வி. ராமன் வகுத்தது; லஹிரியை விட சுமார் 1°27′ குறைவு. தென்னிந்திய ஜோதிடர்கள் சிலர் பயன்படுத்துகின்றனர்.',
    descEn: 'Devised by B.V. Raman, about 1°27′ behind Lahiri. Used by some South Indian astrologers.',
  },
  {
    id: 'kp',
    ta: 'கே.பி (கிருஷ்ணமூர்த்தி)',
    en: 'KP (Krishnamurti)',
    descTa: 'லஹிரியை விட சுமார் 6 கோண நிமிடங்கள் குறைவு. இங்கு அயனாம்சம் மட்டும் மாறும்.',
    descEn: 'The standard Krishnamurti offset, about 6 arcminutes below Lahiri. This changes the ayanamsa only.',
    popular: true,
  },
  {
    id: 'fagan',
    ta: 'ஃபேகன்–பிராட்லி',
    en: 'Fagan–Bradley',
    descTa: 'மேற்கத்திய நிரயன ஜோதிடத்தில் பயன்படுவது; லஹிரியை விட சுமார் 0°53′ கூடுதல்.',
    descEn: 'Used in Western sidereal astrology, about 0°53′ ahead of Lahiri.',
  },
];
