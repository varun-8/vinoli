import { castBirthChart } from '../mobile/src/vedic/chart';
import { computeVimshopaka, computeShadbala, computeBhavaBala } from '../mobile/src/vedic/strengthMetrics';
const c = castBirthChart({ name:'T', date:'1996-08-22', time:'09:15', timezone:'Asia/Kolkata', lat:13.08, lng:80.27, place:'Chennai', ayanamsa:'lahiri', gender:'male' } as any);
const v = computeVimshopaka(c);
for (const k of Object.keys(v.schemes)) console.log(k, JSON.stringify(v.schemes[k as 'shad']));
const s = computeShadbala(c);
s.planets.forEach((p) => console.log(p.id, 'sthana', p.sthana, 'dig', p.dig, 'kala', p.kala, 'cheshta', p.cheshta, 'nais', p.naisargika, 'drik', p.drik, '=> total', p.total, 'rupas', p.rupas, 'req', p.required, p.strong ? 'STRONG' : 'weak'));
console.log(computeBhavaBala(c, s).map((h) => `${h.house}:${h.total}(${h.level})`).join(' '));
// sanity: Vimshopaka always within 0..20, shadbala within a plausible range
let bad = 0;
for (const k of Object.keys(v.schemes)) for (const p of Object.keys((v.schemes as any)[k])) { const x = (v.schemes as any)[k][p]; if (x < 0 || x > 20.001) bad++; }
s.planets.forEach((p) => { if (p.total < 100 || p.total > 800) bad++; });
console.log(bad ? bad + ' out-of-range values' : 'all values in plausible ranges');
