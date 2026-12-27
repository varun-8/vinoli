import type { PoruthamResult } from './porutham';
import { readingBirthTimeStatus } from './birthTimeSensitivity';

export interface MatchPromptOptions {
  /** The couple's own doubt, answered first. */
  question?: string;
}

/** Interpret the app’s computed compatibility checks without sharing either birth chart. */
export function buildMatchPrompt(r: PoruthamResult, lang: 'ta' | 'en', opts: MatchPromptOptions = {}): string {
  if (!r.brideChart || !r.groomChart || r.brideChart.input.unknownTime || r.groomChart.input.unknownTime) {
    return [
      'One or both verified birth times are missing. No compatibility or timing prediction is supported. Do not infer compatibility from missing, estimated, or invented chart data.',
      'Answer briefly in ordinary language; do not ask for sensitive details or include technical terms. Say that a reliable reading cannot be given with the supplied information.',
      lang === 'ta' ? 'Reply in simple Tamil.' : 'Reply in simple English.',
    ].join('\n');
  }
  if (readingBirthTimeStatus(r.brideChart) !== 'stable' || readingBirthTimeStatus(r.groomChart) !== 'stable') {
    return [
      'A variation of five minutes changes key chart details for at least one person. A firm traditional compatibility verdict is unsupported.',
      'Do not infer a match or a mismatch, timing, or relationship outcomes. State this limit directly in everyday language.',
      lang === 'ta' ? 'Reply in simple Tamil.' : 'Reply in simple English.',
    ].join('\n');
  }
  const lines = [
    'Explain this traditional Tamil Porutham result. Use only the supplied checks. Never invent life facts or use astrology to predict relationship outcomes, health, fertility, death, or a wedding date.',
    'Give the strict verdict first and state the most serious supported concern plainly. Keep any mitigating factors or differences between traditions separate from that verdict. Do not show numbers, planetary data, technical names, or private reasoning.',
    lang === 'ta' ? 'எளிய பேச்சுத் தமிழில் நேரடியாகப் பதில் சொல்லுங்கள். யாருக்கும் பயம் தரும் ஊகங்களைச் சேர்க்க வேண்டாம்.' : 'Use plain English.',
    'Computed indicators for private use:',
    `Strict ten-check verdict: ${r.verdictEn}. Combined strict and Sevvai eligibility: ${r.isMatched ? 'clear' : 'cautions apply'}.`,
    ...r.items.map(item => `- ${item.id} ${item.status} ${item.critical ? '(strict rule)' : ''}${item.review ? ' (opposite directions; some schools review an exception, strict status still applies)' : ''}`),
    ...(r.dosham ?? []).map(d => `- ${d.id}: bride ${d.bride.state}; groom ${d.groom.state}; comparison ${d.status}.`),
  ];
  if (r.items.some(item => item.critical && item.status === 'mismatch')) {
    lines.push('@caution strict-match', 'A required check failed under the strict rules. Say so up front. Do not describe the match as clear or favourable overall even if other checks pass. A reviewed exception is not a pass.');
  }
  const gap = r.dashaSandhi?.transitionGapMonths;
  if (gap != null) lines.push(`- Next transition comparison: ${gap.toFixed(1)} months apart. Rule status ${r.dashaSandhi?.status}. This does not predict when to marry.`);
  if (opts.question?.trim()) lines.push('Question to address first: ' + JSON.stringify(opts.question.trim().slice(0, 400)));
  return lines.join('\n');
}
