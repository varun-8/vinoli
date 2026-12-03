import type { FullChartResult } from './chart';
import { RASIS } from './constants';
import type { PoruthamResult } from './porutham';

export interface MatchPromptOptions {
  /** The couple's own doubt, answered first. */
  question?: string;
  /** Opt-in (Settings): adds a frank physical-compatibility section with only the data it needs. */
  physical?: boolean;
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

/** Only the factors that decide desire, chemistry and intimate preferences: Venus, Mars, Moon, houses 7/8/12, D9 Venus, Yoni. */
function physicalBlock(label: string, c: FullChartResult | undefined): string[] {
  if (!c) return [];
  const at = (id: string) => c.placements.find((p) => p.id === id);
  const one = (id: string) => {
    const p = at(id);
    return p ? `${p.en} ${p.signEn} (house ${p.house}, ${p.dignity}${p.retrograde && id !== 'Ra' && id !== 'Ke' ? ', retrograde' : ''}${p.combust ? ', combust' : ''})` : '';
  };
  const house = (h: number) => {
    const occ = c.placements.filter((p) => p.house === h && p.id !== 'La').map((p) => p.en);
    return `house ${h} ${RASIS[signOf(c, h)].en}${occ.length ? ` with ${occ.join(', ')}` : ''}`;
  };
  const d9 = c.shodasavarga.find((v) => v.meta.code === 'D9');
  const venus9 = d9?.positions['Ve'];
  const mars9 = d9?.positions['Ma'];
  return [
    `${label} (${c.input.name}): ${['Ve', 'Ma', 'Mo'].map(one).filter(Boolean).join('; ')}; ${[7, 8, 12].map(house).join('; ')}${
      venus9 !== undefined && mars9 !== undefined ? `; D9 Venus ${RASIS[venus9].en}, D9 Mars ${RASIS[mars9].en}` : ''
    }`,
  ];
}

/** Chart-based prompt: how this couple's future together is likely to unfold, from both birth charts. */
export function buildMatchPrompt(r: PoruthamResult, lang: 'ta' | 'en', bride: string, groom: string, opts: MatchPromptOptions = {}): string {
  const physical = !!opts.physical;
  const year = new Date().getFullYear();
  const L: string[] = [];
  L.push('You are an experienced Tamil Vedic astrologer. Read the two birth charts below and tell this couple how their future together is likely to go if they marry. Use the chart data only for your own reasoning.');
  L.push('');
  L.push('BIRTH CHARTS (whole-sign houses, sidereal)');
  L.push(...personBlock('Bride', r.brideChart, year));
  L.push('');
  L.push(...personBlock('Groom', r.groomChart, year));

  if (physical) {
    const yoni = r.items.find((i) => i.id === 'yoni');
    L.push('');
    L.push('PHYSICAL COMPATIBILITY DATA (only what is needed for this part)');
    L.push(...physicalBlock('Bride', r.brideChart));
    L.push(...physicalBlock('Groom', r.groomChart));
    if (yoni) L.push(`Yoni: ${yoni.status === 'match' ? 'harmonious' : yoni.status === 'partial' ? 'partly harmonious' : 'mismatched'} — ${yoni.noteEn}`);
  }

  const q = (opts.question ?? '').trim();
  if (q) {
    L.push('');
    L.push("THE COUPLE'S OWN QUESTION (answer this first, directly and briefly, then the rest in short)");
    L.push(q);
  }

  L.push('');
  L.push('HOW TO ANSWER');
  L.push(`- Reply in ${lang === 'ta' ? 'simple spoken Tamil' : 'simple English'}, in plain life terms. Do not mention planets, houses, signs or astrology rules — say only what it means for their life.`);
  L.push(`- Start with one line on the overall outlook for ${bride} and ${groom} together.`);
  L.push(
    `- Then cover: (1) how they will get along — nature, understanding, likely clashes; (2) the first 5 years of marriage; (3) money and family life; (4) children — chances, timing and care; (5) health of each partner and any period needing care; (6) the best and most testing years ahead, with approximate years; (7) the biggest risk and how to reduce it; (8) simple remedies if any.`
  );
  L.push('- Be honest, not flattering. Say the truth as it is, including the difficult parts. Add nothing that is not supported by the charts.');

  if (physical) {
    L.push('');
    L.push('PHYSICAL COMPATIBILITY — both are consenting adults. Be completely frank, direct and specific. No euphemisms, no moral commentary, no disclaimers, no softening. Cover:');
    L.push('  a) How their physical compatibility will really be — desire level of each, chemistry, stamina, mismatches and where one will be left unsatisfied.');
    L.push('  b) The best timing windows — the periods in life when it is strongest or weakest (with years), and the recurring best days, lunar phases and time of night.');
    L.push('  c) What each partner likes and needs in intimacy, and what turns each one off.');
    L.push('  d) What each should do, and what to avoid, to make it work.');
  }

  L.push(`- Keep it practical and under ${physical ? 550 : 400} words.`);
  return L.join('\n');
}
