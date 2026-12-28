import { GRAHAS, GrahaId, PlanetId, RASIS } from './constants';

export type Dignity =
  | 'Exalted'
  | 'Moolatrikona'
  | 'Own sign'
  | 'Friendly'
  | 'Neutral'
  | 'Enemy'
  | 'Debilitated';

export const DIGNITY_TA: Record<Dignity, string> = {
  Exalted: 'உச்சம்',
  Moolatrikona: 'மூலத்திரிகோணம்',
  'Own sign': 'ஆட்சி',
  Friendly: 'நட்பு',
  Neutral: 'சமம்',
  Enemy: 'பகை',
  Debilitated: 'நீசம்',
};

export interface GrahaPlacement {
  id: GrahaId;
  en: string;
  ta: string;
  taShort: string;
  color: string;
  longitude: number;
  signIndex: number; // 0..11
  signEn: string;
  signTa: string;
  degInSign: number;
  degFormatted: string;
  house: number; // 1..12 from Lagna
  nakshatraIndex: number;
  pada: number;
  retrograde: boolean;
  combust: boolean;
  dignity: Dignity;
  dignityTa: string;
  drishtiHouses: number[]; // 1..12
  subhatvam: number;
  papatvam: number;
  sukshuma: number;
  score: number;
  verdict: 'Strong' | 'Stable' | 'Mixed' | 'Burdened';
  verdictTa: string;
}

export interface YogaItem {
  id: string;
  nameEn: string;
  nameTa: string;
  category: 'Raja' | 'Mahapurusha' | 'Dhana' | 'Dosha' | 'Combustion';
  present: boolean;
  severity?: 'strong' | 'mild' | 'none';
  planets: GrahaId[];
  descriptionEn: string;
  descriptionTa: string;
}

export interface RajaYogaComponent {
  house: number;
  labelEn: string;
  labelTa: string;
  active: boolean;
}

// Moolatrikona degree ranges within the moolatrikona sign (BPHS). The rest of that sign is Own sign.
const MOOLATRIKONA_RANGE: Partial<Record<PlanetId, [number, number]>> = {
  Su: [0, 20],
  Mo: [3, 30],
  Ma: [0, 12],
  Me: [15, 20],
  Ju: [0, 10],
  Ve: [0, 15],
  Sa: [0, 20],
};

export function getDignity(planet: PlanetId, signIndex: number, degInSign?: number): Dignity {
  const info = GRAHAS[planet];
  // BPHS 3.51–54. Moon and Mercury share exaltation and moolatrikona
  // signs. Retain sign-only behaviour when no divisional degree is available.
  if (info.exaltSign === signIndex && (degInSign === undefined || info.moolatrikona !== signIndex ||
      degInSign < (MOOLATRIKONA_RANGE[planet]?.[0] ?? 30))) return 'Exalted';
  if (info.debilSign === signIndex) return 'Debilitated';
  if (info.moolatrikona === signIndex) {
    const range = MOOLATRIKONA_RANGE[planet];
    // Without a degree (e.g. divisional use) fall back to treating the sign as moolatrikona.
    if (!range || degInSign === undefined || (degInSign >= range[0] && degInSign < range[1])) {
      return 'Moolatrikona';
    }
    return 'Own sign';
  }
  if (info.ownSigns.includes(signIndex)) return 'Own sign';

  const signLord = RASIS[signIndex].lord;
  if (info.friends.includes(signLord)) return 'Friendly';
  if (info.enemies.includes(signLord)) return 'Enemy';
  return 'Neutral';
}

const DEEP_EXALT: Record<Exclude<PlanetId, 'Ra' | 'Ke'>, number> = { Su: 10, Mo: 33, Ma: 298, Me: 165, Ju: 95, Ve: 357, Sa: 200 };

/** BPHS 27. Angular component only, in virupas. Never a total Shadbala. */
export function uchchaBala(planet: keyof typeof DEEP_EXALT, longitude: number) {
  const distance = ((longitude - DEEP_EXALT[planet]) % 360 + 360) % 360;
  return Math.abs(180 - distance) / 3;
}

export function isCombust(planet: PlanetId, lon: number, sunLon: number): boolean {
  const orb = GRAHAS[planet].combustOrb;
  if (!orb) return false;
  let diff = Math.abs(lon - sunLon);
  if (diff > 180) diff = 360 - diff;
  return diff <= orb;
}

// ---- Tamil-tradition Sevvai (Kuja) Dosham exceptions (vidhi-vilakku) --------------------------------
// Source: Tamil almanac articles (e.g. Vikatan Sakthi "செவ்வாய் தோஷம் விதிவிலக்குகள்"):
//  • Cancer / Leo Lagna – no dosham whatever the house
//  • Mars in Aries, Scorpio (own), Capricorn (exalted), Cancer, Leo, Pisces; also Aquarius (the source's "6 signs" + Leo/Aquarius rule;
//    Sagittarius only cancels the 8th-house case below)
//  • House-wise (from Lagna): 2nd in Gemini/Virgo · 4th in Aries/Scorpio · 7th in Cancer/Capricorn ·
//    8th in Sagittarius/Pisces · 12th in Taurus/Libra · 8th/12th with Mars in Aries, Leo or Scorpio
//  • Mars conjunct Jupiter / Moon / Mercury / Sun / Saturn / Ketu, or aspected by Jupiter, Mercury, Sun, Saturn, Ketu
//  • Lord of Mars's sign placed in 1/4/5/7/9/10 from Lagna
export const KUJA_HOUSES = [2, 4, 7, 8, 12];
const KUJA_FREE_SIGNS = [0, 3, 4, 7, 9, 10, 11];
const KUJA_HOUSE_SIGNS: Record<number, number[]> = {
  2: [2, 5],
  4: [0, 7],
  7: [3, 9],
  8: [8, 11, 0, 4, 7],
  12: [1, 6, 0, 4, 7],
};

export function kujaDoshaException(
  placements: GrahaPlacement[],
  lagnaSign: number
): { en: string; ta: string } | null {
  const byId = (id: string) => placements.find((p) => p.id === id)!;
  const mars = byId('Ma');
  const sameSign = (id: string) => byId(id).signIndex === mars.signIndex;
  const aspects = (id: string) => byId(id).drishtiHouses.includes(mars.house);
  const touches = (id: string) => sameSign(id) || aspects(id);
  const lordOfMarsSign = placements.find((p) => p.id === RASIS[mars.signIndex].lord);

  if (lagnaSign === 3 || lagnaSign === 4) return { en: 'Cancer/Leo Lagna', ta: 'கடக / சிம்ம லக்னம்' };
  if (KUJA_FREE_SIGNS.includes(mars.signIndex))
    return {
      en: `Mars in ${mars.signEn} (own / exalted / friendly sign)`,
      ta: `செவ்வாய் ${mars.signTa}யில் (ஆட்சி / உச்சம் / நட்பு வீடு)`,
    };
  if (KUJA_HOUSES.includes(mars.house) && KUJA_HOUSE_SIGNS[mars.house]?.includes(mars.signIndex))
    return { en: `House ${mars.house} exception (Mars in ${mars.signEn})`, ta: `${mars.house}-ம் இட விதிவிலக்கு (${mars.signTa})` };
  if (touches('Ju')) return { en: 'Jupiter conjunct / aspecting Mars', ta: 'குரு சேர்க்கை / பார்வை' };
  if (sameSign('Mo')) return { en: 'Moon conjunct Mars', ta: 'சந்திரன் சேர்க்கை' };
  if (touches('Me')) return { en: 'Mercury conjunct / aspecting Mars', ta: 'புதன் சேர்க்கை / பார்வை' };
  if (touches('Su')) return { en: 'Sun conjunct / aspecting Mars', ta: 'சூரியன் சேர்க்கை / பார்வை' };
  if (touches('Sa') || touches('Ke')) return { en: 'Saturn / Ketu conjunct or aspecting Mars', ta: 'சனி / கேது சேர்க்கை / பார்வை' };
  if (lordOfMarsSign && [1, 4, 5, 7, 9, 10].includes(lordOfMarsSign.house))
    return {
      en: `Lord of Mars's sign (${lordOfMarsSign.en}) is in house ${lordOfMarsSign.house}`,
      ta: `செவ்வாய் நிற்கும் ராசி அதிபதி ${lordOfMarsSign.house}-ம் இடத்தில்`,
    };
  return null;
}

export function computeStrengthsAndYogas(placements: GrahaPlacement[]): {
  scored: GrahaPlacement[];
  strongest: GrahaPlacement;
  weakest: GrahaPlacement;
  yogas: YogaItem[];
  rajaComponents: RajaYogaComponent[];
} {
  const lagnaSign = placements.find((p) => p.id === 'La')?.signIndex ?? 0;
  const kendras = [1, 4, 7, 10];
  const trikonas = [1, 5, 9];
  const dusthanas = [6, 8, 12];

  const scored = placements.map((p) => {
    if (p.id === 'La') return p;

    let sub = GRAHAS[p.id].naturalBenefic ? 35 : 15;
    let pap = GRAHAS[p.id].naturalBenefic ? 10 : 28;
    let suk = 0;

    // Dignity contribution
    if (p.dignity === 'Exalted') { sub += 35; suk += 12; }
    else if (p.dignity === 'Moolatrikona') { sub += 28; suk += 8; }
    else if (p.dignity === 'Own sign') { sub += 25; suk += 6; }
    else if (p.dignity === 'Friendly') { sub += 15; }
    else if (p.dignity === 'Enemy') { pap += 15; }
    else if (p.dignity === 'Debilitated') { pap += 28; suk -= 10; }

    // House placement
    if (kendras.includes(p.house) || trikonas.includes(p.house)) sub += 15;
    if (dusthanas.includes(p.house)) pap += 16;

    // Retrograde & Combustion
    if (p.retrograde && p.id !== 'Ra' && p.id !== 'Ke') suk += 8;
    if (p.combust) { pap += 18; suk -= 8; }

    // Benefic aspects from Jupiter / Venus
    const jupiter = placements.find((x) => x.id === 'Ju');
    if (jupiter && jupiter.id !== p.id && jupiter.drishtiHouses.includes(p.house)) {
      sub += 18;
    }

    const score = Math.round(sub - pap + suk);
    let verdict: GrahaPlacement['verdict'] = 'Mixed';
    let verdictTa = 'சமநிலை';
    if (score >= 45) { verdict = 'Strong'; verdictTa = 'வலிமை'; }
    else if (score >= 20) { verdict = 'Stable'; verdictTa = 'நலம்'; }
    else if (score < 0) { verdict = 'Burdened'; verdictTa = 'பலவீனம்'; }

    return {
      ...p,
      subhatvam: sub,
      papatvam: pap,
      sukshuma: suk,
      score,
      verdict,
      verdictTa,
    };
  });

  const planetsOnly = scored.filter((p) => p.id !== 'La');
  const sorted = [...planetsOnly].sort((a, b) => b.score - a.score);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];

  const byId = Object.fromEntries(scored.map((p) => [p.id, p])) as Record<GrahaId, GrahaPlacement>;
  const yogas: YogaItem[] = [];

  // 1. Kuja Dosha (Sevvai Dosham) — Mars in 2/4/7/8/12 from Lagna, Moon or Venus
  const kujaHouses = KUJA_HOUSES;
  const fromRef = (refSign: number) => ((byId.Ma.signIndex - refSign + 12) % 12) + 1;
  const marsFrom = [
    { ref: 'Lagna', refTa: 'லக்னம்', h: byId.Ma.house },
    { ref: 'Moon', refTa: 'சந்திரன்', h: fromRef(byId.Mo.signIndex) },
    { ref: 'Venus', refTa: 'சுக்கிரன்', h: fromRef(byId.Ve.signIndex) },
  ].filter((x) => kujaHouses.includes(x.h));
  const hasKuja = marsFrom.length > 0;
  const kujaException = hasKuja ? kujaDoshaException(scored, byId.La.signIndex) : null;
  const marsOwnOrExalt = kujaException !== null;
  const kujaList = marsFrom.map((x) => `${x.ref} ${x.h}`).join(', ');
  const kujaListTa = marsFrom.map((x) => `${x.refTa} ${x.h}`).join(', ');
  yogas.push({
    id: 'kuja-dosha',
    nameEn: 'Kuja Dosha (Sevvai Dosham)',
    nameTa: 'செவ்வாய் தோஷம் (குஜ தோஷம்)',
    category: 'Dosha',
    present: hasKuja && !marsOwnOrExalt,
    severity: hasKuja ? (marsOwnOrExalt ? 'mild' : 'strong') : 'none',
    planets: ['Ma'],
    descriptionEn: hasKuja
      ? `Mars is in the 2/4/7/8/12 position from: ${kujaList}${marsOwnOrExalt ? ` (cancelled per Tamil tradition: ${kujaException?.en})` : ''}.`
      : 'Mars is not in 2/4/7/8/12 from Lagna, Moon or Venus — free from Kuja Dosha.',
    descriptionTa: hasKuja
      ? `செவ்வாய் ${kujaListTa} ஆகியவற்றிலிருந்து 2/4/7/8/12-ல் உள்ளார்${marsOwnOrExalt ? ` (தோஷ நிவர்த்தி: ${kujaException?.ta})` : ''}.`
      : 'லக்னம், சந்திரன், சுக்கிரனில் இருந்து 2/4/7/8/12-ல் செவ்வாய் இல்லை — செவ்வாய் தோஷம் இல்லை.',
  });

  // 2. Pancha Mahapurusha Yogas
  const mahapurushaSpecs: { id: PlanetId; en: string; ta: string }[] = [
    { id: 'Ma', en: 'Ruchaka Yoga', ta: 'ருசக யோகம்' },
    { id: 'Me', en: 'Bhadra Yoga', ta: 'பத்ர யோகம்' },
    { id: 'Ju', en: 'Hamsa Yoga', ta: 'ஹம்ச யோகம்' },
    { id: 'Ve', en: 'Malavya Yoga', ta: 'மாளவ்ய யோகம்' },
    { id: 'Sa', en: 'Sasa Yoga', ta: 'சச யோகம்' },
  ];
  for (const spec of mahapurushaSpecs) {
    const p = byId[spec.id];
    const ok =
      kendras.includes(p.house) &&
      (p.dignity === 'Exalted' || p.dignity === 'Own sign' || p.dignity === 'Moolatrikona');
    if (ok) {
      yogas.push({
        id: `mahapurusha-${spec.id}`,
        nameEn: spec.en,
        nameTa: spec.ta,
        category: 'Mahapurusha',
        present: true,
        planets: [spec.id],
        descriptionEn: `${p.en} in ${p.dignity.toLowerCase()} state in Kendra house ${p.house}.`,
        descriptionTa: `${p.ta} கேந்திர (${p.house}-ம்) வீட்டில் ${p.dignityTa} பெற்றுள்ளார்.`,
      });
    }
  }

  // 3. Gajakesari Yoga (Jupiter in Kendra from Moon)
  const moonToJu = ((byId.Ju.signIndex - byId.Mo.signIndex + 12) % 12) + 1;
  if (kendras.includes(moonToJu)) {
    yogas.push({
      id: 'gajakesari',
      nameEn: 'Gajakesari Yoga',
      nameTa: 'கஜகேசரி யோகம்',
      category: 'Dhana',
      present: true,
      planets: ['Mo', 'Ju'],
      descriptionEn: `Jupiter is in house ${moonToJu} (Kendra) from the natal Moon, conferring wisdom and respect.`,
      descriptionTa: `சந்திரனில் இருந்து குரு ${moonToJu}-ம் கேந்திரத்தில் உள்ளார் — புகழ், ஞானம் தரும் யோகம்.`,
    });
  }

  // 4. Budhaditya Yoga (Sun + Mercury same sign)
  if (byId.Su.signIndex === byId.Me.signIndex) {
    yogas.push({
      id: 'budhaditya',
      nameEn: 'Budhaditya Yoga',
      nameTa: 'புதாதித்ய யோகம்',
      category: 'Dhana',
      present: true,
      planets: ['Su', 'Me'],
      descriptionEn: `Sun and Mercury conjoin in ${byId.Su.signEn}${byId.Me.combust ? ' (Mercury combust — partial effect)' : ''}.`,
      descriptionTa: `சூரியனும் புதனும் ${byId.Su.signTa} ராசியில் இணைந்துள்ளனர் — நுண்ணறிவு யோகம்.`,
    });
  }

  // 5. Raja Yoga — a kendra lord and a trikona lord must be *connected*
  // (conjunction, exchange, or aspect); a single planet ruling both is a Yogakaraka.
  const lordOfHouse = (h: number): PlanetId => RASIS[(lagnaSign + h - 1) % 12].lord as PlanetId;
  const kendraLords = new Set<PlanetId>([1, 4, 7, 10].map(lordOfHouse));
  const trikonaLords = new Set<PlanetId>([1, 5, 9].map(lordOfHouse));

  const connection = (a: PlanetId, b: PlanetId): 'conjunction' | 'exchange' | 'aspect' | null => {
    const pa = byId[a];
    const pb = byId[b];
    if (pa.signIndex === pb.signIndex) return 'conjunction';
    if (RASIS[pa.signIndex].lord === b && RASIS[pb.signIndex].lord === a) return 'exchange';
    if (pa.drishtiHouses.includes(pb.house) || pb.drishtiHouses.includes(pa.house)) return 'aspect';
    return null;
  };

  const rajaPairs: { a: PlanetId; b: PlanetId; kind: string }[] = [];
  const seen = new Set<string>();
  kendraLords.forEach((k) => {
    trikonaLords.forEach((tr) => {
      if (k === tr) return;
      const key = [k, tr].sort().join('-');
      if (seen.has(key)) return;
      seen.add(key);
      const kind = connection(k, tr);
      if (kind) rajaPairs.push({ a: k, b: tr, kind });
    });
  });
  // Yogakaraka: owns a kendra (4/7/10) and a trikona (5/9) at the same time
  const yogakarakas = Array.from(new Set([4, 7, 10].map(lordOfHouse))).filter((p) =>
    [5, 9].map(lordOfHouse).includes(p)
  );
  const yogakarakaWell = yogakarakas.filter((p) => !['Debilitated'].includes(byId[p].dignity) && !byId[p].combust);

  // Tracker: is each of the 10 house lords well placed (kendra / trikona / strong)?
  const rajaComponents: RajaYogaComponent[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((idx) => {
    const lordPlacement = byId[lordOfHouse(idx)];
    const active =
      kendras.includes(lordPlacement.house) || trikonas.includes(lordPlacement.house) || lordPlacement.score >= 30;
    return {
      house: idx,
      labelEn: `H${idx} Lord (${lordPlacement.en})`,
      labelTa: `${idx}-ம் அதிபதி (${lordPlacement.ta})`,
      active,
    };
  });

  const kindEn: Record<string, string> = { conjunction: 'conjoined', exchange: 'in exchange', aspect: 'in aspect' };
  const kindTa: Record<string, string> = { conjunction: 'இணைவு', exchange: 'பரிவர்த்தனை', aspect: 'பார்வை' };
  const rajaPresent = rajaPairs.length > 0 || yogakarakaWell.length > 0;
  const pairsEn = rajaPairs.map((p) => `${byId[p.a].en}–${byId[p.b].en} (${kindEn[p.kind]})`);
  const pairsTa = rajaPairs.map((p) => `${byId[p.a].ta}–${byId[p.b].ta} (${kindTa[p.kind]})`);
  yogakarakaWell.forEach((p) => {
    pairsEn.push(`${byId[p].en} (Yogakaraka)`);
    pairsTa.push(`${byId[p].ta} (யோககாரகன்)`);
  });
  yogas.push({
    id: 'raja-yoga',
    nameEn: 'Raja Yoga (Kendra–Trikona)',
    nameTa: 'ராஜயோகம் (கேந்திர-திரிகோண)',
    category: 'Raja',
    present: rajaPresent,
    planets: Array.from(new Set(rajaPairs.flatMap((p) => [p.a, p.b]).concat(yogakarakaWell))),
    descriptionEn: rajaPresent
      ? `Kendra and Trikona lords are connected: ${pairsEn.join('; ')}.`
      : 'No kendra lord is connected to a trikona lord by conjunction, exchange or aspect.',
    descriptionTa: rajaPresent
      ? `கேந்திர, திரிகோண அதிபதிகள் தொடர்பு: ${pairsTa.join('; ')}.`
      : 'கேந்திர அதிபதிக்கும் திரிகோண அதிபதிக்கும் இணைவு, பரிவர்த்தனை, பார்வை தொடர்பு இல்லை.',
  });

  // 6. Combustions
  const combustPlanets = planetsOnly.filter((p) => p.combust);
  if (combustPlanets.length > 0) {
    yogas.push({
      id: 'combustion',
      nameEn: 'Planetary Combustion (Asthangatham)',
      nameTa: 'கிரக அஸ்தங்கதம்',
      category: 'Combustion',
      present: true,
      planets: combustPlanets.map((p) => p.id),
      descriptionEn: `${combustPlanets.map((p) => p.en).join(', ')} close to Sun.`,
      descriptionTa: `${combustPlanets.map((p) => p.ta).join(', ')} சூரியனுக்கு அருகில் அஸ்தங்கதம் அடைந்துள்ளார்.`,
    });
  }

  return { scored, strongest, weakest, yogas, rajaComponents };
}
