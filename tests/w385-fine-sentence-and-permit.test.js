// v385: the fine / car-sale text is a plain sentence, with a year only where a statute pins it.
import assert from 'node:assert/strict';
import { CAR_INSURANCE_LAW, carInsuranceLawSentence, carInsuranceHistoryLine, carInsuranceYearSourced } from '../src/data/megaCarsAndShop.js';
import { STUDY_ABROAD_PIPELINES } from '../src/data/visasAndMarriage.js';
const placeholder = ['ind', 'jpn', 'can', 'aus', 'nld', 'ita', 'sgp', 'bra', 'che', 'swe'];
for (const c of placeholder.filter(c => !CAR_INSURANCE_LAW[c])) {
  const t = carInsuranceLawSentence(c);
  assert.equal(t, 'Third-party cover is compulsory here.', c);
  assert.ok(!/\d|about/.test(t), c);
}
for (const [c, row] of Object.entries(CAR_INSURANCE_LAW)) {
  const t = carInsuranceLawSentence(c);
  assert.ok(!/Pflicht|Loi |Kanunu|Federal Law|Act 19|Law \d/.test(t), `citation leaked: ${c}`);
  /* the US sentence is the present-day rule only; its year lives in
     carInsuranceHistoryLine (reviewer: never imply "every state since 1927") */
  if (c === 'usa') assert.ok(!/\d/.test(t), c);
  else if (carInsuranceYearSourced(c)) assert.ok(t.includes(String(row.from)), c); else assert.ok(!/\d/.test(t), c);
}
assert.ok(carInsuranceHistoryLine('usa').includes('1927'), 'US history line carries Massachusetts 1927');
assert.equal(carInsuranceHistoryLine('gbr'), null, 'history line only where the sentence drops the year');
assert.ok(!carInsuranceYearSourced('sau'), 'approximate year is not shown');
for (const [c, p] of Object.entries(STUDY_ABROAD_PIPELINES)) assert.ok(typeof p.postStudyVisaName === 'string' && p.postStudyVisaName.length > 3, `permit name for ${c}`);
console.log('w385 ok');
