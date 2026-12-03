import { BirthInput, castBirthChart, FullChartResult } from './chart';
import { GRAHAS, NAKSHATRAS, RASIS, YONI_TA } from './constants';

export interface PoruthamItem {
  id: string;
  nameEn: string;
  nameTa: string;
  status: 'match' | 'partial' | 'mismatch';
  score: number; // 0, 0.5, or 1
  noteEn: string;
  noteTa: string;
  critical?: boolean;
}

export interface SevvaiDoshaCheck {
  hasDosha: boolean;
  cancelled: boolean;
  housesFrom: string[];
  noteEn: string;
  noteTa: string;
}

export interface PoruthamResult {
  totalScore: number;
  maxScore: 10;
  isMatched: boolean;
  verdictEn: 'Highly Recommended' | 'Recommended' | 'Moderate' | 'Not Recommended';
  verdictTa: string;
  items: PoruthamItem[];
  brideNakTa: string;
  groomNakTa: string;
  brideRasiTa: string;
  groomRasiTa: string;
  brideChart?: FullChartResult;
  groomChart?: FullChartResult;
  sevvaiSummary?: {
    bride: SevvaiDoshaCheck;
    groom: SevvaiDoshaCheck;
    compatible: boolean;
    noteEn: string;
    noteTa: string;
  };
  dashaSandhiNoteEn?: string;
  dashaSandhiNoteTa?: string;
}

// Exact Tamil Nadu 5 Rajju groups (Siro, Kanta, Nabhi, Kati, Pada)
const RAJJU_GROUP: Record<number, 'Siro' | 'Kanta' | 'Nabhi' | 'Kati' | 'Pada'> = {
  4: 'Siro', 13: 'Siro', 22: 'Siro',
  3: 'Kanta', 5: 'Kanta', 12: 'Kanta', 14: 'Kanta', 21: 'Kanta', 23: 'Kanta',
  2: 'Nabhi', 6: 'Nabhi', 11: 'Nabhi', 15: 'Nabhi', 20: 'Nabhi', 24: 'Nabhi',
  1: 'Kati', 7: 'Kati', 10: 'Kati', 16: 'Kati', 19: 'Kati', 25: 'Kati',
  0: 'Pada', 8: 'Pada', 9: 'Pada', 17: 'Pada', 18: 'Pada', 26: 'Pada',
};

const RAJJU_TA: Record<string, string> = {
  Siro: 'சிரோ ரஜ்ஜு (தலை)',
  Kanta: 'கண்ட ரஜ்ஜு (கழுத்து)',
  Nabhi: 'நாபி ரஜ்ஜு (வயிறு)',
  Kati: 'கடி ரஜ்ஜு (தொடை)',
  Pada: 'பாத ரஜ்ஜு (கால்)',
};

// Classical Vedhai (obstruction) pairs, 0-based Nakshatra indices.
// Mrigashira–Chitra–Dhanishta form a mutual triad.
const VEDHAI_PAIRS: [number, number][] = [
  [0, 17],  // Ashwini <-> Jyeshtha
  [1, 16],  // Bharani <-> Anuradha
  [2, 15],  // Krittika <-> Vishakha
  [3, 14],  // Rohini <-> Swati
  [5, 21],  // Ardra <-> Shravana
  [6, 20],  // Punarvasu <-> Uttara Ashadha
  [7, 19],  // Pushya <-> Purva Ashadha
  [8, 18],  // Ashlesha <-> Moola
  [9, 26],  // Magha <-> Revati
  [10, 25], // Purva Phalguni <-> Uttara Bhadrapada
  [11, 24], // Uttara Phalguni <-> Purva Bhadrapada
  [12, 23], // Hasta <-> Shatabhisha
  [4, 13],  // Mrigashira <-> Chitra
  [4, 22],  // Mrigashira <-> Dhanishta
  [13, 22], // Chitra <-> Dhanishta
];

// Exact Yoni natural enemy pairs
const YONI_ENEMIES: [string, string][] = [
  ['Cat', 'Rat'],
  ['Elephant', 'Lion'],
  ['Cow', 'Tiger'],
  ['Horse', 'Buffalo'],
  ['Dog', 'Deer'],
  ['Serpent', 'Mongoose'],
  ['Monkey', 'Sheep'],
];

// Classical Tamil Rasi Vasyam table (brideRasi -> attracted groomRasis)
const VASYAM_MAP: Record<number, number[]> = {
  0: [4, 7],   // Aries -> Leo, Scorpio
  1: [3, 6],   // Taurus -> Cancer, Libra
  2: [5],      // Gemini -> Virgo
  3: [7, 8],   // Cancer -> Scorpio, Sagittarius
  4: [6],      // Leo -> Libra
  5: [2, 11],  // Virgo -> Gemini, Pisces
  6: [5, 9],   // Libra -> Virgo, Capricorn
  7: [3],      // Scorpio -> Cancer
  8: [11],     // Sagittarius -> Pisces
  9: [0, 10],  // Capricorn -> Aries, Aquarius
  10: [0],     // Aquarius -> Aries
  11: [9],     // Pisces -> Capricorn
};

function isYoniEnemy(a: string, b: string): boolean {
  return YONI_ENEMIES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function isVedhaiPair(a: number, b: number): boolean {
  if (a === b) return false;
  return VEDHAI_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export function computeTenPorutham(
  brideNakIdx: number,
  brideRasiIdx: number,
  groomNakIdx: number,
  groomRasiIdx: number
): PoruthamResult {
  const bNak = NAKSHATRAS[brideNakIdx];
  const gNak = NAKSHATRAS[groomNakIdx];
  const bRasi = RASIS[brideRasiIdx];
  const gRasi = RASIS[groomRasiIdx];

  const nakDist = ((groomNakIdx - brideNakIdx + 27) % 27) + 1;
  const rasiDist = ((groomRasiIdx - brideRasiIdx + 12) % 12) + 1;

  const items: PoruthamItem[] = [];

  // 1. Dinam
  const dinamMod = nakDist % 9;
  const dinamOk = [2, 4, 6, 8, 0].includes(dinamMod);
  items.push({
    id: 'dinam',
    nameEn: 'Dinam (Health & Longevity)',
    nameTa: 'தினப் பொருத்தம்',
    status: dinamOk ? 'match' : 'mismatch',
    score: dinamOk ? 1 : 0,
    noteEn: dinamOk ? `Count ${nakDist} (rem ${dinamMod}) is auspicious.` : `Count ${nakDist} (rem ${dinamMod}) is unfavorable.`,
    noteTa: dinamOk ? `நட்சத்திர எண்ணிக்கை ${nakDist} — ஆயுள், ஆரோக்கியம் நன்று.` : `நட்சத்திர எண்ணிக்கை ${nakDist} — தினப் பொருத்தம் இல்லை.`,
  });

  // 2. Ganam
  let ganaStatus: PoruthamItem['status'] = 'mismatch';
  let ganaScore = 0;
  if (bNak.gana === gNak.gana) { ganaStatus = 'match'; ganaScore = 1; }
  else if (
    (bNak.gana === 'Deva' && gNak.gana === 'Manushya') ||
    (bNak.gana === 'Manushya' && gNak.gana === 'Deva')
  ) { ganaStatus = 'partial'; ganaScore = 0.5; }
  items.push({
    id: 'ganam',
    nameEn: 'Ganam (Temperament)',
    nameTa: 'கணப் பொருத்தம்',
    status: ganaStatus,
    score: ganaScore,
    noteEn: `${bNak.gana} × ${gNak.gana}`,
    noteTa: `${bNak.ganaTa} × ${gNak.ganaTa}`,
  });

  // 3. Mahendram
  const mahendramOk = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakDist);
  items.push({
    id: 'mahendram',
    nameEn: 'Mahendram (Progeny)',
    nameTa: 'மகேந்திரப் பொருத்தம்',
    status: mahendramOk ? 'match' : 'mismatch',
    score: mahendramOk ? 1 : 0,
    noteEn: mahendramOk ? `Count ${nakDist} supports progeny & growth.` : `Count ${nakDist} is outside Mahendram slots.`,
    noteTa: mahendramOk ? `புத்திர விருத்தி மற்றும் குடும்ப வளர்ச்சி தரும்.` : `மகேந்திர எண்ணிக்கையில் (4,7,10,13...) இல்லை.`,
  });

  // 4. Sthree Dheergam
  const sthreeOk = nakDist > 13;
  const sthreePartial = nakDist >= 9 && nakDist <= 13;
  items.push({
    id: 'sthree-dheergam',
    nameEn: 'Sthree Dheergam (Prosperity)',
    nameTa: 'ஸ்திரீ தீர்க்கம்',
    status: sthreeOk ? 'match' : sthreePartial ? 'partial' : 'mismatch',
    score: sthreeOk ? 1 : sthreePartial ? 0.5 : 0,
    noteEn: `Distance is ${nakDist} stars from bride's star.`,
    noteTa: `பெண் நட்சத்திரத்தில் இருந்து ${nakDist}-வது நட்சத்திரம்.`,
  });

  // 5. Yoni
  const yoniEnemy = isYoniEnemy(bNak.yoni, gNak.yoni);
  const yoniSame = bNak.yoni === gNak.yoni;
  items.push({
    id: 'yoni',
    nameEn: 'Yoni (Intimacy & Harmony)',
    nameTa: 'யோனிப் பொருத்தம்',
    status: yoniEnemy ? 'mismatch' : yoniSame ? 'match' : 'partial',
    score: yoniEnemy ? 0 : yoniSame ? 1 : 0.5,
    noteEn: `${bNak.yoni} × ${gNak.yoni}${yoniEnemy ? ' (Natural enemies)' : ''}`,
    noteTa: `${YONI_TA[bNak.yoni] ?? bNak.yoni} × ${YONI_TA[gNak.yoni] ?? gNak.yoni}${yoniEnemy ? ' (பகை யோனி)' : ''}`,
  });

  // 6. Rasi (with Ekadhipatya / Friend exception)
  const bLord = bRasi.lord;
  const gLord = gRasi.lord;
  const lordsFriendly = bLord === gLord || GRAHAS[bLord].friends.includes(gLord);
  const rasiGood = [1, 3, 4, 7, 10, 11].includes(rasiDist);
  const rasiStatus: PoruthamItem['status'] = rasiGood ? 'match' : lordsFriendly ? 'partial' : 'mismatch';
  items.push({
    id: 'rasi',
    nameEn: 'Rasi (Moon Sign Harmony)',
    nameTa: 'ராசிப் பொருத்தம்',
    status: rasiStatus,
    score: rasiStatus === 'match' ? 1 : rasiStatus === 'partial' ? 0.5 : 0,
    noteEn: `${bRasi.en} → ${gRasi.en} (${rasiDist}th)${!rasiGood && lordsFriendly ? ' · Mitigated by friendly lords' : ''}`,
    noteTa: `${bRasi.ta} → ${gRasi.ta} (${rasiDist}-ம் ராசி)${!rasiGood && lordsFriendly ? ' · அதிபதி நட்பால் பரிகாரம்' : ''}`,
  });

  // 7. Rasiyathipathi
  const lordFriend = bLord === gLord || GRAHAS[bLord].friends.includes(gLord) || GRAHAS[gLord].friends.includes(bLord);
  const lordEnemy = GRAHAS[bLord].enemies.includes(gLord) && GRAHAS[gLord].enemies.includes(bLord);
  items.push({
    id: 'rasiyathipathi',
    nameEn: 'Rasiyathipathi (Lordship)',
    nameTa: 'ராசியாதிபதி பொருத்தம்',
    status: lordFriend ? 'match' : lordEnemy ? 'mismatch' : 'partial',
    score: lordFriend ? 1 : lordEnemy ? 0 : 0.5,
    noteEn: `${GRAHAS[bLord].en} & ${GRAHAS[gLord].en}`,
    noteTa: `${GRAHAS[bLord].ta} & ${GRAHAS[gLord].ta}`,
  });

  // 8. Vasyam (Exact Tamil table)
  const vasyaOk =
    VASYAM_MAP[brideRasiIdx]?.includes(groomRasiIdx) ||
    VASYAM_MAP[groomRasiIdx]?.includes(brideRasiIdx);
  items.push({
    id: 'vasyam',
    nameEn: 'Vasyam (Mutual Attraction)',
    nameTa: 'வசியப் பொருத்தம்',
    status: vasyaOk ? 'match' : 'mismatch',
    score: vasyaOk ? 1 : 0,
    noteEn: vasyaOk ? 'Mutual Rasi Vasyam attraction present.' : 'No direct Rasi Vasyam pair.',
    noteTa: vasyaOk ? 'இரு ராசிகளுக்கும் அந்நியோன்ய வசியம் உள்ளது.' : 'நேரடி ராசி வசியம் இல்லை.',
  });

  // 9. Rajju (Critical)
  const bRajju = RAJJU_GROUP[brideNakIdx];
  const gRajju = RAJJU_GROUP[groomNakIdx];
  const rajjuOk = bRajju !== gRajju;
  items.push({
    id: 'rajju',
    nameEn: 'Rajju (Longevity · Critical)',
    nameTa: 'ரஜ்ஜுப் பொருத்தம் (மிக முக்கியம்)',
    critical: true,
    status: rajjuOk ? 'match' : 'mismatch',
    score: rajjuOk ? 1 : 0,
    noteEn: rajjuOk ? `${bRajju} vs ${gRajju} Rajju — auspicious.` : `Same ${bRajju} Rajju — Rajju Dosham.`,
    noteTa: rajjuOk ? `${RAJJU_TA[bRajju]} ≠ ${RAJJU_TA[gRajju]} — உத்தமம்.` : `ஒரே ${RAJJU_TA[bRajju]} — ரஜ்ஜு தோஷம்.`,
  });

  // 10. Vedhai (Critical)
  const vedhaiConflict = isVedhaiPair(brideNakIdx, groomNakIdx);
  items.push({
    id: 'vedhai',
    nameEn: 'Vedhai (Obstruction Free · Critical)',
    nameTa: 'வேதைப் பொருத்தம் (முக்கியம்)',
    critical: true,
    status: !vedhaiConflict ? 'match' : 'mismatch',
    score: !vedhaiConflict ? 1 : 0,
    noteEn: !vedhaiConflict ? 'No Vedhai conflict between stars.' : 'Conflicting Vedhai pair — classically avoided.',
    noteTa: !vedhaiConflict ? 'வேதை தோஷம் இல்லை — நன்று.' : 'பகை வேதை நட்சத்திரங்கள் — தவிர்க்கவும்.',
  });

  const totalScore = Number(items.reduce((s, x) => s + x.score, 0).toFixed(1));
  const isMatched = totalScore >= 5.5 && rajjuOk && !vedhaiConflict;

  let verdictEn: PoruthamResult['verdictEn'] = 'Not Recommended';
  let verdictTa = 'பொருத்தம் குறைவு';
  if (totalScore >= 8 && rajjuOk && !vedhaiConflict) {
    verdictEn = 'Highly Recommended';
    verdictTa = 'மிக உத்தமமான பொருத்தம்';
  } else if (isMatched) {
    verdictEn = 'Recommended';
    verdictTa = 'பொருத்தமான ஜாதகம்';
  } else if (totalScore >= 4.5 && rajjuOk) {
    verdictEn = 'Moderate';
    verdictTa = 'நடுத்தர பொருத்தம்';
  }

  return {
    totalScore,
    maxScore: 10,
    isMatched,
    verdictEn,
    verdictTa,
    items,
    brideNakTa: bNak.ta,
    groomNakTa: gNak.ta,
    brideRasiTa: bRasi.ta,
    groomRasiTa: gRasi.ta,
  };
}

function evaluateSevvaiDosha(chart: FullChartResult): SevvaiDoshaCheck {
  const mars = chart.placements.find((p) => p.id === 'Ma')!;
  const moon = chart.placements.find((p) => p.id === 'Mo')!;
  const venus = chart.placements.find((p) => p.id === 'Ve')!;
  const jupiter = chart.placements.find((p) => p.id === 'Ju')!;

  const doshaHouses = [2, 4, 7, 8, 12];
  const hLagna = mars.house;
  const hMoon = ((mars.signIndex - moon.signIndex + 12) % 12) + 1;
  const hVenus = ((mars.signIndex - venus.signIndex + 12) % 12) + 1;

  const housesFrom: string[] = [];
  if (doshaHouses.includes(hLagna)) housesFrom.push(`லக்னம் ${hLagna}`);
  if (doshaHouses.includes(hMoon)) housesFrom.push(`சந்திரன் ${hMoon}`);
  if (doshaHouses.includes(hVenus)) housesFrom.push(`சுக்கிரன் ${hVenus}`);

  const hasDosha = housesFrom.length > 0;
  // Tamil Nadu Pariharam / Cancellation rules:
  // 1. Mars in Own sign (Aries/Scorpio) or Exalted (Capricorn)
  // 2. Cancer (3) or Leo (4) Lagna (Mars is Yogakaraka)
  // 3. Jupiter conjunct Mars or aspecting Mars
  const ownOrExalt = mars.dignity === 'Own sign' || mars.dignity === 'Exalted';
  const yogakarakaLagna = chart.ascendant.index === 3 || chart.ascendant.index === 4;
  const guruDrishti = jupiter.signIndex === mars.signIndex || jupiter.drishtiHouses.includes(mars.house);

  const cancelled = hasDosha && (ownOrExalt || yogakarakaLagna || guruDrishti);

  return {
    hasDosha: hasDosha && !cancelled,
    cancelled,
    housesFrom,
    noteEn: !hasDosha
      ? 'Free from Sevvai Dosham.'
      : cancelled
        ? `Sevvai in ${housesFrom.join(', ')} — neutralized by ${ownOrExalt ? 'own/exalted sign' : yogakarakaLagna ? 'Yogakaraka Lagna' : 'Jupiter aspect'}.`
        : `Sevvai Dosham present (${housesFrom.join(', ')}).`,
    noteTa: !hasDosha
      ? 'செவ்வாய் தோஷம் இல்லை.'
      : cancelled
        ? `செவ்வாய் (${housesFrom.join(', ')}) — ${ownOrExalt ? 'ஆட்சி/உச்சத்தால்' : yogakarakaLagna ? 'யோககாரக லக்னத்தால்' : 'குரு பார்வையால்'} தோஷ நிவர்த்தி.`
        : `செவ்வாய் தோஷம் உள்ளது (${housesFrom.join(', ')}).`,
  };
}

/**
 * Complete Birth-Data-Driven Tamil Marriage Matching (DOB + TOB + Place)
 * Computes both full charts, 10-Porutham, Sevvai Dosham + Pariharam, and Dasha Sandhi.
 */
export function computeFullMarriageMatch(brideInput: BirthInput, groomInput: BirthInput): PoruthamResult {
  const brideChart = castBirthChart(brideInput);
  const groomChart = castBirthChart(groomInput);

  const base = computeTenPorutham(
    brideChart.nakshatra.index,
    brideChart.moonSign.index,
    groomChart.nakshatra.index,
    groomChart.moonSign.index
  );

  const brideSevvai = evaluateSevvaiDosha(brideChart);
  const groomSevvai = evaluateSevvaiDosha(groomChart);

  // Mutual Sevvai cancellation ("Dosha Samam")
  const sevvaiCompatible =
    (!brideSevvai.hasDosha && !groomSevvai.hasDosha) ||
    (brideSevvai.hasDosha && groomSevvai.hasDosha);

  const sevvaiNoteTa = sevvaiCompatible
    ? brideSevvai.hasDosha && groomSevvai.hasDosha
      ? 'இருவருக்கும் செவ்வாய் தோஷம் உள்ளதால் தோஷ சமம் (பொருந்தும்).'
      : 'செவ்வாய் தோஷப் பொருத்தம் நன்றாக உள்ளது.'
    : 'ஒருவருக்கு மட்டும் செவ்வாய் தோஷம் உள்ளதால் ஜோதிட ஆலோசனை அவசியம்.';

  const sevvaiNoteEn = sevvaiCompatible
    ? brideSevvai.hasDosha && groomSevvai.hasDosha
      ? 'Both have Sevvai Dosham — mutually neutralized (Dosha Samam).'
      : 'Sevvai Dosham alignment is clear.'
    : 'One-sided Sevvai Dosham detected — consult an astrologer.';

  // Dasha Sandhi check (Mahadasha ends within 18 months of each other)
  const bEnd = new Date(brideChart.dasha.currentMahadasha.endIso).getTime();
  const gEnd = new Date(groomChart.dasha.currentMahadasha.endIso).getTime();
  const diffMonths = Math.abs(bEnd - gEnd) / (30.4375 * 86400 * 1000);
  const dashaSandhi = diffMonths < 18;

  const isMatched = base.isMatched && sevvaiCompatible;

  return {
    ...base,
    isMatched,
    brideChart,
    groomChart,
    sevvaiSummary: {
      bride: brideSevvai,
      groom: groomSevvai,
      compatible: sevvaiCompatible,
      noteEn: sevvaiNoteEn,
      noteTa: sevvaiNoteTa,
    },
    dashaSandhiNoteEn: dashaSandhi
      ? `Advisory: both current Mahadashas end within ${Math.round(diffMonths)} months of each other — a period of change for the couple.`
      : 'Current Mahadasha changeovers are well apart.',
    dashaSandhiNoteTa: dashaSandhi
      ? `குறிப்பு: இருவரின் நடப்பு மகா தசைகள் ${Math.round(diffMonths)} மாத இடைவெளியில் மாறுகின்றன — மாற்றக் காலம்.`
      : 'நடப்பு தசை மாற்றங்கள் நெருக்கமாக இல்லை.',
  };
}
