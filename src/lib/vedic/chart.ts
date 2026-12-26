import { nakshatraAtLongitude } from './zodiacSegments';
import { AshtakavargaResult, computeAshtakavarga } from './ashtakavarga';
import { AyanamsaType, GRAHAS, NAKSHATRAS, PlanetId, RASIS } from './constants';
import { computeVimshottariDasha, VimshottariResult } from './dasha';
import { computeAllShodasavarga, DivisionalChartResult } from './divisional';
import {
  getAyanamsa,
  getJulianDay,
  getSiderealAscendant,
  getSiderealPlanetPosition,
  localDateTimeToUtc,
} from './ephemeris';
import {
  computeShaniTransitPhase,
  computeTarabala,
  ShaniPhaseResult,
  TarabalaResult,
} from './findings';
import {
  computeStrengthsAndYogas,
  DIGNITY_TA,
  getDignity,
  GrahaPlacement,
  isCombust,
  RajaYogaComponent,
  YogaItem,
} from './strengths';

export interface BirthInput {
  name: string;
  gender?: 'male' | 'female' | 'other';
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  unknownTime?: boolean;
  place: string;
  lat: number;
  lng: number;
  timezone: string;
  ayanamsa?: AyanamsaType;
}

export interface FullChartResult {
  input: BirthInput;
  utcIso: string;
  ayanamsaDeg: number;
  lagna: GrahaPlacement;
  sunSign: { index: number; en: string; ta: string; symbol: string };
  moonSign: { index: number; en: string; ta: string; symbol: string };
  ascendant: { index: number; en: string; ta: string; symbol: string };
  nakshatra: { index: number; en: string; ta: string; pada: number; lord: PlanetId };
  placements: GrahaPlacement[];
  strongest: GrahaPlacement;
  weakest: GrahaPlacement;
  yogas: YogaItem[];
  rajaComponents: RajaYogaComponent[];
  shodasavarga: DivisionalChartResult[];
  dasha: VimshottariResult;
  ashtakavarga: AshtakavargaResult;
  tarabalaToday: TarabalaResult;
  shaniPhase: ShaniPhaseResult;
}

function formatDeg(degInSign: number): string {
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'`;
}


/** Short-lived result cache: the same day/chart is asked for many times while screens open; flags like "current" stay fresh within the TTL. */
const chartCache = new Map<string, {at: number; v: unknown}>();
function chartMemo<T>(key: string, make: () => T): T {
  const now = Date.now();
  const hit = chartCache.get(key);
  if (hit && now - hit.at < 600000) return hit.v as T;
  const v = make();
  if (chartCache.size > 160) chartCache.delete(chartCache.keys().next().value as string);
  chartCache.set(key, { at: now, v });
  return v;
}

export function castBirthChart(input: BirthInput): FullChartResult {
  return chartMemo(JSON.stringify(input), () => castBirthChartRaw(input));
}

/** The two natal signs shown on a profile card need no house, strength or dasha calculations. */
export function getBirthChartSigns(input: BirthInput) {
  const ayanamsa = input.ayanamsa ?? 'lahiri';
  const utc = localDateTimeToUtc(input.date, input.unknownTime ? '06:00' : input.time, input.timezone);
  const lagna = getSiderealAscendant(utc, input.lat, input.lng, ayanamsa);
  const moon = getSiderealPlanetPosition('Mo', utc, ayanamsa).longitude;
  return { ascendant: RASIS[Math.floor(lagna / 30) % 12], moonSign: RASIS[Math.floor(moon / 30) % 12] };
}

function castBirthChartRaw(input: BirthInput): FullChartResult {
  const ayanamsaType = input.ayanamsa ?? 'lahiri';
  const effectiveTime = input.unknownTime ? '06:00' : input.time;
  const utcDate = localDateTimeToUtc(input.date, effectiveTime, input.timezone);
  const jd = getJulianDay(utcDate);
  const ayanamsaDeg = Number(getAyanamsa(jd, ayanamsaType).toFixed(4));

  const lagnaLon = getSiderealAscendant(utcDate, input.lat, input.lng, ayanamsaType);
  const lagnaSignIdx = Math.floor(lagnaLon / 30) % 12;
  const { index: lagnaNakIdx, pada: lagnaPada } = nakshatraAtLongitude(lagnaLon);

  const lagnaPlacement: GrahaPlacement = {
    id: 'La',
    en: GRAHAS.La.en,
    ta: GRAHAS.La.ta,
    taShort: GRAHAS.La.taShort,
    color: GRAHAS.La.color,
    longitude: lagnaLon,
    signIndex: lagnaSignIdx,
    signEn: RASIS[lagnaSignIdx].en,
    signTa: RASIS[lagnaSignIdx].ta,
    degInSign: lagnaLon % 30,
    degFormatted: formatDeg(lagnaLon % 30),
    house: 1,
    nakshatraIndex: lagnaNakIdx,
    pada: lagnaPada,
    retrograde: false,
    combust: false,
    dignity: 'Neutral',
    dignityTa: 'லக்னம்',
    drishtiHouses: [],
    subhatvam: 0,
    papatvam: 0,
    sukshuma: 0,
    score: 0,
    verdict: 'Stable',
    verdictTa: 'நலம்',
  };

  const planetIds: PlanetId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];
  const sunPos = getSiderealPlanetPosition('Su', utcDate, ayanamsaType);

  const rawPlacements: GrahaPlacement[] = [lagnaPlacement];
  const longitudes: Record<string, number> = { La: lagnaLon };

  for (const pid of planetIds) {
    const pos = pid === 'Su' ? sunPos : getSiderealPlanetPosition(pid, utcDate, ayanamsaType);
    longitudes[pid] = pos.longitude;
    const signIndex = Math.floor(pos.longitude / 30) % 12;
    const house = ((signIndex - lagnaSignIdx + 12) % 12) + 1;
    const { index: nakIdx, pada } = nakshatraAtLongitude(pos.longitude);
    const dignity = getDignity(pid, signIndex, pos.longitude % 30);
    const combust = pid === 'Su' ? false : isCombust(pid, pos.longitude, sunPos.longitude);
    const drishtiHouses = GRAHAS[pid].drishtiOffsets.map((off) => ((house + off - 2) % 12) + 1);

    rawPlacements.push({
      id: pid,
      en: GRAHAS[pid].en,
      ta: GRAHAS[pid].ta,
      taShort: GRAHAS[pid].taShort,
      color: GRAHAS[pid].color,
      longitude: pos.longitude,
      signIndex,
      signEn: RASIS[signIndex].en,
      signTa: RASIS[signIndex].ta,
      degInSign: pos.longitude % 30,
      degFormatted: formatDeg(pos.longitude % 30),
      house,
      nakshatraIndex: nakIdx,
      pada,
      retrograde: pos.retrograde,
      combust,
      dignity,
      dignityTa: DIGNITY_TA[dignity],
      drishtiHouses,
      subhatvam: 0,
      papatvam: 0,
      sukshuma: 0,
      score: 0,
      verdict: 'Mixed',
      verdictTa: 'சமநிலை',
    });
  }

  const { scored, strongest, weakest, yogas, rajaComponents } = computeStrengthsAndYogas(rawPlacements);
  const shodasavarga = computeAllShodasavarga(longitudes);

  const moonPlacement = scored.find((p) => p.id === 'Mo')!;
  const sunPlacement = scored.find((p) => p.id === 'Su')!;
  const dasha = computeVimshottariDasha(moonPlacement.longitude, utcDate, new Date());

  const d1SignMap: Record<string, number> = {};
  scored.forEach((p) => {
    d1SignMap[p.id] = p.signIndex;
  });
  const ashtakavarga = computeAshtakavarga(d1SignMap);

  const now = new Date();
  const todayMoonLon = getSiderealPlanetPosition('Mo', now, ayanamsaType).longitude;
  const todayMoonNakIdx = nakshatraAtLongitude(todayMoonLon).index;
  const tarabalaToday = computeTarabala(moonPlacement.nakshatraIndex, todayMoonNakIdx);

  const todaySaturnLon = getSiderealPlanetPosition('Sa', now, ayanamsaType).longitude;
  const todaySaturnSign = Math.floor(todaySaturnLon / 30) % 12;
  const shaniPhase = computeShaniTransitPhase(moonPlacement.signIndex, todaySaturnSign);

  return {
    input,
    utcIso: utcDate.toISOString(),
    ayanamsaDeg,
    lagna: scored.find((p) => p.id === 'La')!,
    sunSign: {
      index: sunPlacement.signIndex,
      en: RASIS[sunPlacement.signIndex].en,
      ta: RASIS[sunPlacement.signIndex].ta,
      symbol: RASIS[sunPlacement.signIndex].symbol,
    },
    moonSign: {
      index: moonPlacement.signIndex,
      en: RASIS[moonPlacement.signIndex].en,
      ta: RASIS[moonPlacement.signIndex].ta,
      symbol: RASIS[moonPlacement.signIndex].symbol,
    },
    ascendant: {
      index: lagnaSignIdx,
      en: RASIS[lagnaSignIdx].en,
      ta: RASIS[lagnaSignIdx].ta,
      symbol: RASIS[lagnaSignIdx].symbol,
    },
    nakshatra: {
      index: moonPlacement.nakshatraIndex,
      en: NAKSHATRAS[moonPlacement.nakshatraIndex].en,
      ta: NAKSHATRAS[moonPlacement.nakshatraIndex].ta,
      pada: moonPlacement.pada,
      lord: NAKSHATRAS[moonPlacement.nakshatraIndex].lord,
    },
    placements: scored,
    strongest,
    weakest,
    yogas,
    rajaComponents,
    shodasavarga,
    dasha,
    ashtakavarga,
    tarabalaToday,
    shaniPhase,
  };
}

export interface TransitItem {
  id: PlanetId;
  en: string;
  ta: string;
  color: string;
  signIndex: number;
  signEn: string;
  signTa: string;
  degInSign: number;
  degFormatted: string;
  nakshatraEn: string;
  nakshatraTa: string;
  houseFromMoon: number;
  houseFromLagna: number;
  retrograde: boolean;
  status: 'Favourable' | 'Challenging' | 'Neutral';
  statusTa: string;
}

const GOCHARA_FAVOURABLE_FROM_MOON: Record<PlanetId, number[]> = {
  Su: [3, 6, 10, 11],
  Mo: [1, 3, 6, 7, 10, 11],
  Ma: [3, 6, 11],
  Me: [2, 4, 6, 8, 10, 11],
  Ju: [2, 5, 7, 9, 11],
  Ve: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Sa: [3, 6, 11],
  Ra: [3, 6, 11],
  Ke: [3, 6, 11],
};

export function computeLiveTransits(
  natalMoonSign: number,
  natalLagnaSign: number,
  date: Date = new Date(),
  ayanamsa: AyanamsaType = 'lahiri'
): TransitItem[] {
  const planetIds: PlanetId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'];
  return planetIds.map((pid) => {
    const pos = getSiderealPlanetPosition(pid, date, ayanamsa);
    const signIndex = Math.floor(pos.longitude / 30) % 12;
    const degInSign = pos.longitude % 30;
    const nakIdx = nakshatraAtLongitude(pos.longitude).index;
    const houseFromMoon = ((signIndex - natalMoonSign + 12) % 12) + 1;
    const houseFromLagna = ((signIndex - natalLagnaSign + 12) % 12) + 1;
    const isFav = GOCHARA_FAVOURABLE_FROM_MOON[pid].includes(houseFromMoon);
    const isDusthana = [8, 12].includes(houseFromMoon);
    const status: TransitItem['status'] = isFav ? 'Favourable' : isDusthana ? 'Challenging' : 'Neutral';
    const statusTa = isFav ? 'சாதகம்' : isDusthana ? 'கவனம்' : 'சமம்';

    return {
      id: pid,
      en: GRAHAS[pid].en,
      ta: GRAHAS[pid].ta,
      color: GRAHAS[pid].color,
      signIndex,
      signEn: RASIS[signIndex].en,
      signTa: RASIS[signIndex].ta,
      degInSign,
      degFormatted: formatDeg(degInSign),
      nakshatraEn: NAKSHATRAS[nakIdx].en,
      nakshatraTa: NAKSHATRAS[nakIdx].ta,
      houseFromMoon,
      houseFromLagna,
      retrograde: pos.retrograde,
      status,
      statusTa,
    };
  });
}
