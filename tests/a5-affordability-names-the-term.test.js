// a5 - THE AFFORDABILITY CLAUSE SAYS WHAT HAPPENS AT THE END OF THE TERM. A sitting tenancy over the 40% line is grandfathered,
// and the card said so and stopped there, leaving the question the figure raises unanswered: this rent cannot carry on past the
// lease, because the next tenancy at it would be refused. The term left is named, so the line is a fact about this lease.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { rentAffordabilityClause } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function scene({ pay, rent, monthsLeft }) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  S.people.p_k = { id: 'p_k', firstName: 'Karim', fullName: 'Karim Soliman', alive: true, age: 38, residenceCountry: 'egy',
    career: { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: pay, incomeIndexYear: 1998 } };
  const p = { id: 'prop_v', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 3000000, nativeValue: 3000000, valueBaseLocal: 3000000,
    conditionPct: 85, rentedOut: true, tenantMode: 'long_term',
    landlord: { tenant: { personId: 'p_k', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: pay,
      reliability: 48, relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: 0, jobLost: false, eviction: null, graceMonthsLeft: 0, paidOnTimeLastMonth: false },
      deposit: { months: 1, amountLocal: 30000, held: true, returnedLocal: 0, keptLocal: 0 },
      lease: { termMonths: 12, monthsLeft, count: 1, renewalOffered: false, rentNative: rent, signedYear: 1997 }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } };
  S.housing.properties = [p];
  return { S, p, t: p.landlord.tenant };
}
{
  const { S, p, t } = scene({ pay: 406, rent: 9250, monthsLeft: 9 });
  assert.equal(rentAffordabilityClause(S, p, t), 'the rent is 23 times their pay, more than the 40% of pay a new tenancy can be let at; the lease has 9 months to run, and it cannot be renewed at this rent');
}
{
  const { S, p, t } = scene({ pay: 406, rent: 9250, monthsLeft: 1 });
  assert.match(rentAffordabilityClause(S, p, t), /the lease has 1 month to run, and it cannot be renewed at this rent/);
}
{
  const { S, p, t } = scene({ pay: 406, rent: 9250, monthsLeft: 0 });
  assert.equal(rentAffordabilityClause(S, p, t), 'the rent is 23 times their pay, more than the 40% of pay a new tenancy can be let at, and this one stands as signed');
}
{
  const { S, p, t } = scene({ pay: 100000, rent: 9250, monthsLeft: 9 });
  assert.match(rentAffordabilityClause(S, p, t), /^the rent takes 9% of their pay$/);
}
console.log('a5 affordability: the term is named where the rent cannot be renewed - OK');
