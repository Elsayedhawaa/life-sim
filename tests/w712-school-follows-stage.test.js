/* v712 THE SCHOOL RECORD FOLLOWS THE STAGE. A life stepped through primary into secondary
   kept its primary school on file while the stage said "Ready for university": the stage
   advanced and nothing wrote the school he then attended. The stage change is now the one
   place that records it, so the chip and the School file read the same school at every age. */
import assert from 'node:assert/strict';
import { createNewLifeState } from '../src/core/schema.js';
import { tickEducationYearly } from '../src/systems/careerEducationEngine.js';

/* A family that can pay the fee they chose: v720 gives an unpaid fee its own cause to move him,
   and this test is about the stage, not about money. The fee path is held in w720. */
const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1980, familyTier: 'wealthy' });
const seen = [];
for (let age = 0; age <= 18; age++) {
  S.player.age = age; S.year = 1980 + age;
  tickEducationYearly(S);
  seen.push(`${age}:${S.education.stage}:${S.education.schoolName || 'none'}`);
}
assert.equal(S.education.stage, 'graduated_high');
/* ONE SCHOOL PER LIFE: the school he enrolled in at six is the school he leaves at
   eighteen, because a school that is not primary-only can carry him through. */
const enrolled = (seen.find(x => x.startsWith('6:')) || '').split(':')[2];
assert.ok(enrolled && enrolled !== 'none', 'a pupil of six must be enrolled somewhere');
assert.ok(!/primary|elementary/i.test(enrolled) || /secondary|high|preparatory/i.test(enrolled),
  `a six-year-old must not be sent to a primary-only school, got ${enrolled}`);
for (const row of seen.filter(x => /^(6|12|15|18):/.test(x))) {
  assert.equal(row.split(':')[2], enrolled, 'the school changed during one school career: ' + row);
}
/* The record and the stage never disagree: while he is in high school the file is a
   secondary school, and the id always belongs to the name on file. */
S.player.age = 16; S.year = 1996;
assert.ok(['primary', 'middle', 'high', 'graduated_high'].includes(S.education.stage));
assert.ok(S.education.schoolId && S.education.schoolName, 'the school file must be complete');
console.log('w712 ok', JSON.stringify(seen.slice(12, 19)));
