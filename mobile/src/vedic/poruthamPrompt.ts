import type { FullChartResult } from './chart';
import type { PoruthamResult } from './porutham';

const STATUS: Record<string, string> = { match: 'MATCH', partial: 'PARTIAL', mismatch: 'NO MATCH' };

function person(label: string, c: FullChartResult | undefined): string[] {
  if (!c) return [];
  const pick = (id: string) => c.placements.find((p) => p.id === id);
  const v = pick('Ve');
  const m = pick('Ma');
  const ju = pick('Ju');
  const seventh = c.placements.filter((p) => p.house === 7 && p.id !== 'La').map((p) => p.en);
  const dm = c.dasha.currentMahadasha;
  return [
    `${label}: ${c.input.name} — born ${c.input.date} ${c.input.time}, ${c.input.place}`,
    `  Lagna ${c.ascendant.en}; Moon sign ${c.moonSign.en}; Star ${c.nakshatra.en} pada ${c.nakshatra.pada}`,
    v && m && ju ? `  Venus: ${v.signEn} (house ${v.house}, ${v.dignity}); Mars: ${m.signEn} (house ${m.house}, ${m.dignity}); Jupiter: ${ju.signEn} (house ${ju.house}, ${ju.dignity})` : '',
    `  7th house occupants: ${seventh.length ? seventh.join(', ') : 'none'}`,
    `  Running dasha: ${dm.lordEn} until ${dm.endIso.slice(0, 7)}`,
  ].filter(Boolean);
}

/** Lean prompt: only what is needed to judge whether a Tamil marriage match works. */
export function buildMatchPrompt(r: PoruthamResult, lang: 'ta' | 'en', bride: string, groom: string): string {
  const L: string[] = [];
  L.push('You are an experienced Tamil Vedic astrologer. Judge whether this proposed marriage match is suitable, using the computed details below. Be honest and balanced; do not sugar-coat.');
  L.push('');
  L.push('COUPLE');
  L.push(...person('Bride', r.brideChart));
  L.push(...person('Groom', r.groomChart));
  L.push('');
  L.push(`10 PORUTHAM — score ${r.totalScore}/10 (${r.verdictEn}); Rajju and Vedhai are mandatory`);
  for (const it of r.items) {
    L.push(`- ${it.nameEn.split(' (')[0]}${it.critical ? ' [mandatory]' : ''}: ${STATUS[it.status]} — ${it.noteEn}`);
  }
  if (r.dosham?.length) {
    L.push('');
    L.push('DOSHAM');
    for (const d of r.dosham) L.push(`- ${d.nameEn}: ${STATUS[d.status]} — ${d.noteEn}`);
  }
  if (r.dashaSandhi) {
    L.push('');
    L.push(`DASA SANDHI: ${STATUS[r.dashaSandhi.status]} — ${r.dashaSandhi.noteEn}`);
  }
  L.push('');
  L.push('HOW TO ANSWER');
  L.push(`- Reply in ${lang === 'ta' ? 'simple spoken Tamil' : 'simple English'}, in plain life terms. Do not list planetary positions or explain astrology rules.`);
  L.push('- Start with a one-line verdict: Good match / Good with precautions / Not advisable.');
  L.push(`- Then cover for ${bride} and ${groom} together: (1) understanding and temperament, (2) health and longevity of the marriage, (3) children, (4) money and family life, (5) the main risks and how to reduce them, (6) timing — whether now is a good period or to wait, (7) simple remedies if any.`);
  L.push('- Keep it practical and under 350 words.');
  return L.join('\n');
}
