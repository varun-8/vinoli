import type { FullChartResult } from './chart';
import { RASIS } from './constants';
import type { PoruthamResult } from './porutham';

export interface MatchPromptOptions {
  /** The couple's own doubt, answered first. */
  question?: string;
}

const HOUSE_THEME: Record<number, string> = { 2: 'family & money', 5: 'children', 6: 'health & daily stress', 7: 'spouse & marriage', 8: 'longevity & sudden events' };

const signOf = (c: FullChartResult, house: number) => (c.ascendant.index + house - 1) % 12;

/** Marriage-relevant slice of one birth chart — kept short on purpose. */
function personBlock(label: string, c: FullChartResult | undefined, nowYear: number): string[] {
  if (!c) return [];
  const at = (id: string) => c.placements.find((p) => p.id === id);
  const describe = (id: string) => {
    const p = at(id);
    return p ? `${p.en} in ${p.signEn}, house ${p.house}, ${p.dignity}${p.retrograde && id !== 'Ra' && id !== 'Ke' ? ', retrograde' : ''}${p.combust ? ', combust' : ''}` : '';
  };
  const out: string[] = [];
  out.push(`${label} — ${c.input.name}, born ${c.input.date} ${c.input.time}, ${c.input.place}`);
  out.push(`  Lagna ${c.ascendant.en}; Moon sign ${c.moonSign.en}; Star ${c.nakshatra.en} pada ${c.nakshatra.pada}`);

  out.push('  Key houses:');
  for (const h of [2, 5, 6, 7, 8]) {
    const sign = signOf(c, h);
    const lord = RASIS[sign].lord;
    const occ = c.placements.filter((p) => p.house === h && p.id !== 'La').map((p) => p.en);
    out.push(`   - House ${h} (${HOUSE_THEME[h]}): ${RASIS[sign].en}; lord ${describe(lord)}; occupied by ${occ.length ? occ.join(', ') : 'nobody'}`);
  }

  out.push('  Marriage planets:');
  for (const id of ['Ve', 'Ju', 'Ma', 'Mo', 'Sa']) {
    const d = describe(id);
    if (d) out.push(`   - ${d}`);
  }

  const d9 = c.shodasavarga.find((v) => v.meta.code === 'D9');
  if (d9) {
    const seventh = (d9.lagnaSign + 6) % 12;
    const venus = d9.positions['Ve'];
    out.push(`  Navamsa (D9): lagna ${RASIS[d9.lagnaSign].en}; 7th sign ${RASIS[seventh].en}${venus !== undefined ? `; Venus in ${RASIS[venus].en}` : ''}`);
  }

  const doshas = c.yogas.filter((y) => y.present && y.category === 'Dosha').map((y) => y.nameEn);
  out.push(`  Doshas in chart: ${doshas.length ? doshas.join(', ') : 'none notable'}`);

  const dm = c.dasha.currentMahadasha;
  const upcoming = c.dasha.mahadashas.filter((m) => m.endYear >= nowYear && m.startIso !== dm.startIso).slice(0, 3);
  out.push(`  Dasha: running ${dm.lordEn} (${dm.startIso.slice(0, 4)}–${dm.endIso.slice(0, 4)}), bhukti ${c.dasha.currentBhukti.lordEn}`);
  if (upcoming.length) out.push(`  Next dashas: ${upcoming.map((m) => `${m.lordEn} ${Math.floor(m.startYear)}–${Math.floor(m.endYear)}`).join('; ')}`);
  return out;
}

/** Chart-based prompt: how this couple's future together is likely to unfold, from both birth charts. */
export function buildMatchPrompt(r: PoruthamResult, lang: 'ta' | 'en', bride: string, groom: string, opts: MatchPromptOptions = {}): string {
  if (!r.brideChart || !r.groomChart || r.brideChart.input.unknownTime || r.groomChart.input.unknownTime) {
    return [
      'One or both verified birth times are missing. No compatibility or timing prediction is supported. Do not infer compatibility from missing, estimated, or invented chart data.',
      'Answer briefly in ordinary language; do not ask for sensitive details or include technical terms. Say that a reliable reading cannot be given with the supplied information.',
      lang === 'ta' ? 'Reply in simple Tamil.' : 'Reply in simple English.',
    ].join('\n');
  }
  const year = new Date().getFullYear();
  const L: string[] = [];
  L.push('You are an experienced Tamil-tradition Jyotish (Parashari) astrologer. Read the two birth charts and the computed compatibility below and tell this couple how their future together is likely to go if they marry. Use only the data given; never recompute or invent positions, dates or yogas, and say "not clear" where the data does not decide.');
  L.push('');
  L.push('BIRTH CHARTS (whole-sign houses, sidereal)');
  L.push(...personBlock('Bride', r.brideChart, year));
  L.push('');
  L.push(...personBlock('Groom', r.groomChart, year));

  // The app's own computed findings, so the AI does not have to redo them.
  L.push('');
  L.push('COMPUTED COMPATIBILITY (10 porutham, Tamil method)');
  const bad = r.items.filter((i) => i.status === 'mismatch').map((i) => i.id);
  const mid = r.items.filter((i) => i.status === 'partial').map((i) => i.id);
  L.push(`  Score ${r.totalScore}/10 — ${r.verdictEn}. Failed: ${bad.length ? bad.join(', ') : 'none'}${mid.length ? `. Partial: ${mid.join(', ')}` : ''}`);
  if (r.dosham?.length) {
    L.push('  Doshams (bride / groom → result): ' + r.dosham.map((d) => `${d.id} ${d.bride.state}/${d.groom.state} → ${d.status}`).join('; '));
  }
  if (r.dashaSandhi) L.push(`  Dasha timing: bride ${r.dashaSandhi.bride.lordEn} (${r.dashaSandhi.bride.state}), groom ${r.dashaSandhi.groom.lordEn} (${r.dashaSandhi.groom.state})`);

  const q = (opts.question ?? '').trim();
  if (q) {
    L.push('');
    L.push("THE COUPLE'S OWN QUESTION (answer this first, directly and briefly, then the rest in short)");
    L.push(q);
  }

  L.push('');
  L.push('METHOD (your private working; do not print it)');
  L.push('- Judge each partner’s 7th house, its lord, Venus (and Jupiter for the bride, Mars/Venus for the groom), the 2nd, 4th, 5th and 8th houses, and the Navamsa; then compare the two for how they support or strain each other. Make a claim only when two independent indications agree; otherwise call it mixed.');
  L.push('- Treat the porutham score as one input, not the verdict: weigh the mandatory poruthams (Rajju, Vedhai), the dosham balance and the dasha timing together.');
  L.push('- Timing only from the running and next dashas of each partner and where they overlap; give year windows, never exact dates. Never state illness, separation or loss as certain.');
  L.push('');
  L.push('HOW TO ANSWER');
  L.push(lang === 'ta' ? '- Write in simple spoken Tamil with Tamil headings.' : '- Write in simple English.');
  L.push('- Give the overall compatibility in one or two sentences. Add short sections for strengths, cautions and timing only if supported. Do not print a Basis line, score, chart terminology, raw data, or calculation steps.');
  L.push('- Never fabricate life facts or predict health, fertility, separation or loss. If the evidence is mixed or missing, say so without guessing. Do not ask for sensitive details.');
  return L.join('\n');
}
