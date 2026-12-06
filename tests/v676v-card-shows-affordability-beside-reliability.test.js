// P4 ruling 2 (May 1998 save). The tenant card printed "Reliability 82/100" beside a rent the tenant could never pay: reliability says
// how often he pays, not whether the rent can come out of his wage at all. v676v puts affordability beside it, from the same two numbers
// the month's roll reads (rent in force against the tenant's pay), so the card and the roll cannot disagree.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import { rentAffordabilityClause, rentPayRatio, effectiveMonthlyRentNative } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life({ pay, rent, reliability = 82 }) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly';
  S.people.p_k = { id: 'p_k', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 38, residenceCountry: 'egy', career: pay > 0 ? { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: pay, incomeIndexYear: 1998 } : null };
  S.housing.properties = [{ id: 'prop_v', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 3000000, nativeValue: 3000000, valueBaseLocal: 3000000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term',
    landlord: { tenant: { personId: 'p_k', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: pay, reliability, relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: 0, jobLost: false, eviction: null, graceMonthsLeft: 0, paidOnTimeLastMonth: false },
      deposit: { months: 1, amountLocal: 30000, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: rent, signedYear: 1997 }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } }];
  return S;
}
const prop = S => S.housing.properties[0];
const text = S => renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',');

/* (a) the rent is more than the pay: the card says how many times, beside reliability */
const A = life({ pay: 406, rent: 32657 });
const rA = rentPayRatio(A, prop(A), prop(A).landlord.tenant);
assert.equal(Math.round(rA.times), 80, 'the rent is eighty times his pay');
const a = text(A);
assert.match(a, /Reliability 82\/100 · Affordability: the rent is 80 times their pay/, 'affordability sits beside reliability: ' + a.slice(0, 400));
assert.ok(!/Affordability: the rent takes/.test(a), 'it does not print two measures');

/* (b) the rent fits inside the pay: the card says the share of pay */
const B = life({ pay: 40000, rent: 12000, reliability: 71 });
assert.match(text(B), /Affordability: the rent takes 30% of their pay/, 'a rent that fits is a share of pay: ' + text(B).slice(0, 400));
assert.equal(effectiveMonthlyRentNative(B, prop(B)), 12000, 'the rent read is the one in force');

/* (c) no pay at all: the clause says the pay is unknown instead of dividing by it. v676ax moved this premise: an empty
   clause read as "nothing to see" when the truth was that the share could not be worked out at all. */
const C = life({ pay: 0, rent: 32657 });
assert.equal(rentAffordabilityClause(C, prop(C), prop(C).landlord.tenant), 'their pay is not on file, so the rent cannot be measured against it', 'no person record, no ratio, and the line says which of the three it is');
assert.match(text(C), /pay is not on file/, 'and the card prints it');
/* and a person who is on file with no pay this month is a different answer from one who is not on file at all */
const C2 = life({ pay: 0, rent: 32657 });
C2.people.p_k.career = { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: 0 };
assert.equal(rentAffordabilityClause(C2, prop(C2), prop(C2).landlord.tenant), 'they have no pay this month, so the rent cannot be measured against it', 'on file, no pay this month');

/* (d) the clause and the roll read the same numbers: the miss line repeats it word for word */
const D = life({ pay: 1461, rent: 3333 });
assert.equal(rentAffordabilityClause(D, prop(D), prop(D).landlord.tenant), 'the rent is 2.3 times their pay, more than the 40% of pay a new tenancy can be let at; the lease has 9 months to run, and it cannot be renewed at this rent', 'one measure, one wording, and the word that says why a multiple over the line is not a fault, and what happens when the term ends');
console.log('v676v affordability beside reliability: OK');
