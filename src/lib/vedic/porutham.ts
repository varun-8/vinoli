import { BirthInput, castBirthChart, FullChartResult } from './chart';
import { GRAHAS, NAKSHATRAS, RASIS, YONI_TA } from './constants';
import { KUJA_HOUSES, kujaDoshaException } from './strengths';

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

// What a shared Rajju is said to harm (classical Tamil reading).
const RAJJU_HARM: Record<string, { en: string; ta: string }> = {
  Siro: { en: "the husband's life", ta: 'கணவன் ஆயுள்' },
  Kanta: { en: "the wife's life", ta: 'மனைவி ஆயுள்' },
  Nabhi: { en: 'children and family line', ta: 'குழந்தை பாக்கியம்' },
  Kati: { en: 'wealth and prosperity', ta: 'செல்வ வளம்' },
  Pada: { en: 'stability — wandering and separation', ta: 'நிலைத்தன்மை — அலைச்சல், பிரிவு' },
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

// Tamil Rasi Vasyam table, read from the bride's rasi to the groom's rasi
// (Vikatan "வசியப்பொருத்தம்", Dheivegam "எந்த ராசிக்காரருக்கு யாரோடு வசிய பொருத்தம்").
const VASYAM_MAP: Record<number, number[]> = {
  0: [4, 7],   // Mesha -> Simha, Vrischika
  1: [3, 6],   // Rishabha -> Kataka, Tula
  2: [5],      // Mithuna -> Kanya
  3: [7, 8],   // Kataka -> Vrischika, Dhanus
  4: [9],      // Simha -> Makara
  5: [1, 11],  // Kanya -> Rishabha, Meena
  6: [9],      // Tula -> Makara
  7: [3, 5],   // Vrischika -> Kataka, Kanya
  8: [11],     // Dhanus -> Meena
  9: [10],     // Makara -> Kumbha
  10: [11],    // Kumbha -> Meena
  11: [9],     // Meena -> Makara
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
  ) { ganaStatus = 'partial'; ganaScore = 0.5; } // Tamil tables: Deva–Manushya is madhyamam (acceptable), not uttamam
  items.push({
    id: 'ganam',
    nameEn: 'Ganam (Temperament)',
    nameTa: 'கணப் பொருத்தம்',
    status: ganaStatus,
    score: ganaScore,
    noteEn: `${bNak.gana} × ${gNak.gana}${ganaStatus === 'match' ? ' — same temperament' : ganaStatus === 'partial' ? ' — Deva with Manushya is acceptable (madhyamam)' : ' — Rakshasa with another gana clashes in temperament'}`,
    noteTa: `${bNak.ganaTa} × ${gNak.ganaTa}${ganaStatus === 'match' ? ' — ஒத்த குணம்' : ganaStatus === 'partial' ? ' — தேவ–மனித கணம் மத்திமம் (ஏற்கலாம்)' : ' — ராட்சச கணம் மற்ற கணத்துடன் குணத்தில் மாறுபடும்'}`,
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

  // 4. Sthree Dheergam — groom's star must be MORE than 13 stars from the bride's (13-க்கு மேல்)
  const sthreeOk = nakDist > 13;
  items.push({
    id: 'sthree-dheergam',
    nameEn: 'Sthree Dheergam (Prosperity)',
    nameTa: 'ஸ்திரீ தீர்க்கம்',
    status: sthreeOk ? 'match' : 'mismatch',
    score: sthreeOk ? 1 : 0,
    noteEn: sthreeOk
      ? `Groom's star is ${nakDist} stars from the bride's (more than 13) — prosperity for the bride.`
      : `Only ${nakDist} stars from the bride's star — needs to be more than 13.`,
    noteTa: sthreeOk
      ? `பெண் நட்சத்திரத்தில் இருந்து ${nakDist}-வது (13-க்கு மேல்) — செல்வ வளம், நீடித்த வாழ்வு.`
      : `பெண் நட்சத்திரத்தில் இருந்து ${nakDist}-வது — 13-க்கு மேல் இருக்க வேண்டும்.`,
  });

  // 5. Yoni
  const yoniEnemy = isYoniEnemy(bNak.yoni, gNak.yoni);
  const yoniSame = bNak.yoni === gNak.yoni;
  items.push({
    id: 'yoni',
    nameEn: 'Yoni (Intimacy & Harmony)',
    nameTa: 'யோனிப் பொருத்தம்',
    status: yoniEnemy ? 'mismatch' : 'match',
    score: yoniEnemy ? 0 : 1,
    noteEn: `${bNak.yoni} × ${gNak.yoni}${yoniEnemy ? ' (Natural enemies)' : yoniSame ? ' (Same yoni — excellent)' : ' (Not enemies — acceptable)'}`,
    noteTa: `${YONI_TA[bNak.yoni] ?? bNak.yoni} × ${YONI_TA[gNak.yoni] ?? gNak.yoni}${yoniEnemy ? ' (பகை யோனி)' : yoniSame ? ' (ஒரே யோனி — உத்தமம்)' : ' (பகை இல்லை — பொருந்தும்)'}`,
  });

  // 6. Rasi — counted from the bride's rasi (Tamil): 1 & 7 best (but not Simha–Kumbha / Kataka–Makara as 7th),
  //    3/4/10/11 good, 5/9 average (சுமார்), 2/6/8/12 avoided unless the two rasi lords are friends.
  const bLord = bRasi.lord;
  const gLord = gRasi.lord;
  const lordsFriendly = bLord === gLord || GRAHAS[bLord].friends.includes(gLord) || GRAHAS[gLord].friends.includes(bLord);
  const enemyPair7 =
    rasiDist === 7 &&
    ((brideRasiIdx === 4 && groomRasiIdx === 10) || (brideRasiIdx === 10 && groomRasiIdx === 4) ||
      (brideRasiIdx === 3 && groomRasiIdx === 9) || (brideRasiIdx === 9 && groomRasiIdx === 3));
  const rasiBad = [2, 6, 8, 12].includes(rasiDist);
  const rasiAvg = [5, 9].includes(rasiDist);
  const rasiStatus: PoruthamItem['status'] = enemyPair7
    ? 'mismatch'
    : rasiBad
      ? lordsFriendly ? 'partial' : 'mismatch'
      : rasiAvg ? 'partial' : 'match';
  items.push({
    id: 'rasi',
    nameEn: 'Rasi (Moon Sign Harmony)',
    nameTa: 'ராசிப் பொருத்தம்',
    status: rasiStatus,
    score: rasiStatus === 'match' ? 1 : rasiStatus === 'partial' ? 0.5 : 0,
    noteEn: `${bRasi.en} → ${gRasi.en} (${rasiDist}th)${enemyPair7 ? ' · 7th but enemy-lord pair' : rasiBad && lordsFriendly ? ' · Mitigated by friendly lords' : rasiAvg ? ' · Average' : ''}`,
    noteTa: `${bRasi.ta} → ${gRasi.ta} (${rasiDist}-ம் ராசி)${enemyPair7 ? ' · 7-ம் ராசி ஆனால் பகை அதிபதிகள்' : rasiBad && lordsFriendly ? ' · அதிபதி நட்பால் பரிகாரம்' : rasiAvg ? ' · சுமார்' : ''}`,
  });

  // 7. Rasiyathipathi — the two rasi lords must be friends or neutral to each other; any enmity fails (Tamil)
  const lordEnemy = bLord !== gLord && (GRAHAS[bLord].enemies.includes(gLord) || GRAHAS[gLord].enemies.includes(bLord));
  items.push({
    id: 'rasiyathipathi',
    nameEn: 'Rasiyathipathi (Lordship)',
    nameTa: 'ராசியாதிபதி பொருத்தம்',
    status: lordEnemy ? 'mismatch' : 'match',
    score: lordEnemy ? 0 : 1,
    noteEn: `${GRAHAS[bLord].en} & ${GRAHAS[gLord].en}${lordEnemy ? ' (enmity between lords)' : bLord === gLord ? ' (same lord)' : ' (friends / neutral)'}`,
    noteTa: `${GRAHAS[bLord].ta} & ${GRAHAS[gLord].ta}${lordEnemy ? ' (அதிபதிகள் பகை)' : bLord === gLord ? ' (ஒரே அதிபதி)' : ' (நட்பு / சமம்)'}`,
  });

  // 8. Vasyam (Exact Tamil table)
  const vasyaOk = VASYAM_MAP[brideRasiIdx]?.includes(groomRasiIdx);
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
    noteEn: rajjuOk ? `${bRajju} vs ${gRajju} Rajju — different, auspicious.` : `Both in ${bRajju} Rajju — Rajju Dosham, said to harm ${RAJJU_HARM[bRajju].en}.`,
    noteTa: rajjuOk ? `${RAJJU_TA[bRajju]} ≠ ${RAJJU_TA[gRajju]} — உத்தமம்.` : `இருவரும் ${RAJJU_TA[bRajju]} — ரஜ்ஜு தோஷம்; ${RAJJU_HARM[bRajju].ta} பாதிக்கும் என்பர்.`,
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
  const isMatched = totalScore >= 6 && rajjuOk && !vedhaiConflict;

  let verdictEn: PoruthamResult['verdictEn'] = 'Not Recommended';
  let verdictTa = 'பொருத்தம் குறைவு';
  if (totalScore >= 8 && rajjuOk && !vedhaiConflict) {
    verdictEn = 'Highly Recommended';
    verdictTa = 'மிக உத்தமமான பொருத்தம்';
  } else if (isMatched) {
    verdictEn = 'Recommended';
    verdictTa = 'பொருத்தமான ஜாதகம்';
  } else if (totalScore >= 4.5 && rajjuOk && !vedhaiConflict) {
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

export function evaluateSevvaiDosha(chart: FullChartResult): SevvaiDoshaCheck {
  const byId = (id: string) => chart.placements.find((p) => p.id === id)!;
  const mars = byId('Ma');
  const moon = byId('Mo');
  const venus = byId('Ve');

  const hLagna = mars.house;
  const hMoon = ((mars.signIndex - moon.signIndex + 12) % 12) + 1;
  const hVenus = ((mars.signIndex - venus.signIndex + 12) % 12) + 1;

  const housesFrom: string[] = [];
  if (KUJA_HOUSES.includes(hLagna)) housesFrom.push(`லக்னம் ${hLagna}`);
  if (KUJA_HOUSES.includes(hMoon)) housesFrom.push(`சந்திரன் ${hMoon}`);
  if (KUJA_HOUSES.includes(hVenus)) housesFrom.push(`சுக்கிரன் ${hVenus}`);
  const hasDosha = housesFrom.length > 0;
  const housesFromEn = housesFrom
    .map((x) => x.replace('லக்னம்', 'Lagna').replace('சந்திரன்', 'Moon').replace('சுக்கிரன்', 'Venus'))
    .join(', ');

  const exception = hasDosha ? kujaDoshaException(chart.placements, chart.ascendant.index) : null;
  const reasonEn = exception?.en ?? '';
  const reasonTa = exception?.ta ?? '';
  const cancelled = hasDosha && reasonEn !== '';

  return {
    hasDosha: hasDosha && !cancelled,
    cancelled,
    housesFrom,
    noteEn: !hasDosha
      ? 'Free from Sevvai Dosham.'
      : cancelled
        ? `Sevvai in house ${housesFromEn} — cancelled: ${reasonEn}.`
        : `Sevvai Dosham present (house ${housesFromEn}).`,
    noteTa: !hasDosha
      ? 'செவ்வாய் தோஷம் இல்லை.'
      : cancelled
        ? `செவ்வாய் (${housesFrom.join(', ')}) — தோஷ நிவர்த்தி: ${reasonTa}.`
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
