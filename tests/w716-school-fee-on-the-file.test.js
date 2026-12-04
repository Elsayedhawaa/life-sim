/* v716 WHAT THE SCHOOL COSTS IS ON THE SCHOOL'S FILE. The fee appeared only in the list of
   schools to choose from; the file naming the school he attends said nothing about money.
   The row now prints schoolAnnualFee's own figure and says who pays, from the same test
   that decides the charge, so the page and the ledger cannot disagree. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderEducationTabHtml } from '../src/ui/views.js';
import { schoolAnnualFee, familyCanAffordSchool } from '../src/systems/careerEducationEngine.js';
import { chargeFamilyEducation } from '../src/systems/educationFunding.js';
import { getSchoolsFor } from '../src/data/institutions.js';
import { formatMoney } from '../src/data/countries.js';

const S = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1990 });
ensureExtendedState(S);
const priv = getSchoolsFor('egy', 1997).find(s => s.tier === 'private');
S.player.age = 7; S.year = 1997;
S.education.stage = 'primary';
S.education.schoolId = priv.id; S.education.schoolName = priv.name; S.education.schoolTier = priv.tier;

const fee = schoolAnnualFee(S, priv);
assert.ok(fee > 0, 'a private school must cost something');
const html = renderEducationTabHtml(S, {});
const shown = formatMoney(fee, S.country);
assert.ok(html.includes(shown), `the school file must print the fee ${shown}`);
assert.ok(html.includes('a year'), 'the fee must say what period it covers');
assert.ok(html.includes(familyCanAffordSchool(S, fee) ? 'your family pays it' : 'you pay it'), 'the row must say who pays');


/* The tier label must not claim the school is free while the row prints a fee. */
assert.ok(!/State \(free\)/.test(html), 'the file must not call a charging school free');

/* One owner: the number on the page is the number the family is charged. */
const parents = Object.values(S.people).filter(p => ['father', 'mother'].includes(p.role));
const before = parents.map(p => Number(p.career?.savingsLocal) || 0).reduce((a, b) => a + b, 0);
assert.ok(familyCanAffordSchool(S, fee));
assert.ok(chargeFamilyEducation(S, fee), 'the family charge must go through');
const after = parents.map(p => Number(p.career?.savingsLocal) || 0).reduce((a, b) => a + b, 0);
assert.equal(Math.round(before - after), Math.round(fee), 'the family must be charged exactly the fee the page printed');

console.log('w716 ok');
