import type { FullChartResult } from './chart';
import { GRAHAS, RASIS, type PlanetId } from './constants';
import { uchchaBala, type GrahaPlacement } from './strengths';

// BPHS 29.2–5. Zero-based signs, exceptions counted from the original house.
// A12 is always the twelfth-house projection in this convention.
export function padaSign(base: number, lord: number) {
  const offset = (2 * (lord - base) + 24) % 12;
  return (base + (offset === 0 ? 9 : offset === 6 ? 3 : offset)) % 12;
}

export const CHARA = ['Atmakaraka', 'Amatyakaraka', 'Bhratrikaraka', 'Matrikaraka',
  'Putrakaraka', 'Gnatikaraka', 'Darakaraka'] as const;
export type Chara = typeof CHARA[number];

export function charaKarakas(placements: GrahaPlacement[]): Partial<Record<Chara, GrahaPlacement>> {
  const sorted = placements.filter(p => !['La', 'Ra', 'Ke'].includes(p.id))
    .sort((a, b) => b.degInSign - a.degInSign);
  if (sorted.length !== 7 || new Set(sorted.map(p => p.id)).size !== 7) return {};
  const roles: Partial<Record<Chara, GrahaPlacement>> = {};
  sorted.forEach((p, i) => {
    // Seven-karaka scheme only. Withhold tied roles rather than choosing a node.
    if (Number.isFinite(p.degInSign) && p.degInSign !== sorted[i - 1]?.degInSign &&
        p.degInSign !== sorted[i + 1]?.degInSign) roles[CHARA[i]] = p;
  });
  return roles;
}

// An audit of lord condition, not a weighted prediction. A planet can contribute
// at most one support and one caution even when it owns multiple selected houses.
export function lordEvidence(lords: GrahaPlacement[]) {
  const support = new Set<string>();
  const caution = new Set<string>();
  for (const p of lords) {
    if (['Exalted', 'Own sign', 'Moolatrikona'].includes(p.dignity)) support.add(p.id);
    if (p.combust || p.dignity === 'Debilitated') caution.add(p.id);
  }
  const grade = support.size && caution.size ? 'mixed' : support.size >= 2 ? 'strong support'
    : caution.size >= 2 ? 'strong caution' : support.size || caution.size ? 'weak' : 'insufficient';
  return { support: [...support], caution: [...caution], grade };
}

export function readingEvidence(chart: FullChartResult, houses: number[], projections: ('AL' | 'UL' | 'A7')[]) {
  const lord = (h: number) => RASIS[(chart.ascendant.index + h - 1) % 12].lord;
  const selected = new Set(houses.map(lord));
  const lords = chart.placements.filter((p): p is GrahaPlacement & {id: PlanetId} =>
    p.id !== 'La' && selected.has(p.id));
  const roles = lords.map(p => {
    const owns = RASIS.map((_, i) => i + 1).filter(h => lord(h) === p.id);
    const trine = owns.some(h => [1, 5, 9].includes(h));
    const difficult = owns.some(h => [3, 6, 11].includes(h));
    const yoga = owns.some(h => [5, 9].includes(h)) && owns.some(h => [4, 7, 10].includes(h));
    const role = yoga ? 'angle+trine' : trine && difficult ? 'mixed' : trine ? 'trine' : difficult ? '3/6/11' : 'contextual';
    const host = RASIS[p.signIndex].lord;
    const relation = host === p.id ? 'self' : GRAHAS[p.id].friends.includes(host) ? 'friend'
      : GRAHAS[p.id].enemies.includes(host) ? 'enemy' : 'neutral';
    const uchcha = p.id === 'Ra' || p.id === 'Ke' ? undefined : uchchaBala(p.id, p.longitude);
    return { id: p.id, owns, role, host, relation, uchcha };
  });
  const padas = [...new Set(projections)].flatMap(code => {
    const h = { AL: 1, UL: 12, A7: 7 }[code];
    const p = chart.placements.find(x => x.id === lord(h));
    if (!p) return [];
    const sign = padaSign((chart.ascendant.index + h - 1) % 12, p.signIndex);
    return [{ code, sign, lord: RASIS[sign].lord }];
  });
  // Same-sign conjunctions only. Report actual angular separation, no invented orb scores.
  const planets = chart.placements.filter(p => p.id !== 'La');
  const lordSet = new Set<GrahaPlacement>(lords);
  const conjunctions = planets.flatMap((p, i) => planets.slice(i + 1)
    .filter(q => p.signIndex === q.signIndex && (lordSet.has(p) || lordSet.has(q)))
    .map(q => ({ a: p.id, b: q.id, separation: Math.abs(p.longitude - q.longitude) })));
  return { roles, padas, conjunctions, condition: lordEvidence(lords) };
}
