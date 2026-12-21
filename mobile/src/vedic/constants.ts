// Pure TypeScript Vedic Astrology Constants (English + Tamil)
// Portable across Next.js Web, Node.js API, and React Native (Expo)

export type Lang = 'ta' | 'en';
export type AyanamsaType = 'lahiri' | 'raman' | 'kp' | 'fagan';

export type GrahaId = 'La' | 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke';
export type PlanetId = Exclude<GrahaId, 'La'>;

export interface RasiInfo {
  index: number; // 0..11 (Aries=0 .. Pisces=11)
  code: string;
  en: string;
  ta: string;
  lord: PlanetId;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  elementTa: string;
  quality: 'Movable' | 'Fixed' | 'Dual';
  symbol: string;
}

export const RASIS: RasiInfo[] = [
  { index: 0, code: 'ARI', en: 'Aries', ta: 'மேஷம்', lord: 'Ma', element: 'Fire', elementTa: 'நெருப்பு', quality: 'Movable', symbol: '♈' },
  { index: 1, code: 'TAU', en: 'Taurus', ta: 'ரிஷபம்', lord: 'Ve', element: 'Earth', elementTa: 'நிலம்', quality: 'Fixed', symbol: '♉' },
  { index: 2, code: 'GEM', en: 'Gemini', ta: 'மிதுனம்', lord: 'Me', element: 'Air', elementTa: 'காற்று', quality: 'Dual', symbol: '♊' },
  { index: 3, code: 'CAN', en: 'Cancer', ta: 'கடகம்', lord: 'Mo', element: 'Water', elementTa: 'நீர்', quality: 'Movable', symbol: '♋' },
  { index: 4, code: 'LEO', en: 'Leo', ta: 'சிம்மம்', lord: 'Su', element: 'Fire', elementTa: 'நெருப்பு', quality: 'Fixed', symbol: '♌' },
  { index: 5, code: 'VIR', en: 'Virgo', ta: 'கன்னி', lord: 'Me', element: 'Earth', elementTa: 'நிலம்', quality: 'Dual', symbol: '♍' },
  { index: 6, code: 'LIB', en: 'Libra', ta: 'துலாம்', lord: 'Ve', element: 'Air', elementTa: 'காற்று', quality: 'Movable', symbol: '♎' },
  { index: 7, code: 'SCO', en: 'Scorpio', ta: 'விருச்சிகம்', lord: 'Ma', element: 'Water', elementTa: 'நீர்', quality: 'Fixed', symbol: '♏' },
  { index: 8, code: 'SAG', en: 'Sagittarius', ta: 'தனுசு', lord: 'Ju', element: 'Fire', elementTa: 'நெருப்பு', quality: 'Dual', symbol: '♐' },
  { index: 9, code: 'CAP', en: 'Capricorn', ta: 'மகரம்', lord: 'Sa', element: 'Earth', elementTa: 'நிலம்', quality: 'Movable', symbol: '♑' },
  { index: 10, code: 'AQU', en: 'Aquarius', ta: 'கும்பம்', lord: 'Sa', element: 'Air', elementTa: 'காற்று', quality: 'Fixed', symbol: '♒' },
  { index: 11, code: 'PIS', en: 'Pisces', ta: 'மீனம்', lord: 'Ju', element: 'Water', elementTa: 'நீர்', quality: 'Dual', symbol: '♓' },
];

export interface GrahaInfo {
  id: GrahaId;
  en: string;
  ta: string;
  taShort: string;
  color: string;
  group: 'Luminary' | 'Personal' | 'Shadow' | 'Ascendant';
  groupTa: string;
  exaltSign?: number; // 0..11
  debilSign?: number; // 0..11
  ownSigns: number[];
  moolatrikona?: number;
  combustOrb?: number; // degrees from Sun
  naturalBenefic: boolean;
  friends: PlanetId[];
  neutrals: PlanetId[];
  enemies: PlanetId[];
  drishtiOffsets: number[]; // house offsets (1-based, e.g., 7 = 7th house)
}

export const GRAHAS: Record<GrahaId, GrahaInfo> = {
  La: {
    id: 'La', en: 'Lagna', ta: 'லக்னம்', taShort: 'ல', color: '#1D5CE5',
    group: 'Ascendant', groupTa: 'லக்னம்', ownSigns: [], naturalBenefic: true,
    friends: [], neutrals: [], enemies: [], drishtiOffsets: [],
  },
  Su: {
    id: 'Su', en: 'Sun', ta: 'சூரியன்', taShort: 'சூ', color: '#D97706',
    group: 'Luminary', groupTa: 'ஒளிக்கிரகங்கள்', exaltSign: 0, debilSign: 6, ownSigns: [4], moolatrikona: 4,
    naturalBenefic: false, friends: ['Mo', 'Ma', 'Ju'], neutrals: ['Me'], enemies: ['Ve', 'Sa', 'Ra', 'Ke'],
    drishtiOffsets: [7],
  },
  Mo: {
    id: 'Mo', en: 'Moon', ta: 'சந்திரன்', taShort: 'சந்', color: '#2563EB',
    group: 'Luminary', groupTa: 'ஒளிக்கிரகங்கள்', exaltSign: 1, debilSign: 7, ownSigns: [3], moolatrikona: 1,
    combustOrb: 12, naturalBenefic: true, friends: ['Su', 'Me'], neutrals: ['Ma', 'Ju', 'Ve', 'Sa'], enemies: ['Ra', 'Ke'],
    drishtiOffsets: [7],
  },
  Ma: {
    id: 'Ma', en: 'Mars', ta: 'செவ்வாய்', taShort: 'செ', color: '#DC2626',
    group: 'Personal', groupTa: 'கிரகங்கள்', exaltSign: 9, debilSign: 3, ownSigns: [0, 7], moolatrikona: 0,
    combustOrb: 17, naturalBenefic: false, friends: ['Su', 'Mo', 'Ju'], neutrals: ['Ve', 'Sa'], enemies: ['Me', 'Ra', 'Ke'],
    drishtiOffsets: [4, 7, 8],
  },
  Me: {
    id: 'Me', en: 'Mercury', ta: 'புதன்', taShort: 'பு', color: '#16A34A',
    group: 'Personal', groupTa: 'கிரகங்கள்', exaltSign: 5, debilSign: 11, ownSigns: [2, 5], moolatrikona: 5,
    combustOrb: 14, naturalBenefic: true, friends: ['Su', 'Ve'], neutrals: ['Ma', 'Ju', 'Sa'], enemies: ['Mo', 'Ra', 'Ke'],
    drishtiOffsets: [7],
  },
  Ju: {
    id: 'Ju', en: 'Jupiter', ta: 'குரு', taShort: 'கு', color: '#CA8A04',
    group: 'Personal', groupTa: 'கிரகங்கள்', exaltSign: 3, debilSign: 9, ownSigns: [8, 11], moolatrikona: 8,
    combustOrb: 11, naturalBenefic: true, friends: ['Su', 'Mo', 'Ma'], neutrals: ['Sa'], enemies: ['Me', 'Ve', 'Ra', 'Ke'],
    drishtiOffsets: [5, 7, 9],
  },
  Ve: {
    id: 'Ve', en: 'Venus', ta: 'சுக்கிரன்', taShort: 'சு', color: '#DB2777',
    group: 'Personal', groupTa: 'கிரகங்கள்', exaltSign: 11, debilSign: 5, ownSigns: [1, 6], moolatrikona: 6,
    combustOrb: 10, naturalBenefic: true, friends: ['Me', 'Sa', 'Ra', 'Ke'], neutrals: ['Ma', 'Ju'], enemies: ['Su', 'Mo'],
    drishtiOffsets: [7],
  },
  Sa: {
    id: 'Sa', en: 'Saturn', ta: 'சனி', taShort: 'ச', color: '#334155',
    group: 'Personal', groupTa: 'கிரகங்கள்', exaltSign: 6, debilSign: 0, ownSigns: [9, 10], moolatrikona: 10,
    combustOrb: 15, naturalBenefic: false, friends: ['Me', 'Ve', 'Ra', 'Ke'], neutrals: ['Ju'], enemies: ['Su', 'Mo', 'Ma'],
    drishtiOffsets: [3, 7, 10],
  },
  Ra: {
    id: 'Ra', en: 'Rahu', ta: 'ராகு', taShort: 'ரா', color: '#78716C',
    group: 'Shadow', groupTa: 'சாயா கிரகங்கள்', exaltSign: 1, debilSign: 7, ownSigns: [10],
    naturalBenefic: false, friends: ['Ve', 'Sa', 'Me'], neutrals: ['Ju'], enemies: ['Su', 'Mo', 'Ma'],
    drishtiOffsets: [5, 7, 9],
  },
  Ke: {
    id: 'Ke', en: 'Ketu', ta: 'கேது', taShort: 'கே', color: '#92400E',
    group: 'Shadow', groupTa: 'சாயா கிரகங்கள்', exaltSign: 7, debilSign: 1, ownSigns: [7],
    naturalBenefic: false, friends: ['Ma', 'Ju', 'Ve'], neutrals: ['Sa'], enemies: ['Su', 'Mo'],
    drishtiOffsets: [5, 7, 9],
  },
};

export interface NakshatraInfo {
  index: number; // 0..26
  en: string;
  ta: string;
  lord: PlanetId;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  ganaTa: string;
  yoni: string;
  yoniGender: 'M' | 'F';
  rajju: 'Siras' | 'Kanta' | 'Udara' | 'Kati' | 'Pada';
  nadi: 'Adi' | 'Madhya' | 'Antya';
  vedhaiGroup: number; // 0 if none or pair index
}

export const NAKSHATRAS: NakshatraInfo[] = [
  { index: 0, en: 'Ashwini', ta: 'அஸ்வினி', lord: 'Ke', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Horse', yoniGender: 'M', rajju: 'Pada', nadi: 'Adi', vedhaiGroup: 1 },
  { index: 1, en: 'Bharani', ta: 'பரணி', lord: 'Ve', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Elephant', yoniGender: 'M', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 2 },
  { index: 2, en: 'Krittika', ta: 'கார்த்திகை', lord: 'Su', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Sheep', yoniGender: 'F', rajju: 'Udara', nadi: 'Antya', vedhaiGroup: 3 },
  { index: 3, en: 'Rohini', ta: 'ரோகிணி', lord: 'Mo', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Serpent', yoniGender: 'M', rajju: 'Kanta', nadi: 'Antya', vedhaiGroup: 4 },
  { index: 4, en: 'Mrigashira', ta: 'மிருகசீரிடம்', lord: 'Ma', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Serpent', yoniGender: 'F', rajju: 'Siras', nadi: 'Madhya', vedhaiGroup: 5 },
  { index: 5, en: 'Ardra', ta: 'திருவாதிரை', lord: 'Ra', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Dog', yoniGender: 'F', rajju: 'Kanta', nadi: 'Adi', vedhaiGroup: 6 },
  { index: 6, en: 'Punarvasu', ta: 'புனர்பூசம்', lord: 'Ju', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Cat', yoniGender: 'F', rajju: 'Udara', nadi: 'Adi', vedhaiGroup: 7 },
  { index: 7, en: 'Pushya', ta: 'பூசம்', lord: 'Sa', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Sheep', yoniGender: 'M', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 8 },
  { index: 8, en: 'Ashlesha', ta: 'ஆயில்யம்', lord: 'Me', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Cat', yoniGender: 'M', rajju: 'Pada', nadi: 'Antya', vedhaiGroup: 9 },
  { index: 9, en: 'Magha', ta: 'மகம்', lord: 'Ke', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Rat', yoniGender: 'M', rajju: 'Pada', nadi: 'Antya', vedhaiGroup: 10 },
  { index: 10, en: 'Purva Phalguni', ta: 'பூரம்', lord: 'Ve', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Rat', yoniGender: 'F', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 11 },
  { index: 11, en: 'Uttara Phalguni', ta: 'உத்திரம்', lord: 'Su', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Cow', yoniGender: 'M', rajju: 'Udara', nadi: 'Adi', vedhaiGroup: 12 },
  { index: 12, en: 'Hasta', ta: 'ஹஸ்தம்', lord: 'Mo', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Buffalo', yoniGender: 'F', rajju: 'Kanta', nadi: 'Adi', vedhaiGroup: 13 },
  { index: 13, en: 'Chitra', ta: 'சித்திரை', lord: 'Ma', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Tiger', yoniGender: 'F', rajju: 'Siras', nadi: 'Madhya', vedhaiGroup: 5 },
  { index: 14, en: 'Swati', ta: 'சுவாதி', lord: 'Ra', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Buffalo', yoniGender: 'M', rajju: 'Kanta', nadi: 'Antya', vedhaiGroup: 4 },
  { index: 15, en: 'Vishakha', ta: 'விசாகம்', lord: 'Ju', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Tiger', yoniGender: 'M', rajju: 'Udara', nadi: 'Antya', vedhaiGroup: 3 },
  { index: 16, en: 'Anuradha', ta: 'அனுஷம்', lord: 'Sa', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Deer', yoniGender: 'F', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 2 },
  { index: 17, en: 'Jyeshtha', ta: 'கேட்டை', lord: 'Me', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Deer', yoniGender: 'M', rajju: 'Pada', nadi: 'Adi', vedhaiGroup: 1 },
  { index: 18, en: 'Moola', ta: 'மூலம்', lord: 'Ke', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Dog', yoniGender: 'M', rajju: 'Pada', nadi: 'Adi', vedhaiGroup: 9 },
  { index: 19, en: 'Purva Ashadha', ta: 'பூராடம்', lord: 'Ve', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Monkey', yoniGender: 'M', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 8 },
  { index: 20, en: 'Uttara Ashadha', ta: 'உத்திராடம்', lord: 'Su', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Mongoose', yoniGender: 'M', rajju: 'Udara', nadi: 'Antya', vedhaiGroup: 7 },
  { index: 21, en: 'Shravana', ta: 'திருவோணம்', lord: 'Mo', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Monkey', yoniGender: 'F', rajju: 'Kanta', nadi: 'Antya', vedhaiGroup: 6 },
  { index: 22, en: 'Dhanishta', ta: 'அவிட்டம்', lord: 'Ma', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Lion', yoniGender: 'F', rajju: 'Siras', nadi: 'Madhya', vedhaiGroup: 5 },
  { index: 23, en: 'Shatabhisha', ta: 'சதயம்', lord: 'Ra', gana: 'Rakshasa', ganaTa: 'ராட்சச கணம்', yoni: 'Horse', yoniGender: 'F', rajju: 'Kanta', nadi: 'Adi', vedhaiGroup: 13 },
  { index: 24, en: 'Purva Bhadrapada', ta: 'பூரட்டாதி', lord: 'Ju', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Lion', yoniGender: 'M', rajju: 'Udara', nadi: 'Adi', vedhaiGroup: 12 },
  { index: 25, en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி', lord: 'Sa', gana: 'Manushya', ganaTa: 'மனித கணம்', yoni: 'Cow', yoniGender: 'F', rajju: 'Kati', nadi: 'Madhya', vedhaiGroup: 11 },
  { index: 26, en: 'Revati', ta: 'ரேவதி', lord: 'Me', gana: 'Deva', ganaTa: 'தேவ கணம்', yoni: 'Elephant', yoniGender: 'F', rajju: 'Pada', nadi: 'Antya', vedhaiGroup: 10 },
];

export const YONI_TA: Record<string, string> = {
  Horse: 'குதிரை', Elephant: 'யானை', Sheep: 'ஆடு', Serpent: 'பாம்பு', Dog: 'நாய்', Cat: 'பூனை', Rat: 'எலி',
  Cow: 'பசு', Buffalo: 'எருமை', Tiger: 'புலி', Deer: 'மான்', Monkey: 'குரங்கு', Mongoose: 'கீரி', Lion: 'சிங்கம்',
};

export const VIMSHOTTARI_ORDER: PlanetId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'];
export const VIMSHOTTARI_YEARS: Record<PlanetId, number> = {
  Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17,
};

export interface VargaMeta {
  code: string;
  division: number;
  en: string;
  ta: string;
  domainEn: string;
  domainTa: string;
  /** Extra varga: not part of the classical sixteen listed in BPHS ch. 6. */
  tradition?: 'extension';
}

export const SHODASAVARGA: VargaMeta[] = [
  { code: 'D1', division: 1, en: 'Rasi', ta: 'ராசி (D1)', domainEn: 'Physical self & overall destiny', domainTa: 'உடல், பொதுவான வாழ்க்கை' },
  { code: 'D2', division: 2, en: 'Hora', ta: 'ஹோரை (D2)', domainEn: 'Wealth & material prosperity', domainTa: 'செல்வம் & பொருளாதாரம்' },
  { code: 'D3', division: 3, en: 'Drekkana', ta: 'திரேக்காணம் (D3)', domainEn: 'Siblings, courage & initiative', domainTa: 'சகோதரம், தைரியம்' },
  { code: 'D4', division: 4, en: 'Chaturthamsa', ta: 'சதுர்த்தாம்சம் (D4)', domainEn: 'Fixed assets, home & fortune', domainTa: 'வீடு, நிலம், பாக்கியம்' },
  { code: 'D5', division: 5, tradition: 'extension', en: 'Panchamsa', ta: 'பஞ்சாம்சம் (D5)', domainEn: 'Fame, authority & spiritual merit', domainTa: 'புகழ், அதிகாரம் & தவம்' },
  { code: 'D6', division: 6, tradition: 'extension', en: 'Shashthamsa', ta: 'ஷஷ்டாம்சம் (D6)', domainEn: 'Health, immunity & obstacles', domainTa: 'ஆரோக்கியம் & தடைகள்' },
  { code: 'D7', division: 7, en: 'Saptamsa', ta: 'சப்தாம்சம் (D7)', domainEn: 'Children & creative legacy', domainTa: 'புத்திர பாக்கியம்' },
  { code: 'D8', division: 8, tradition: 'extension', en: 'Ashtamsa', ta: 'அஷ்டாம்சம் (D8)', domainEn: 'Longevity & sudden events', domainTa: 'ஆயுள் & திடீர் நிகழ்வுகள்' },
  { code: 'D9', division: 9, en: 'Navamsa', ta: 'நவாம்சம் (D9)', domainEn: 'Marriage, dharma & inner strength', domainTa: 'திருமணம், தர்மம், ஆத்ம பலம்' },
  { code: 'D10', division: 10, en: 'Dasamsa', ta: 'தசாம்சம் (D10)', domainEn: 'Career, status & authority', domainTa: 'தொழில், பதவி, அந்தஸ்து' },
  { code: 'D11', division: 11, tradition: 'extension', en: 'Rudramsa', ta: 'ருத்ராம்சம் (D11)', domainEn: 'Gains, windfalls & resilience', domainTa: 'லாபம் & திடீர் உயர்வு' },
  { code: 'D12', division: 12, en: 'Dwadasamsa', ta: 'துவாதசாம்சம் (D12)', domainEn: 'Parents & ancestral lineage', domainTa: 'பெற்றோர் & வம்சாவளி' },
  { code: 'D16', division: 16, en: 'Shodashamsa', ta: 'ஷோடசாம்சம் (D16)', domainEn: 'Vehicles, comforts & happiness', domainTa: 'வாகனம் & சுகபோகம்' },
  { code: 'D20', division: 20, en: 'Vimsamsa', ta: 'விம்சாம்சம் (D20)', domainEn: 'Spiritual sadhana & worship', domainTa: 'ஆன்மீகம் & வழிபாடு' },
  { code: 'D24', division: 24, en: 'Chaturvimsamsa', ta: 'சதுர்விம்சாம்சம் (D24)', domainEn: 'Education & higher learning', domainTa: 'கல்வி & ஞானம்' },
  { code: 'D27', division: 27, en: 'Bhamsa', ta: 'பாம்சம் (D27)', domainEn: 'Vitality & physical resilience', domainTa: 'உடல் வலிமை & சக்தி' },
  { code: 'D30', division: 30, en: 'Trimsamsa', ta: 'திரிம்சாம்சம் (D30)', domainEn: 'Karmic challenges & protection', domainTa: 'தோஷம் & கர்ம பலன்' },
  { code: 'D40', division: 40, en: 'Khavedamsa', ta: 'கவேதாம்சம் (D40)', domainEn: 'Auspicious & inauspicious omens', domainTa: 'சுப அசுப பலன்கள்' },
  { code: 'D45', division: 45, en: 'Akshavedamsa', ta: 'அக்ஷவேதாம்சம் (D45)', domainEn: 'Character & moral conduct', domainTa: 'ஒழுக்கம் & குணநலன்' },
  { code: 'D60', division: 60, en: 'Shashtiamsa', ta: 'ஷஷ்டியாம்சம் (D60)', domainEn: 'Past-life karma & root destiny', domainTa: 'பூர்வ ஜென்ம கர்மம்' },
];

export const TITHI_NAMES = [
  { en: 'Pratipada', ta: 'பிரதமை' }, { en: 'Dwitiya', ta: 'துவிதியை' },
  { en: 'Tritiya', ta: 'திருதியை' }, { en: 'Chaturthi', ta: 'சதுர்த்தி' },
  { en: 'Panchami', ta: 'பஞ்சமி' }, { en: 'Shashthi', ta: 'சஷ்டி' },
  { en: 'Saptami', ta: 'சப்தமி' }, { en: 'Ashtami', ta: 'அஷ்டமி' },
  { en: 'Navami', ta: 'நவமி' }, { en: 'Dashami', ta: 'தசமி' },
  { en: 'Ekadashi', ta: 'ஏகாதசி' }, { en: 'Dwadashi', ta: 'துவாதசி' },
  { en: 'Trayodashi', ta: 'திரயோதசி' }, { en: 'Chaturdashi', ta: 'சதுர்தசி' },
  { en: 'Purnima', ta: 'பௌர்ணமி' }, { en: 'Amavasya', ta: 'அமாவாசை' },
];

export const YOGA_NAMES = [
  { en: 'Vishkumbha', ta: 'விஷ்கம்பம்' }, { en: 'Priti', ta: 'பிரீதி' },
  { en: 'Ayushman', ta: 'ஆயுஷ்மான்' }, { en: 'Saubhagya', ta: 'சௌபாக்கியம்' },
  { en: 'Shobhana', ta: 'சோபனம்' }, { en: 'Atiganda', ta: 'அதிகண்டம்' },
  { en: 'Sukarma', ta: 'சுகர்மம்' }, { en: 'Dhriti', ta: 'திருதி' },
  { en: 'Shoola', ta: 'சூலம்' }, { en: 'Ganda', ta: 'கண்டம்' },
  { en: 'Vriddhi', ta: 'விருத்தி' }, { en: 'Dhruva', ta: 'துருவம்' },
  { en: 'Vyaghata', ta: 'வியாகாதம்' }, { en: 'Harshana', ta: 'ஹர்ஷணம்' },
  { en: 'Vajra', ta: 'வஜ்ரம்' }, { en: 'Siddhi', ta: 'சித்தி' },
  { en: 'Vyatipata', ta: 'வியதீபாதம்' }, { en: 'Variyan', ta: 'வாரியான்' },
  { en: 'Parigha', ta: 'பரிகம்' }, { en: 'Shiva', ta: 'சிவம்' },
  { en: 'Siddha', ta: 'சித்தம்' }, { en: 'Sadhya', ta: 'சாத்தியம்' },
  { en: 'Shubha', ta: 'சுபம்' }, { en: 'Shukla', ta: 'சுக்லம்' },
  { en: 'Brahma', ta: 'பிரம்மம்' }, { en: 'Indra', ta: 'இந்திரம்' },
  { en: 'Vaidhriti', ta: 'வைதிருதி' },
];

export const KARANA_NAMES = [
  { en: 'Bava', ta: 'பவம்' }, { en: 'Balava', ta: 'பாலவம்' },
  { en: 'Kaulava', ta: 'கௌலவம்' }, { en: 'Taitila', ta: 'தைதுலம்' },
  { en: 'Garaja', ta: 'கரசை' }, { en: 'Vanija', ta: 'வணிசை' },
  { en: 'Vishti', ta: 'பத்திரை' }, { en: 'Shakuni', ta: 'சகுனி' },
  { en: 'Chatushpada', ta: 'சதுஷ்பாதம்' }, { en: 'Naga', ta: 'நாகவம்' },
  { en: 'Kimstughna', ta: 'கிம்ஸ்துக்னம்' },
];

export const VARA_NAMES = [
  { en: 'Sunday', ta: 'ஞாயிறு', lord: 'Su' as PlanetId },
  { en: 'Monday', ta: 'திங்கள்', lord: 'Mo' as PlanetId },
  { en: 'Tuesday', ta: 'செவ்வாய்', lord: 'Ma' as PlanetId },
  { en: 'Wednesday', ta: 'புதன்', lord: 'Me' as PlanetId },
  { en: 'Thursday', ta: 'வியாழன்', lord: 'Ju' as PlanetId },
  { en: 'Friday', ta: 'வெள்ளி', lord: 'Ve' as PlanetId },
  { en: 'Saturday', ta: 'சனி', lord: 'Sa' as PlanetId },
];

export const POPULAR_CITIES = [
  { label: 'Chennai, Tamil Nadu, India', lat: 13.0827, lng: 80.2707, timezone: 'Asia/Kolkata' },
  { label: 'Madurai, Tamil Nadu, India', lat: 9.9252, lng: 78.1198, timezone: 'Asia/Kolkata' },
  { label: 'Coimbatore, Tamil Nadu, India', lat: 11.0168, lng: 76.9558, timezone: 'Asia/Kolkata' },
  { label: 'Tiruchirappalli, Tamil Nadu, India', lat: 10.7905, lng: 78.7047, timezone: 'Asia/Kolkata' },
  { label: 'Salem, Tamil Nadu, India', lat: 11.6643, lng: 78.1460, timezone: 'Asia/Kolkata' },
  { label: 'Tirunelveli, Tamil Nadu, India', lat: 8.7139, lng: 77.7567, timezone: 'Asia/Kolkata' },
  { label: 'Thanjavur, Tamil Nadu, India', lat: 10.7870, lng: 79.1378, timezone: 'Asia/Kolkata' },
  { label: 'Erode, Tamil Nadu, India', lat: 11.3410, lng: 77.7172, timezone: 'Asia/Kolkata' },
  { label: 'Vellore, Tamil Nadu, India', lat: 12.9165, lng: 79.1325, timezone: 'Asia/Kolkata' },
  { label: 'Kanyakumari, Tamil Nadu, India', lat: 8.0883, lng: 77.5385, timezone: 'Asia/Kolkata' },
  { label: 'Bengaluru, Karnataka, India', lat: 12.9716, lng: 77.5946, timezone: 'Asia/Kolkata' },
  { label: 'Mumbai, Maharashtra, India', lat: 19.0760, lng: 72.8777, timezone: 'Asia/Kolkata' },
  { label: 'New Delhi, Delhi, India', lat: 28.6139, lng: 77.2090, timezone: 'Asia/Kolkata' },
  { label: 'Singapore', lat: 1.3521, lng: 103.8198, timezone: 'Asia/Singapore' },
  { label: 'Kuala Lumpur, Malaysia', lat: 3.1390, lng: 101.6869, timezone: 'Asia/Kuala_Lumpur' },
  { label: 'Colombo, Sri Lanka', lat: 6.9271, lng: 79.8612, timezone: 'Asia/Colombo' },
  { label: 'London, United Kingdom', lat: 51.5074, lng: -0.1278, timezone: 'Europe/London' },
  { label: 'New York, United States', lat: 40.7128, lng: -74.0060, timezone: 'America/New_York' },
];
