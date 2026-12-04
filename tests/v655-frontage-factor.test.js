import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { demandChain } from '../src/systems/companyDemandChain.js';

/* v655 - THE FRONTAGE IS WIRED. frontageFactor was computed and returned for the card since v560 and multiplied nothing,
   so a 200 m2 unit and a 20 m2 unit on the same street booked the same month. It now scales the people who walk past,
   inside its own 0.5 to 1.41 clamp (it was 2 until v656). 45 m2 is the neutral unit: the factor is exactly 1 there, so a shop of that size trades
   as it always did and the anchor means what it says. */
const S = createNewLifeState({ country: 'gbr', seed: 5 }); ensureExtendedState(S); S.year = 2026;
const biz = (area, kind = 'rented') => ({ typeId: 'cafe', premises: { kind, areaM2: area }, city: 'london', country: 'gbr' });
const chain = (area, kind = 'rented') => demandChain(S, biz(area, kind), {});
const at = area => chain(area).footfallDay;
const base = at(45);
assert.equal(chain(45).frontageFactor, 1, '45 m2 is the neutral unit');
assert.ok(Math.abs(at(90) / base - Math.sqrt(90 / 45)) < 0.01, 'twice the floor catches about 1.41 times the passing trade: ' + (at(90) / base));
/* v656 ruling: the upper clamp moved from 2 to 1.41 (the 90 m2 value), because 2 booked double the trade per head at 200 m2 with the
   same heads where the staff cap does not bind. The assertion follows the ruling; the 0.5 floor is unchanged. */
assert.ok(at(200) >= at(90), 'a bigger unit does not sell less');
assert.ok(Math.abs(at(200) / base - Math.SQRT2) < 0.01, 'the cap holds at 1.41: ' + (at(200) / base));
assert.ok(Math.abs(at(10) / base - 0.5) < 0.01, 'the clamp holds at 0.5: ' + (at(10) / base));
assert.ok(at(20) < base, 'a smaller unit than the neutral one sells less');
assert.equal(chain(200, 'home').frontage, false);
console.log('v655 frontage factor: the frontage moves the pavement, inside 0.5 to 1.41.');
