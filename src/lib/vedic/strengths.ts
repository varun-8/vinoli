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

export function getDignity(planet: PlanetId, signIndex: number): Dignity {
  const info = GRAHAS[planet];
  if (info.exaltSign === signIndex) return 'Exalted';
  if (info.debilSign === signIndex) return 'Debilitated';
  if (info.moolatrikona === signIndex) return 'Moolatrikona';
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

  // 1. Kuja Dosha (Sevvai Dosham)
  const marsHouse = byId.Ma.house;
  const kujaHouses = [2, 4, 7, 8, 12];
  const hasKuja = kujaHouses.includes(marsHouse);
  const marsOwnOrExalt = byId.Ma.dignity === 'Own sign' || byId.Ma.dignity === 'Exalted';
  yogas.push({
    id: 'kuja-dosha',
    nameEn: 'Kuja Dosha (Sevvai Dosham)',
    nameTa: 'செவ்வாய் தோஷம் (குஜ தோஷம்)',
    category: 'Dosha',
    present: hasKuja && !marsOwnOrExalt,
    severity: hasKuja ? (marsOwnOrExalt ? 'mild' : 'strong') : 'none',
    planets: ['Ma'],
    descriptionEn: hasKuja
      ? `Mars is in house ${marsHouse} from Lagna${marsOwnOrExalt ? ' (mitigated by own/exalted dignity)' : ''}.`
      : `Mars in house ${marsHouse} — free from Lagna Kuja Dosha.`,
    descriptionTa: hasKuja
      ? `லக்னத்தில் இருந்து ${marsHouse}-ம் வீட்டில் செவ்வாய் உள்ளார்${marsOwnOrExalt ? ' (ஆட்சி/உச்சத்தால் தோஷ நிவர்த்தி)' : ''}.`
      : `செவ்வாய் ${marsHouse}-ம் வீட்டில் உள்ளார் — செவ்வாய் தோஷம் இல்லை.`,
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

  // 5. Raja Yoga 10-Component Tracker (Kendra & Trikona lordships & dignity)
  const rajaComponents: RajaYogaComponent[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((idx) => {
    const houseSign = (lagnaSign + idx - 1) % 12;
    const lord = RASIS[houseSign].lord;
    const lordPlacement = byId[lord];
    const active =
      kendras.includes(lordPlacement.house) ||
      trikonas.includes(lordPlacement.house) ||
      lordPlacement.score >= 30;
    return {
      house: idx,
      labelEn: `H${idx} Lord (${lordPlacement.en})`,
      labelTa: `${idx}-ம் அதிபதி (${lordPlacement.ta})`,
      active,
    };
  });

  const activeCount = rajaComponents.filter((c) => c.active).length;
  yogas.push({
    id: 'raja-yoga',
    nameEn: 'Raja Yoga (Kendra–Trikona)',
    nameTa: 'ராஜயோகம் (கேந்திர-திரிகோண)',
    category: 'Raja',
    present: activeCount >= 5,
    planets: ['La', 'Ju', 'Su'],
    descriptionEn: `${activeCount} of 10 Raja Yoga structural components are active across Kendra and Trikona lords.`,
    descriptionTa: `10 ராஜயோக கூறுகளில் ${activeCount} கூறுகள் வலிமையுடன் செயல்படுகின்றன.`,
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
