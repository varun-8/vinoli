import { strict as assert } from 'node:assert';
import { parseReadingResponse, renderGroundedReading, renderReadingResponse } from '../mobile/src/components/ai/readingResponse';
import { computeVimshottariDasha } from '../mobile/src/vedic/dasha';
import { buildMatchPrompt } from '../mobile/src/vedic/poruthamPrompt';
import { computeFullMarriageMatch } from '../mobile/src/vedic/porutham';
import { inferReadingTopics } from '../mobile/src/vedic/exportText';
import { BirthInput } from '../mobile/src/vedic/chart';

const good = { assessment: 'supportive' as const, summary: 'A gradual improvement looks possible.', positives: ['There may be steady progress.'], cautions: [], timing: [] };
const tamil = { assessment: 'supportive' as const, summary: 'படிப்படியான முன்னேற்றம் சாத்தியம்.', positives: ['முயற்சி பலன் தரலாம்.'], cautions: [], timing: [] };
const adverse = { ...tamil, assessment: 'challenging' as const, summary: 'முக்கியமான பொருத்தம் தவறுகிறது.', cautions: ['இந்தக் கட்டுப்பாட்டை மற்ற சாதகங்கள் நீக்கவில்லை.'] };
assert.deepEqual(parseReadingResponse(JSON.stringify(good)), good);
assert.deepEqual(parseReadingResponse('~~~json\n'.replace(/~/g, String.fromCharCode(96)) + JSON.stringify(tamil) + '\n' + String.fromCharCode(96).repeat(3)), tamil);
assert.deepEqual(inferReadingTopics('வெளிநாட்டில் வேலை மற்றும் சம்பளம் எப்படி?'), ['career', 'finance', 'foreign']);
assert.deepEqual(inferReadingTopics('Will a job abroad suit me?'), ['career', 'foreign']);
assert.deepEqual(inferReadingTopics('சொல்லுங்க'), ['general']);
assert.doesNotMatch(renderReadingResponse({ ...tamil, timing: ['இந்த ஆண்டு வாய்ப்பு இருக்கலாம்.'] }, 'ta', false), /காலம்|இந்த ஆண்டு/);
assert.match(renderReadingResponse(tamil, 'ta'), /## சாதகமானவை/);
assert.doesNotMatch(renderReadingResponse(tamil, 'ta'), /காலம்|கவனிக்க வேண்டியவை/);
for (const invalid of [
  'plain prose instead of JSON', 'null', '[]', JSON.stringify({ ...good, basis: 'internal' }),
  JSON.stringify({ ...good, summary: 'Lagna in D9' }), JSON.stringify({ ...good, summary: 'லக்னம் மாறும்' }),
  JSON.stringify({ ...good, positives: ['House 10 supports this'] }), JSON.stringify({ ...good, timing: 'unclear' }),
  JSON.stringify({ ...good, assessment: 'mixed' }), JSON.stringify({ ...good, assessment: 'guaranteed' }),
  JSON.stringify({ ...good, timing: ['one\nraw data'] }),
]) assert.throws(() => parseReadingResponse(invalid));

const birth = new Date('1996-08-22T03:45:00Z');
const dasha = computeVimshottariDasha(7.7, birth, birth);
function assertCoverage(period: typeof dasha.mahadashas[number]) {
  const children = period.subPeriods;
  if (!children?.length) return;
  assert.equal(children[0].startIso, period.startIso);
  assert.equal(children.at(-1)?.endIso, period.endIso);
  children.forEach((child, index) => {
    if (index) assert.equal(child.startIso, children[index - 1].endIso);
    assertCoverage(child);
  });
}
for (const longitude of [0, 7.7, 13.3333, 359.9999]) {
  computeVimshottariDasha(longitude, birth, birth).mahadashas.forEach(assertCoverage);
}
for (const maha of dasha.mahadashas) {
  for (const bhukti of maha.subPeriods ?? []) {
    assert.ok(bhukti.startIso >= maha.startIso && bhukti.endIso <= maha.endIso);
    for (const antaram of bhukti.subPeriods ?? []) {
      assert.ok(antaram.startIso >= bhukti.startIso && antaram.endIso <= bhukti.endIso);
    }
  }
}
const first = dasha.mahadashas[0];
const secondMaha = dasha.mahadashas[1];
const secondBhukti = first.subPeriods![1];
const secondAntaram = first.subPeriods![0].subPeriods![1];
assert.ok(dasha.currentAntaram.startIso >= birth.toISOString());
assert.equal(computeVimshottariDasha(7.7, birth, new Date(secondMaha.startIso)).currentMahadasha.lord, secondMaha.lord);
assert.equal(computeVimshottariDasha(7.7, birth, new Date(secondBhukti.startIso)).currentBhukti.lord, secondBhukti.lord);
assert.equal(computeVimshottariDasha(7.7, birth, new Date(secondAntaram.startIso)).currentAntaram.lord, secondAntaram.lord);

const bride: BirthInput = {
  name: 'Fixture A', gender: 'female', date: '1996-08-22', time: '09:15',
  timezone: 'Asia/Kolkata', lat: 13.08, lng: 80.27, place: 'Chennai',
};
const groom: BirthInput = { ...bride, name: 'Fixture B', gender: 'male', date: '1995-03-14' };
const match = buildMatchPrompt(computeFullMarriageMatch(bride, groom), 'ta');
assert.match(match, /Computed indicators/);
assert.doesNotMatch(match, /Fixture A|Fixture B|1996-08-22|BIRTH CHARTS/);
assert.match(match, /Do not show numbers, planetary data/);
assert.doesNotMatch(match, /ASK FIRST|Suggested questions/);
const unknown = buildMatchPrompt(computeFullMarriageMatch({ ...bride, unknownTime: true }, groom), 'ta');
assert.match(unknown, /verified birth times are missing/);
assert.doesNotMatch(unknown, /COMPUTED COMPATIBILITY|BIRTH CHARTS/);

const timingContext = '@window career-1 2027-03 2027-04';
const grounded = renderGroundedReading({ ...tamil, timing: ['career-1 | மாற்றத்திற்குத் தயாராகலாம்.', 'career-9 | காட்டக்கூடாது.'] }, 'ta', timingContext, true);
assert.match(grounded, /2027.*மாற்றத்திற்குத் தயாராகலாம்/);
assert.doesNotMatch(grounded, /காட்டக்கூடாது|career-1/);
assert.doesNotMatch(renderGroundedReading({ ...tamil, timing: ['career-1 | மாற்றத்திற்குத் தயாராகலாம்.'] }, 'ta', timingContext, false), /2027/);
assert.throws(() => renderGroundedReading(good, 'ta', timingContext, true));
assert.throws(() => renderGroundedReading({ ...tamil, summary: '2029ல் வேலை கிடைக்கும்.' }, 'ta', timingContext, true));
assert.throws(() => renderGroundedReading({ ...tamil, summary: 'அடுத்த மூன்று மாதங்களில் வேலை கிடைக்கும்.' }, 'ta', timingContext, false));
assert.throws(() => renderGroundedReading({ ...tamil, summary: 'மார்ச் 15 அன்று வேலை கிடைக்கும்.' }, 'ta', timingContext, true));
assert.throws(() => renderGroundedReading({ ...tamil, summary: '35 வயதில் வேலை மாறும்.' }, 'ta', timingContext, true));
assert.throws(() => renderGroundedReading(tamil, 'ta', '# VEDIC READING — BIRTH TIME UNKNOWN', false));
const cautious = { ...tamil, assessment: 'mixed' as const, summary: 'முன்னேற்றம் மெதுவாக இருக்கலாம். முன்னேற்றம் மெதுவாக இருக்கலாம்!',
  cautions: ['முன்னேற்றம் மெதுவாக இருக்கலாம்!', 'பொறுப்புகளை எழுத்தில் தெளிவுபடுத்துங்கள்.'],
  positives: ['பொறுப்புகளை எழுத்தில் தெளிவுபடுத்துங்கள்!', 'நிலையான முயற்சி உதவும்.'],
  timing: ['career-1 | நிலையான முயற்சி உதவும்.'] };
const distinct = renderGroundedReading(cautious, 'ta', timingContext, true);
assert.equal(distinct.match(/முன்னேற்றம் மெதுவாக இருக்கலாம்/g)?.length, 1);
assert.equal(distinct.match(/பொறுப்புகளை எழுத்தில் தெளிவுபடுத்துங்கள்/g)?.length, 1);
assert.equal(distinct.match(/நிலையான முயற்சி உதவும்/g)?.length, 1);
assert.doesNotMatch(distinct, /2027/);
assert.throws(() => renderGroundedReading({ ...cautious, cautions: ['முன்னேற்றம் மெதுவாக இருக்கலாம்'] }, 'ta', timingContext, true));
assert.throws(() => renderGroundedReading(tamil, 'ta', '@caution strict-match', true));
const strictAnswer = renderGroundedReading(adverse, 'ta', '@caution strict-match', true);
assert.ok(strictAnswer.indexOf('கவனிக்க வேண்டியவை') < strictAnswer.indexOf('சாதகமானவை'));
assert.doesNotMatch(renderGroundedReading({ ...tamil, timing: ['career-1 | மாற்றத்திற்குத் தயாராகலாம்.'] }, 'ta', '@window career-1 2027-13 2027-14', true), /2027/);

console.log('Reading response, compatibility uncertainty, and nested dasha boundary checks passed');
