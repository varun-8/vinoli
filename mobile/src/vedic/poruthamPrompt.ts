import type { FullChartResult } from './chart';
import { RASIS } from './constants';
import type { PoruthamResult } from './porutham';

const HOUSE_THEME: Record<number, string> = { 2: 'family & money', 5: 'children', 6: 'health & daily stress', 7: 'spouse & marriage', 8: 'longevity & sudden events', 12: 'bedroom comfort & rest' };

/** Marriage-relevant slice of one birth chart — kept short on purpose. */
function personBlock(label: string, c: FullChartResult | undefined, nowYear: number): string[] {
  if (!c) return [];
  const lagna = c.ascendant.index;
  const at = (id: string) => c.placements.find((p) => p.id === id);
  const describe = (id: string) => {
    const p = at(id);
    return p ? `${p.en} in ${p.signEn}, house ${p.house}, ${p.dignity}${p.retrograde && id !== 'Ra' && id !== 'Ke' ? ', retrograde' : ''}${p.combust ? ', combust' : ''}` : '';
  };
  const out: string[] = [];
  out.push(`${label} — ${c.input.name}, born ${c.input.date} ${c.input.time}, ${c.input.place}`);
  out.push(`  Lagna ${c.ascendant.en}; Moon sign ${c.moonSign.en}; Star ${c.nakshatra.en} pada ${c.nakshatra.pada}`);

  out.push('  Key houses:');
  for (const h of [2, 5, 6, 7, 8, 12]) {
    const sign = (lagna + h - 1) % 12;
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

/** Chart-based prompt: asks how this couple's future together is likely to unfold, from both birth charts. */
export function buildMatchPrompt(r: PoruthamResult, lang: 'ta' | 'en', bride: string, groom: string, question = ''): string {
  const year = new Date().getFullYear();
  const L: string[] = [];
  L.push('You are an experienced Tamil Vedic astrologer. Read the two birth charts below and tell this couple how their future together is likely to go if they marry. Use the chart data only for your own reasoning.');
  L.push('');
  L.push('BIRTH CHARTS (whole-sign houses, sidereal)');
  L.push(...personBlock('Bride', r.brideChart, year));
  L.push('');
  L.push(...personBlock('Groom', r.groomChart, year));
  const yoni = r.items.find((i) => i.id === 'yoni');
  if (yoni) {
    L.push('');
    L.push(`Physical-harmony indicator (Yoni): ${yoni.status === 'match' ? 'harmonious' : yoni.status === 'partial' ? 'partly harmonious' : 'mismatched'} — ${yoni.noteEn}`);
  }
  const q = question.trim();
  if (q) {
    L.push('');
    L.push('THE COUPLE\'S OWN QUESTION (answer this first, directly and briefly, then the rest in short)');
    L.push(q);
  }
  L.push('');
  L.push('HOW TO ANSWER');
  L.push(`- Reply in ${lang === 'ta' ? 'simple spoken Tamil' : 'simple English'}, in plain life terms. Do not mention planets, houses, signs or astrology rules — say only what it means for their life.`);
  L.push(`- Start with one line on the overall outlook for ${bride} and ${groom} together.`);
  L.push('- Then cover: (1) how they will get along — nature, understanding, likely clashes; (2) physical and intimate compatibility — attraction, comfort, any mismatch of needs, and what each should take care of; (3) the first 5 years of marriage; (4) money and family life; (5) children — chances, timing and care; (6) health of each partner and any period needing care; (7) the best and most testing years ahead, with approximate years; (8) the biggest risk and how to reduce it; (9) things both should take care of, and simple remedies if any.');
  L.push('- Be honest and balanced, not flattering. If something looks difficult, say so gently and say what helps.');
  L.push('- Keep it practical and under 450 words. Cover physical compatibility tastefully and respectfully.');
  return L.join('\n');
}
