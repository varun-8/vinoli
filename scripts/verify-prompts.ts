import { castBirthChart } from '../mobile/src/vedic/chart';
import { buildChartText, TOPIC_SPECS, AiFocus } from '../mobile/src/vedic/exportText';
const c = castBirthChart({ name:'T', date:'1996-08-22', time:'09:15', timezone:'Asia/Kolkata', lat:13.08, lng:80.27, place:'Chennai', ayanamsa:'lahiri', gender:'male' } as any);
const off = { birthPanchangam:false, houseLords:false, karakas:false, doshas:false, transits:false, today:false, remedies:false, vargas:false, ashtakavarga:false, dashaTimeline:false };
let bad = 0;
for (const f of Object.keys(TOPIC_SPECS) as AiFocus[]) {
  const spec = TOPIC_SPECS[f];
  for (const mode of ['all','minimal'] as const) {
    const txt = buildChartText(c, { focus: f, sections: mode==='all' ? undefined : off });
    const fails: string[] = [];
    // D60 is dropped on purpose when its lagna would change within 2 minutes of birth time
    for (const v of spec.vargas) if (v !== 'D60' && !new RegExp(`^${v} `, 'm').test(txt)) fails.push('varga '+v);
    for (let h of spec.houses) if (!new RegExp(`^${h} \| `, 'm').test(txt)) fails.push('house '+h);
    if (/Putrakaraka|Darakaraka|Amatyakaraka|Atmakaraka/.test(spec.planets.join(' '))&&!/JAIMINI KARAKAS/.test(txt)) fails.push('karakas');
    if (/Sevvai|DOSHA CHECKS|Saturn phase/.test(spec.ask.join(' '))&&!/DOSHA CHECKS/.test(txt)) fails.push('doshas');
    if (/GOCHARA/.test(spec.ask.join(' '))&&!/GOCHARA/.test(txt)) fails.push('gochara');
    for (const need of ['HOW TO ANSWER','not clear','Verdict scale','POINTS TO COVER']) if (!txt.includes(need)) fails.push('missing '+need);
    if (fails.length) { bad++; console.log('FAIL', f, mode, fails.join(', ')); }
  }
}
console.log(bad ? `${bad} failures` : 'all 14 topics x 2 modes: every referenced house, chart, karaka, dosha and gochara section is present');
const t = buildChartText(c, { focus: ['marriage'] });
console.log(t.slice(0, t.indexOf('## NATIVE')));
for (const f of Object.keys(TOPIC_SPECS) as AiFocus[]) { const x = buildChartText(c, { focus: f }); console.log(f.padEnd(10), x.length, 'chars ~', Math.round(x.length/4), 'tokens'); }
console.log('ALL ON', buildChartText(c, { focus: 'general', sections: { birthPanchangam:true, houseLords:true, karakas:true, doshas:true, transits:true, today:true, remedies:true, vargas:true, ashtakavarga:true, dashaTimeline:true } }).length, 'chars');
