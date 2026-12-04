import { FullChartResult } from './chart';

/** Compact JSON of the active chart: what an AI needs to answer, without the bulk of the full export. */
export function buildChartJson(chart: FullChartResult): string {
  const d = chart.dasha;
  const data = {
    person: { name: chart.input.name, gender: chart.input.gender ?? 'unspecified', born: `${chart.input.date} ${chart.input.time}`, place: chart.input.place, timezone: chart.input.timezone },
    system: 'Sidereal, whole-sign houses, Vimshottari dasha',
    ayanamsa: chart.input.ayanamsa ?? 'lahiri',
    lagna: { sign: chart.ascendant.en, degree: chart.lagna.degFormatted },
    moonSign: chart.moonSign.en,
    sunSign: chart.sunSign.en,
    nakshatra: { name: chart.nakshatra.en, pada: chart.nakshatra.pada, lord: chart.nakshatra.lord },
    planets: chart.placements.map((p) => ({
      planet: p.en,
      sign: p.signEn,
      degree: p.degFormatted,
      house: p.house,
      dignity: p.dignity,
      retrograde: p.retrograde || undefined,
      combust: p.combust || undefined,
    })),
    strongest: chart.strongest.en,
    weakest: chart.weakest.en,
    yogas: chart.yogas.filter((y) => y.present).map((y) => ({ name: y.nameEn, category: y.category, note: y.descriptionEn })),
    dasha: {
      mahadasha: { lord: d.currentMahadasha.lordEn, from: d.currentMahadasha.startIso.slice(0, 10), to: d.currentMahadasha.endIso.slice(0, 10) },
      bhukti: { lord: d.currentBhukti.lordEn, from: d.currentBhukti.startIso.slice(0, 10), to: d.currentBhukti.endIso.slice(0, 10) },
      upcoming: d.mahadashas.filter((m) => Date.parse(m.startIso) > Date.parse(d.currentMahadasha.startIso)).slice(0, 3).map((m) => ({ lord: m.lordEn, from: m.startIso.slice(0, 10) })),
    },
  };
  return JSON.stringify(data, null, 1);
}
