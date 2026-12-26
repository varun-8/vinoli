import type { FullChartResult } from '../vedic/chart';
import { RASIS } from '../vedic/constants';

const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function chartReport(chart: FullChartResult, lang: 'ta' | 'en', details: {label: string; value: string}[]) {
  const t = (ta: string, en: string) => lang === 'ta' ? ta : en;
  const rows = chart.placements.map(p => {
    const house = (p.signIndex - chart.ascendant.index + 12) % 12 + 1;
    return `<tr><td>${escape(p[lang])}</td><td>${RASIS[p.signIndex][lang]}</td><td>${house}</td><td>${Math.floor(p.degInSign * 100) / 100}°</td></tr>`;
  }).join('');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>
    @page{margin:16mm}body{font:14px/1.6 sans-serif;color:#172244;margin:20px;overflow-wrap:anywhere}
    h1{margin:0 0 10px}strong,h2{color:#384fab}table{width:100%;border-collapse:collapse}
    th,td{text-align:left;padding:6px;border-bottom:1px solid #dde2ef}th{background:#edf1fc}
    tr{break-inside:avoid}section{border-left:3px solid #b89143;padding-left:12px}
    </style></head><body><strong>${t('விண்ணொளி · ஜாதகம்','Vinnoli · Birth chart')}</strong>
    <h1>${escape(chart.input.name)}</h1>
    <section>${details.map(d => `<div><b>${escape(d.label)}</b> · ${escape(d.value)}</div>`).join('')}
    <div>${t('நேர மண்டலம்','Time zone')} · ${escape(chart.input.timezone)}</div></section>
    <h2>${chart.moonSign[lang]} · ${chart.nakshatra[lang]} · ${t('லக்னம்','Lagna')} ${chart.ascendant[lang]}</h2>
    ${chart.input.unknownTime ? t('பிறந்த நேரம் தெரியாததால் லக்னம் மற்றும் வீடுகள் தோராயமானவை.', 'Birth time unknown. Lagna and houses are estimates.') : ''}
    <table><thead><tr>${[t('கிரகம்','Planet'),t('ராசி','Sign'),t('வீடு','House'),t('பாகை','Degree')].map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody></table></body></html>`;
}
