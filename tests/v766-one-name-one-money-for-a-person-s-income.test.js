/* v766 (parent ruling, 6 Dec 2026) - ONE NAME, ONE MONEY. A person's monthly income was called monthlyIncomeLocal and held the
   money of the country that person lives in, while a tenancy's monthlyIncomeLocal held the player's money. Poppy Turner's
   People row read 6,131 and her tenancy's Local read 32,418, both called "local", on the same person in the same month.
   The person's field is now monthlyIncomeNative, which is what it always held. The tenancy keeps no player-currency copy at all
   (v676bc), so after a load there is one figure per person and one name for it.
   The shapes here are his save's: a UK tenant on GBP, an Egyptian employee on EGP, and the tenancy that carried both moneys. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';

const S = createNewLifeState({ country: 'egy', seed: 5 });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 34;
S.journal = []; S.repairLog = [];

/* the tenancy on his Edinburgh flat: the player's-currency copy and the native one */
const prop = { id: 'prop_84', name: 'Flat, Edinburgh', shape: 'apartment', country: 'gbr', city: 'Edinburgh', valueLocal: 3187220, nativeValue: 479441, valueYear: 1998, conditionPct: 85, areaM2: 90, rooms: 4, rentedOut: true };
S.housing.properties = [prop];
S.housing.currentHomeId = 'elsewhere';

/* two people as his save carries them, under the old name. wageModel 1 is the board's mark: their pay has already been put on
   the board, so the load leaves the figure alone and this test is measuring the rename, not the board. */
S.people['p_2619'] = { id: 'p_2619', firstName: 'Poppy', familyName: 'Turner', alive: true, age: 29, role: 'tenant', residenceCountry: 'gbr', career: { title: 'Teacher', employer: 'School', monthlyIncomeLocal: 6131, savingsLocal: 400, wageModel: 1 } };
S.people['p_sophie'] = { id: 'p_sophie', firstName: 'Sophie', familyName: 'Turner', alive: true, age: 31, role: 'employee', residenceCountry: 'egy', career: { title: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 43563, wageModel: 1 } };
prop.landlord = { tenant: { personId: 'p_2619', name: 'Poppy Turner', jobTitle: 'Teacher', monthlyIncomeLocal: 32418, monthlyIncomeNative: 6131, reliability: 60, relationship: 50, monthsHere: 6, arrearsLocal: 0 }, lease: { termMonths: 12, monthsLeft: 6, count: 1 } };

ensureExtendedState(S);

/* case 1: every person record is rewritten, and the figure does not change basis on the way */
{
  assert.equal(S.people['p_2619'].career.monthlyIncomeNative, 6131, 'the UK tenant keeps her 6,131 GBP, under the name that says it is GBP');
  assert.equal(S.people['p_2619'].career.monthlyIncomeLocal, undefined, 'and the old name is gone');
  assert.equal(S.people['p_sophie'].career.monthlyIncomeNative, 43563, 'the Egyptian employee keeps her 43,563 EGP');
  assert.equal(S.people['p_sophie'].career.monthlyIncomeLocal, undefined, 'and hers is gone too');
}

/* case 2: no person record anywhere still carries the old name */
{
  const left = Object.entries(S.people).filter(([, p]) => p && p.career && p.career.monthlyIncomeLocal !== undefined).map(([id]) => id);
  assert.deepEqual(left, [], 'no person record keeps monthlyIncomeLocal');
  assert.equal(S.player.career.monthlyIncomeLocal, undefined, 'nor does the player, who repairPersonRecords skips');
}

/* case 3: the tenancy carries no player-currency copy, so the two names cannot disagree again */
{
  const t = S.housing.properties[0].landlord.tenant;
  assert.equal(t.monthlyIncomeNative, 6131, 'the tenancy keeps the native figure');
  assert.equal(t.monthlyIncomeLocal, undefined, 'and the player-currency copy is gone, as v676bc made it');
}

/* case 4: a caller still passing the old option name is not silently given a zero */
{
  const p = createPerson(S, { role: 'tenant', residenceCountry: 'gbr', monthlyIncomeLocal: 5000 });
  assert.equal(p.career.monthlyIncomeNative, 5000, 'the old option name still lands, in the field that holds that money');
  assert.equal(p.career.monthlyIncomeLocal, undefined, 'and does not come back under the old name');
}

console.log('v766 one name one money: ok');
