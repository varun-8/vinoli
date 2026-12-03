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
  Me: [16, 20],
  Ju: [0, 10],
  Ve: [0, 15],
  Sa: [0, 20],
};

export function getDignity(planet: PlanetId, signIndex: number, degInSign?: number): Dignity {
  const info = GRAHAS[planet];
  if (info.exaltSign === signIndex) return 'Exalted';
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

export function isCombust(planet: PlanetId, lon: number, sunLon: number): boolean {
  const orb = GRAHAS[planet].combustOrb;
  if (!orb) return false;
  let diff = Math.abs(lon - sunLon);
  if (diff > 180) diff = 360 - diff;
  return diff <= orb;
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
  const kujaHouses = [2, 4, 7, 8, 12];
  const fromRef = (refSign: number) => ((byId.Ma.signIndex - refSign + 12) % 12) + 1;
  const marsFrom = [
    { ref: 'Lagna', refTa: 'லக்னம்', h: byId.Ma.house },
    { ref: 'Moon', refTa: 'சந்திரன்', h: fromRef(byId.Mo.signIndex) },
    { ref: 'Venus', refTa: 'சுக்கிரன்', h: fromRef(byId.Ve.signIndex) },
  ].filter((x) => kujaHouses.includes(x.h));
  const hasKuja = marsFrom.length > 0;
  const marsOwnOrExalt = byId.Ma.dignity === 'Own sign' || byId.Ma.dignity === 'Exalted' || byId.Ma.dignity === 'Moolatrikona';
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
      ? `Mars is in the 2/4/7/8/12 position from: ${kujaList}${marsOwnOrExalt ? ' (mitigated by own/exalted dignity)' : ''}.`
      : 'Mars is not in 2/4/7/8/12 from Lagna, Moon or Venus — free from Kuja Dosha.',
    descriptionTa: hasKuja
      ? `செவ்வாய் ${kujaListTa} ஆகியவற்றிலிருந்து 2/4/7/8/12-ல் உள்ளார்${marsOwnOrExalt ? ' (ஆட்சி/உச்சத்தால் தோஷ நிவர்த்தி)' : ''}.`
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
