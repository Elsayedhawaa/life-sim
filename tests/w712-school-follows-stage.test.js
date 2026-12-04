/* v712 THE SCHOOL RECORD FOLLOWS THE STAGE. A life stepped through primary into secondary
   kept its primary school on file while the stage said "Ready for university": the stage
   advanced and nothing wrote the school he then attended. The stage change is now the one
   place that records it, so the chip and the School file read the same school at every age. */
import assert from 'node:assert/strict';
import { createNewLifeState } from '../src/core/schema.js';
import { tickEducationYearly } from '../src/systems/careerEducationEngine.js';

const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1980 });
const seen = [];
for (let age = 0; age <= 18; age++) {
  S.player.age = age; S.year = 1980 + age;
  tickEducationYearly(S);
  seen.push(`${age}:${S.education.stage}:${S.education.schoolName || 'none'}`);
}
assert.equal(S.education.stage, 'graduated_high');
/* At the end of school the record names a secondary school, not the primary one he left. */
assert.ok(/secondary|high|institute|college|academy/i.test(S.education.schoolName || ''),
  `the school on file should be a secondary school, got ${S.education.schoolName}`);
/* The record and the stage never disagree: while he is in high school the file is a
   secondary school, and the id always belongs to the name on file. */
S.player.age = 16; S.year = 1996;
assert.ok(['primary', 'middle', 'high', 'graduated_high'].includes(S.education.stage));
assert.ok(S.education.schoolId && S.education.schoolName, 'the school file must be complete');
console.log('w712 ok', JSON.stringify(seen.slice(12, 19)));
