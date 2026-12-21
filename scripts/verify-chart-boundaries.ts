import assert from 'node:assert/strict';
import { NAKSHATRAS, SHODASAVARGA, VIMSHOTTARI_YEARS } from '../mobile/src/vedic/constants';
import { computeVimshottariDasha, vimshottariAt } from '../mobile/src/vedic/dasha';
import { getDivisionalSign } from '../mobile/src/vedic/divisional';
import { nakshatraAtLongitude } from '../mobile/src/vedic/zodiacSegments';

// Hand-worked BPHS ch. 6 fixtures for 13°25′ Capricorn.
// Zero-based signs: Aries=0, Taurus=1, …, Pisces=11.
const longitude = 270 + 13 + 25 / 60;
const classical = [[1,9],[2,3],[3,1],[4,0],[7,6],[9,1],[10,9],[12,2],[16,7],[20,8],[24,1],[27,3],[30,11],[40,11],[45,8],[60,11]];
assert.equal(SHODASAVARGA.filter((v) => !v.tradition).length, 16);
for (const [division, expected] of classical) {
  assert.equal(getDivisionalSign(longitude, division), expected, 'D' + division);
}
const margin = 1e-7;
for (const v of SHODASAVARGA) {
  for (let sign = 0; sign < 12; sign++) {
    const boundaries = v.division === 30
      ? sign % 2 === 0 ? [5,10,18,25] : [5,12,20,25]
      : Array.from({length:v.division-1},(_,i) => 30*(i+1)/v.division);
    for (const deg of boundaries) {
      const at = sign*30+deg;
      assert.equal(getDivisionalSign(at, v.division), getDivisionalSign(at+margin, v.division), v.code+' incoming '+at);
      assert.notEqual(getDivisionalSign(at, v.division), getDivisionalSign(at-margin, v.division), v.code+' outgoing '+at);
      assert.equal(getDivisionalSign(at-360,v.division), getDivisionalSign(at,v.division), v.code+' wrapped '+at);
    }
  }
}
assert.equal(getDivisionalSign(36+40/60, 9), 11, 'D9 Taurus 6°40′ enters Pisces');
assert.throws(() => getDivisionalSign(0, 13), RangeError);
assert.throws(() => getDivisionalSign(NaN, 9), RangeError);

const birth = new Date('2000-01-01T00:00:00.000Z');
const day = 86400000;
for (let k=0;k<108;k++) {
  const longitude = 360*k/108;
  const expected = {index:Math.floor(k/4),pada:(k%4)+1};
  const at = nakshatraAtLongitude(longitude);
  const before = nakshatraAtLongitude(longitude-margin);
  assert.equal(at.index,expected.index);
  assert.equal(at.pada,expected.pada);
  assert.notEqual(before.pada,at.pada);
  if(k%4===0) {
    const d = computeVimshottariDasha(longitude,birth,birth);
    const lord = NAKSHATRAS[expected.index].lord;
    assert.equal(d.birthNakshatraIndex,expected.index);
    assert.equal(d.balanceYears,VIMSHOTTARI_YEARS[lord]);
    assert.equal(d.currentMahadasha.lord,lord);
    assert.equal(d.mahadashas[0].startIso,birth.toISOString());
    const end = new Date(birth.getTime()+120*365.2425*day).toISOString();
    assert.equal(d.mahadashas.at(-1)!.endIso,end);
    for(let i=1;i<d.mahadashas.length;i++) {
      assert.equal(d.mahadashas[i-1].endIso,d.mahadashas[i].startIso);
      assert.equal(vimshottariAt(d.mahadashas,new Date(d.mahadashas[i].startIso)).currentMahadasha.lord,d.mahadashas[i].lord);
    }
  }
}
const middle = computeVimshottariDasha(47.5,birth,birth);
assert.equal(middle.mahadashas.at(-1)!.endIso,new Date(birth.getTime()+120*365.2425*day).toISOString());
console.log('20 divisional mappings: all internal boundaries; all 108 padas, 27 nakshatra dasha starts, and the fixed 120-year horizon verified');
