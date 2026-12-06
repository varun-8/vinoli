import { RASIS } from './constants';
import type { PanchangamResult, TamilDayExtras } from './panchangam';

/** A short, forwardable text of one day's panchangam (WhatsApp-friendly: one fact per line, no tables). */
export function dayShareText(
  p: PanchangamResult,
  x: TamilDayExtras,
  opts: { lang: 'ta' | 'en'; place: string; special?: string }
): string {
  const ta = opts.lang === 'ta';
  const L = (t: string, e: string) => (ta ? t : e);
  const date = new Date(p.dateStr + 'T00:00:00').toLocaleDateString(ta ? 'ta-IN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // back-to-back good Gowri slots read as one span
  const spans: [string, string][] = [];
  p.gowriNallaNeram
    .filter((g) => g.quality === 'good')
    .forEach((g) => {
      const last = spans[spans.length - 1];
      if (last && last[1] === g.startTime) last[1] = g.endTime;
      else spans.push([g.startTime, g.endTime]);
    });
  const good = spans.map(([a, b]) => `${a} – ${b}`);
  const ashtama = RASIS[x.chandrashtamamRasiIdx];
  return [
    `🗓️ ${date}`,
    `${L(x.tamilMonthTa, x.tamilMonthEn)} ${x.tamilDay}, ${L(x.tamilYearTa, x.tamilYearEn)}`,
    ...(opts.special ? [opts.special] : []),
    '',
    `${L('திதி', 'Tithi')}: ${L(p.tithi.ta, p.tithi.en)}`,
    `${L('நட்சத்திரம்', 'Star')}: ${L(p.nakshatra.ta, p.nakshatra.en)}`,
    `${L('யோகம்', 'Yoga')}: ${L(p.yoga.ta, p.yoga.en)} · ${L('கரணம்', 'Karana')}: ${L(p.karana.ta, p.karana.en)}`,
    `🌅 ${p.sunrise} · 🌇 ${p.sunset}`,
    '',
    `🔴 ${L('ராகு காலம்', 'Rahu Kalam')}: ${p.rahuKalam.start} – ${p.rahuKalam.end}`,
    `🟠 ${L('எமகண்டம்', 'Yamagandam')}: ${p.yamagandam.start} – ${p.yamagandam.end}`,
    `⚫ ${L('குளிகை', 'Kuligai')}: ${p.kuligai.start} – ${p.kuligai.end}`,
    `✨ ${L('அபிஜித்', 'Abhijit')}: ${p.abhijit.start} – ${p.abhijit.end}`,
    ...(good.length ? [`🟢 ${L('கௌரி நல்ல நேரம்', 'Gowri good time')}: ${good.join(', ')}`] : []),
    `🌙 ${L('சந்திராஷ்டமம்', 'Chandrashtamam')}: ${ashtama ? L(ashtama.ta, ashtama.en) : x.chandrashtamamTa}`,
    '',
    `📍 ${opts.place} · ${L('விண்ணொளி', 'Vinnoli')}`,
  ].join('\n');
}
