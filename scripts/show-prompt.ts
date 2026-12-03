import { castBirthChart } from '../mobile/src/vedic/chart';
import { buildChartText, AiFocus } from '../mobile/src/vedic/exportText';
const c = castBirthChart({ name:'T', date:'1996-08-22', time:'09:15', timezone:'Asia/Kolkata', lat:13.08, lng:80.27, place:'Chennai', ayanamsa:'lahiri', gender:'male' } as any);
const x = buildChartText(c, { focus: (process.argv[2] || 'career') as AiFocus });
console.log(x.slice(x.indexOf('## NATIVE')));
