import type { CheckStatus, PoruthamItem, PoruthamResult } from './porutham';

type Lang = 'ta' | 'en';

/** "Rajju (Mangalya bandham)" -> "Rajju". */
export const shortName = (full: string) => {
  const i = full.indexOf(' (');
  return i < 0 ? full : full.slice(0, i);
};

/** First sentence of a note, trimmed to `max` characters (never cuts a word in half). */
export function firstSentence(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const m = /^.*?[.!?।](\s|$)/.exec(clean);
  const s = (m ? m[0] : clean).trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, '')}…`;
}

export interface AttentionItem {
  id: string;
  name: string;
  status: Exclude<CheckStatus, 'match'>;
  mandatory: boolean;
  note: string;
}

/**
 * The poruthams that are not fully favourable, worst first: mandatory failures, other failures,
 * mandatory partials, other partials. Everything else stays out so the list is short.
 */
export function attentionItems(items: PoruthamItem[], lang: Lang): AttentionItem[] {
  const rank = (i: PoruthamItem) => (i.status === 'mismatch' ? 0 : 2) + (i.critical ? 0 : 1);
  return items
    .filter((i) => i.status !== 'match')
    .sort((a, b) => rank(a) - rank(b))
    .map((i) => ({
      id: i.id,
      name: shortName(lang === 'ta' ? i.nameTa : i.nameEn),
      status: i.status as AttentionItem['status'],
      mandatory: !!i.critical,
      note: firstSentence(lang === 'ta' ? i.noteTa : i.noteEn),
    }));
}

const MARK: Record<CheckStatus, string> = { match: '✅', partial: '⚠️', mismatch: '❌' };

/** A short, forwardable summary of a match (one line per porutham, no tables). */
export function matchShareText(r: PoruthamResult, bride: string, groom: string, lang: Lang): string {
  const ta = lang === 'ta';
  const L = (t: string, e: string) => (ta ? t : e);
  const lines: string[] = [
    `💍 ${bride} ♥ ${groom}`,
    `${L('பொருத்தம்', 'Score')}: ${r.totalScore}/10 — ${L(r.verdictTa, r.verdictEn)}`,
    `♀ ${r.brideNakTa} (${r.brideRasiTa}) · ♂ ${r.groomNakTa} (${r.groomRasiTa})`,
    '',
  ];
  const mand = r.items.filter((i) => i.critical);
  const rest = r.items.filter((i) => !i.critical);
  const row = (i: PoruthamItem) => `${MARK[i.status]} ${shortName(ta ? i.nameTa : i.nameEn)}`;
  lines.push(`${L('கட்டாயம்', 'Mandatory')}: ${mand.map(row).join('  ')}`);
  lines.push(rest.map(row).join('\n'));
  if (r.dosham?.length) {
    lines.push('', ...r.dosham.map((d) => `${MARK[d.status]} ${shortName(ta ? d.nameTa : d.nameEn)}`));
  }
  if (r.dashaSandhi) lines.push(`${MARK[r.dashaSandhi.status]} ${L('தசா சந்தி', 'Dasa Sandhi')}`);
  const watch = attentionItems(r.items, lang).filter((a) => a.status === 'mismatch');
  if (watch.length) lines.push('', `${L('கவனிக்க', 'Watch')}: ${watch.map((w) => w.name).join(', ')}`);
  lines.push('', L('வழிகாட்டி மட்டுமே — இறுதி முடிவுக்கு ஜோதிடரை அணுகவும்.', 'Guidance only — consult an astrologer for the final decision.'), `${L('விண்ணொளி', 'Vinnoli')}`);
  return lines.join('\n');
}
