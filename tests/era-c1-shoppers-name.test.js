/* era-c1 0040: the Canadian pharmacy employer is Shoppers Drug Mart. The pool carried "Shoppers Drug Health",
   which is not the company's name; the company's own site is shoppersdrugmart.ca. Its founding year (1962) and
   the gate that goes with it are unchanged, only the spelling. */
import assert from 'node:assert/strict';
import { EMPLOYER_FOUNDED, employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates } from '../src/systems/careerEducationEngine.js';
const names = employerCandidates('can', 2026, 'pharma', 'pharma');
assert.ok(names.includes('Shoppers Drug Mart'), 'the 2026 Canadian board lists the company by its name, got ' + names.join(','));
assert.ok(!names.includes('Shoppers Drug Health'), 'the invented spelling is gone');
assert.equal(employerFoundedYear('Shoppers Drug Mart'), 1962);
assert.ok(!EMPLOYER_FOUNDED.some(([n]) => n === 'Shoppers Drug Health'));
assert.ok(!employerCandidates('can', 1961, 'pharma', 'pharma').includes('Shoppers Drug Mart'), 'still gated before 1962');
console.log('shoppers name ok');
